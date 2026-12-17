import 'dart:convert';
import 'dart:math';
import 'package:http/http.dart' as http;
import '../auth/session.dart';
import '../feed/social.dart';

String messageId() {
  final random = Random.secure();
  final bytes = List.generate(16, (_) => random.nextInt(256));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  final hex = bytes.map((n) => n.toRadixString(16).padLeft(2, '0')).join();
  return '${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20)}';
}

class ChatApi {
  const ChatApi(this.social);
  final Social social;
  String get me => social.me;
  Session get session => social.session;
  Future<Json> list({required bool contacts, String? cursor}) {
    final params = {'limit': '12', (contacts ? 'cursor' : 'before'): ?cursor};
    return session.get(
      '${contacts ? 'connections' : 'conversations'}?${Uri(queryParameters: params).query}',
    );
  }

  Future<Json> history(String id, {String? before, int limit = 30}) {
    final params = {'limit': '$limit', 'before': ?before};
    return session.get(
      'conversations/${Uri.encodeComponent(id)}/messages?${Uri(queryParameters: params).query}',
    );
  }

  Future<String> name(String id) async {
    try {
      final result = await session.get(
        'members/${Uri.encodeComponent(id)}/profile',
      );
      final name = (result['displayName'] as String?)?.trim();
      if (name != null && name.isNotEmpty) return name;
    } on Problem catch (e) {
      if (e.status != 404) rethrow;
    }
    return 'Member · ${id.substring(max(0, id.length - 5))}';
  }

  Future<Json> send(String peer, String text, String clientId) =>
      session.authorized(
        (token) => session.api.call(
          'conversations/${Uri.encodeComponent(peer)}/messages',
          bearer: token,
          body: {'text': text, 'clientId': clientId},
        ),
      );

  Future<void> read(String id) => session.authorized((token) async {
    final client = social.client();
    try {
      final request =
          http.Request(
              'PUT',
              Uri.https(
                'api.hindubusinessnetwork.in',
                '/api/v1/messages/$id/read',
              ),
            )
            ..followRedirects = false
            ..headers.addAll({
              'Authorization': 'Bearer $token',
              'X-Client-Type': 'mobile',
            });
      final response = await client
          .send(request)
          .then(http.Response.fromStream)
          .timeout(const Duration(seconds: 15));
      if (response.statusCode != 200 ||
          jsonDecode(response.body)['state'] != 'read') {
        throw Problem('Unable to mark this message read.', response.statusCode);
      }
    } finally {
      client.close();
    }
  });
}
