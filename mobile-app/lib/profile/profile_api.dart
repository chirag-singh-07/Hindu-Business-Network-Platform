import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';

import '../auth/session.dart';
import '../feed/social.dart' show Photo;

enum ProfileKind {
  personal('profile', {
    'fullName',
    'displayName',
    'headline',
    'bio',
    'city',
    'state',
    'countryCode',
    'visibility',
    'locationVisibility',
  }),
  business('business-profile', {
    'businessName',
    'businessType',
    'industry',
    'category',
    'description',
    'website',
    'productsAndServices',
    'addressLine1',
    'city',
    'state',
    'countryCode',
    'postalCode',
    'contactEmail',
    'contactPhone',
    'gstin',
    'visibility',
    'contactVisibility',
  });

  const ProfileKind(this.path, this.keys);
  final String path;
  final Set<String> keys;
}

class ProfileApi {
  const ProfileApi(this.session, this.client);
  final Session session;
  final http.Client Function() client;

  Future<Json?> read(ProfileKind kind) => _request(kind, 'GET');

  Future<Json> save(
    ProfileKind kind,
    Json values, {
    required bool create,
    Photo? logo,
  }) async {
    final data = Map<String, dynamic>.fromEntries(
      values.entries.where((e) => kind.keys.contains(e.key)),
    );
    if (create && kind == ProfileKind.business && logo == null) {
      throw const Problem('Choose your business logo.');
    }
    final saved = await _request(
      kind,
      create ? 'POST' : 'PATCH',
      data: data,
      logo: create && kind == ProfileKind.business ? logo : null,
    );
    if (saved == null) {
      throw const Problem('Refresh the profile to check your changes.');
    }
    return saved;
  }

  Future<Json?> _request(
    ProfileKind kind,
    String method, {
    Json? data,
    Photo? logo,
  }) => session.authorized<Json?>((token) async {
    final uri = Uri.https(
      'api.hindubusinessnetwork.in',
      '/api/v1/members/me/${kind.path}',
    );
    final http.BaseRequest request;
    if (logo != null) {
      final form = http.MultipartRequest(method, uri);
      for (final entry in data!.entries) {
        final value = entry.value;
        if (value is List) {
          for (final (i, item) in value.indexed) {
            form.fields['${entry.key}[$i]'] = item as String;
          }
        } else if (value != null) {
          form.fields[entry.key] = value as String;
        }
      }
      form.files.add(
        http.MultipartFile.fromBytes(
          'logo',
          logo.bytes,
          filename: 'logo.${logo.kind}',
          contentType: MediaType('image', logo.kind),
        ),
      );
      request = form;
    } else {
      final plain = http.Request(method, uri);
      if (data != null) {
        plain.headers['Content-Type'] = 'application/json; charset=utf-8';
        plain.body = jsonEncode(data);
      }
      request = plain;
    }
    request.followRedirects = false;
    request.headers.addAll({
      'Authorization': 'Bearer $token',
      'X-Client-Type': 'mobile',
    });
    final transport = client();
    try {
      final res = await transport
          .send(request)
          .then(http.Response.fromStream)
          .timeout(const Duration(seconds: 45));
      final status = res.statusCode;
      if (status < 200 || status >= 300) {
        throw Problem(switch (status) {
          400 =>
            'Check the required fields, contact details and website format.',
          401 => 'Please sign in again.',
          403 => 'This account cannot access member profiles.',
          409 =>
            'This profile could not be created. Refresh to check the latest details.',
          413 => 'Choose a logo up to 5 MB.',
          429 => 'Please wait a moment and try again.',
          _ => 'Unable to complete the request. Refresh and try again.',
        }, status);
      }
      final text = utf8.decode(res.bodyBytes).trim();
      if (text.isEmpty || text == 'null') return null;
      final result = jsonDecode(text) as Json;
      if (result.isEmpty) return null;
      if (result['userId'] != session.userId || session.userId.isEmpty) {
        throw const Problem(
          'Unable to confirm profile ownership. Sign in again.',
        );
      }
      return result;
    } on Problem {
      rethrow;
    } catch (_) {
      throw Problem(
        method == 'GET'
            ? 'Could not load your profile. Check your connection.'
            : 'Could not confirm the save. Refresh before retrying.',
      );
    } finally {
      transport.close();
    }
  });
}
