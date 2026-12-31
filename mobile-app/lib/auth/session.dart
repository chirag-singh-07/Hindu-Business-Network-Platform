import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

typedef Json = Map<String, dynamic>;

class Problem implements Exception {
  final String message;
  final int status;
  const Problem(this.message, [this.status = 0]);
}

class Api {
  Future<Uint8List> bytes(String path, {required String bearer}) async {
    final client = HttpClient()
      ..connectionTimeout = const Duration(seconds: 10);
    try {
      final request = await client.getUrl(
        Uri.parse('https://api.hindubusinessnetwork.in/api/v1/$path'),
      );
      request.headers.set('X-Client-Type', 'mobile');
      request.headers.set('Authorization', 'Bearer $bearer');
      final response = await request.close().timeout(
        const Duration(seconds: 25),
      );
      if (response.statusCode == 401) {
        throw const Problem('Sign in again.', 401);
      }
      if (response.statusCode != 200 ||
          response.headers.contentType?.mimeType != 'application/pdf') {
        throw Problem(
          'The receipt is unavailable. Try again shortly.',
          response.statusCode,
        );
      }
      final output = BytesBuilder(copy: false);
      await for (final chunk in response.timeout(const Duration(seconds: 25))) {
        output.add(chunk);
        if (output.length > 2000000) {
          throw const Problem('The receipt is too large to open.');
        }
      }
      return output.takeBytes();
    } on Problem {
      rethrow;
    } on Object {
      throw const Problem(
        'Could not reach HBN. Check your connection and try again.',
      );
    } finally {
      client.close(force: true);
    }
  }

  Future<Json> call(String path, {Json? body, String? bearer}) =>
      _call(path, body: body, bearer: bearer);
  Future<Json> mutate(
    String path, {
    required String method,
    Json? body,
    String? bearer,
  }) => _call(path, body: body, bearer: bearer, method: method);
  Future<Json> patch(String path, {String? bearer}) =>
      _call(path, bearer: bearer, method: 'PATCH');
  Future<Json> _call(
    String path, {
    Json? body,
    String? bearer,
    String? method,
  }) async {
    final client = HttpClient()
      ..connectionTimeout = const Duration(seconds: 10);
    Future<Json> run() async {
      final req = await client.openUrl(
        method ?? (body == null ? 'GET' : 'POST'),
        Uri.parse('https://api.hindubusinessnetwork.in/api/v1/$path'),
      );
      req.followRedirects = false;
      req.headers.set('X-Client-Type', 'mobile');
      if (bearer != null) req.headers.set('Authorization', 'Bearer $bearer');
      if (body != null) {
        req.headers.contentType = ContentType.json;
        req.write(jsonEncode(body));
      }
      final res = await req.close();
      final text = await utf8.decoder.bind(res).join();
      final status = res.statusCode;
      if (status < 200 || status >= 300) {
        String error = switch (status) {
          429 => 'Too many attempts. Wait a minute and try again.',
          401 => 'Check your email and password.',
          403 => 'Access denied. Check whether your email is verified.',
          400 => 'Check your details and try again.',
          _ => 'The service is unavailable. Try again shortly.',
        };
        if ([400, 401, 403, 409].contains(status)) {
          try {
            final msg = jsonDecode(text)['message'];
            if (msg is String && msg.length < 200) error = msg;
          } on Object catch (_) {}
        }
        throw Problem(error, status);
      }
      return text.isEmpty ? <String, dynamic>{} : jsonDecode(text) as Json;
    }

    try {
      return await run().timeout(const Duration(seconds: 25));
    } on Problem {
      rethrow;
    } on Object {
      throw const Problem(
        'Could not reach HBN. Check your connection and try again.',
      );
    } finally {
      client.close(force: true);
    }
  }
}

class Vault {
  final storage = const FlutterSecureStorage();
  Future<String?> read(String key) => storage.read(key: key);
  Future<void> save(String key, String? value) =>
      storage.write(key: key, value: value);
}

class Session {
  final Api api;
  final Vault vault;
  Session(this.api, this.vault);
  String? _access;
  Future<void>? _rotation;
  Future<void> _accept(Json pair) async {
    final token = pair['refreshToken'], access = pair['accessToken'];
    if (token is! String ||
        token.isEmpty ||
        access is! String ||
        access.isEmpty) {
      throw const Problem('Session unavailable. Sign in again.');
    }
    await vault.save('refresh', token);
    _access = access;
  }

  Future<void> _rotate() async {
    final token = await vault.read('refresh');
    if (token == null) throw const Problem('Sign in again.', 401);
    await _accept(
      await api.call('auth/refresh', body: {'refreshToken': token}),
    );
  }

  Future<void> refresh() =>
      _rotation ??= _rotate().whenComplete(() => _rotation = null);
  String userId = '';
  int _generation = 0;
  void Function()? onExpired;
  Future<Json> get(String path) =>
      authorized((token) => api.call(path, bearer: token));
  Future<Uint8List> bytes(String path) =>
      authorized((token) => api.bytes(path, bearer: token));
  Future<Json> post(String path, Json body) =>
      authorized((token) => api.call(path, bearer: token, body: body));
  Future<Json> put(String path, Json body) => authorized(
    (token) => api.mutate(path, bearer: token, body: body, method: 'PUT'),
  );
  Future<Json> delete(String path) =>
      authorized((token) => api.mutate(path, bearer: token, method: 'DELETE'));
  Future<Json> patch(String path) =>
      authorized((token) => api.patch(path, bearer: token));
  Future<Json> patchBody(String path, Json body) => authorized(
    (token) => api.mutate(path, bearer: token, body: body, method: 'PATCH'),
  );
  Future<T> authorized<T>(Future<T> Function(String) request) async {
    final generation = _generation;
    try {
      if (_access == null) await refresh();
      final current = _access!;
      try {
        return await request(current);
      } on Problem catch (e) {
        if (e.status != 401) rethrow;
        if (generation != _generation) rethrow;
        if (current == _access) await refresh();
        return await request(_access!);
      }
    } on Problem catch (e) {
      if (e.status == 401 && generation == _generation && onExpired != null) {
        await clear();
        onExpired?.call();
      }
      rethrow;
    }
  }

  Future<String?> check() async {
    if (await vault.read('refresh') == null) return null;
    try {
      final user = await get('auth/me');
      if (user['role'] != 'member' || user['email'] is! String) {
        throw const Problem('Member account required.', 403);
      }
      userId = user['id'] ?? '';
      await get('membership/me');
      return user['email'] as String;
    } on Problem catch (e) {
      if (e.status != 401 && e.status != 403) rethrow;
      await clear();
      return null;
    }
  }

  Future<void> login(String path, Json body) async {
    final pair = await api.call('auth/$path', body: body);
    await _accept(pair);
  }

  Future<void> clear() async {
    _generation++;
    userId = '';
    _access = null;
    await vault.save('refresh', null);
  }

  Future<bool> logout() async {
    try {
      await _rotation;
    } catch (_) {}
    final token = await vault.read('refresh');
    await clear();
    if (token == null) return true;
    try {
      await api.call('auth/logout', body: {'refreshToken': token});
      return true;
    } on Problem {
      return false;
    }
  }
}
