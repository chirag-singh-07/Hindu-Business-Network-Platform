import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';
import 'package:image/image.dart' as img;
import 'package:image_picker/image_picker.dart';
import '../auth/session.dart';

class Photo {
  final Uint8List bytes;
  final String kind;
  Photo._(this.bytes, this.kind);
  static Future<Photo> read(XFile file) async {
    if (await file.length() > 5 * 1024 * 1024) {
      throw const Problem('Choose a photo up to 5 MB.');
    }
    return compute(validate, await file.readAsBytes());
  }

  static Photo validate(Uint8List bytes) {
    const invalid = Problem(
      'Use a still JPEG, PNG or WebP up to 25 megapixels.',
    );
    if (bytes.isEmpty || bytes.length > 5 * 1024 * 1024) throw invalid;
    try {
      final decoder = img.findDecoderForData(bytes);
      final type = switch (decoder) {
        img.JpegDecoder() => 'jpeg',
        img.PngDecoder() => 'png',
        img.WebPDecoder() => 'webp',
        _ => throw invalid,
      };
      final info = decoder!.startDecode(bytes);
      if (info == null ||
          info.numFrames > 1 ||
          info.width * info.height > 25000000 ||
          info.width <= 0 ||
          info.height <= 0) {
        throw invalid;
      }
      return Photo._(bytes, type);
    } catch (_) {
      throw invalid;
    }
  }
}

class Social {
  final Session session;
  final http.Client Function() client;
  Social(this.session, {this.client = http.Client.new});
  final _logos = <String, ({DateTime expiresAt, Future<Uint8List?> image})>{};
  String get me => session.userId;

  Future<Uint8List?> businessLogo(String userId) {
    if (userId.isEmpty) return Future.value(null);
    final now = DateTime.now();
    final cached = _logos[userId];
    if (cached != null && cached.expiresAt.isAfter(now)) return cached.image;
    final path = userId == me
        ? 'members/me/business-logo'
        : 'members/${Uri.encodeComponent(userId)}/business-logo';
    final image = _send(
      path,
      'GET',
    ).then<Uint8List?>((bytes) => bytes).catchError((Object _) => null);
    _logos.remove(userId);
    if (_logos.length >= 32) _logos.remove(_logos.keys.first);
    _logos[userId] = (
      expiresAt: now.add(const Duration(minutes: 5)),
      image: image,
    );
    return image;
  }

  void invalidateBusinessLogo(String userId) => _logos.remove(userId);
  String byline(Json row) {
    if (row['staffAuthored'] == true) return 'Hindu Business Network';
    if (row['authorId'] == me || row['userId'] == me) return 'You';
    return row['authorName'] ?? row['displayName'] ?? 'Member';
  }

  Future<Json> page(String path, {String? cursor, String? query}) {
    final params = {
      'limit': '10',
      (path == 'directory' ? 'before' : 'cursor'): ?cursor,
      if (query != null && query.isNotEmpty) 'q': query,
    };
    return session.get('$path?${Uri(queryParameters: params).query}');
  }

  Future<Uint8List> _send(
    String path,
    String method, {
    Map<String, String>? fields,
    Photo? photo,
  }) => session.authorized((token) async {
    final transport = client();
    final url = Uri.https('api.hindubusinessnetwork.in', '/api/v1/$path');
    final http.BaseRequest request;
    if (photo != null) {
      request = http.MultipartRequest(method, url)
        ..fields.addAll(fields!)
        ..files.add(
          http.MultipartFile.fromBytes(
            'image',
            photo.bytes,
            filename: 'photo.${photo.kind}',
            contentType: MediaType('image', photo.kind),
          ),
        );
    } else {
      final plain = http.Request(method, url);
      if (fields != null) {
        plain.headers['Content-Type'] = 'application/json; charset=utf-8';
        plain.body = jsonEncode(fields);
      }
      request = plain;
    }
    request.followRedirects = false;
    request.headers.addAll({
      'Authorization': 'Bearer $token',
      'X-Client-Type': 'mobile',
    });
    try {
      final res = await transport
          .send(request)
          .then(http.Response.fromStream)
          .timeout(const Duration(seconds: 60));
      if (res.statusCode < 200 || res.statusCode >= 300) {
        throw Problem(switch (res.statusCode) {
          401 => 'Your session expired. Sign in again.',
          413 => 'This upload is too large. Choose a smaller photo.',
          400 => 'Check your text and photo format.',
          403 || 404 => 'This post is unavailable.',
          429 => 'Please wait before trying again.',
          _ =>
            'Could not complete the request. Refresh to check before retrying.',
        }, res.statusCode);
      }
      return res.bodyBytes;
    } on Problem {
      rethrow;
    } catch (_) {
      throw Problem(
        method == 'GET'
            ? 'Unable to load photo.'
            : 'Connection interrupted. Refresh before sending again.',
      );
    } finally {
      transport.close();
    }
  });
  Future<Json> _write(
    String path, {
    Map<String, String>? fields,
    Photo? photo,
    bool remove = false,
  }) async {
    final bytes = await _send(
      path,
      remove ? 'DELETE' : 'POST',
      fields: fields,
      photo: photo,
    );
    return jsonDecode(utf8.decode(bytes)) as Json;
  }

  Future<Uint8List> image(String id) => _send('posts/$id/image', 'GET');
  Future<Json> publish(String content, String visibility, Photo? photo) =>
      _write(
        'posts',
        fields: {'content': content.trim(), 'visibility': visibility},
        photo: photo,
      );
  Future<Json> comment(String id, String content) =>
      _write('posts/$id/comments', fields: {'content': content.trim()});
  Future<bool> react(String id, bool liked) async =>
      (await _write('posts/$id/reaction', remove: liked))['liked'] as bool;
}
