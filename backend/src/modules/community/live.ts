import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { AuthService } from '../identity/auth.service';
import { UserRole } from '../identity/schemas/user.schema';
import { CommunityService } from './community.service';

// Only invalidation hints cross the socket. Clients fetch durable data via REST.
export function attachLive(
  app: INestApplication,
  prefix: string,
  origins: string[],
) {
  const http: Server = app.getHttpServer();
  const auth = app.get(AuthService);
  const api = app.get(CommunityService);
  const sockets = new WebSocketServer({
    noServer: true,
    maxPayload: 4096,
    perMessageDeflate: false,
  });
  http.on('upgrade', (req, socket, head) => {
    if (
      req.url !== '/' + prefix + '/live' ||
      (req.headers.origin && !origins.includes(req.headers.origin)) ||
      sockets.clients.size >= 500
    ) {
      socket.destroy();
      return;
    }
    sockets.handleUpgrade(req, socket, head, (ws) => {
      ws.on('error', () => ws.terminate());
      const timeout = setTimeout(
        () => ws.close(1008, 'Authentication required'),
        5000,
      );
      let timer: NodeJS.Timeout | undefined;
      let previous = '';
      ws.once('close', () => {
        clearTimeout(timeout);
        clearTimeout(timer);
      });
      ws.once('message', (raw, binary) => {
        clearTimeout(timeout);
        ws.on('message', () => ws.close(1008, 'Receive only'));
        const token = raw.toString();
        if (binary || !token.startsWith('Bearer ')) {
          ws.close(1008, 'Authentication required');
          return;
        }
        async function update() {
          try {
            const claims = await auth.verifyAccessToken(token.slice(7));
            if (claims.role !== UserRole.Member) {
              ws.close(1008, 'Member required');
              return;
            }
            const current = JSON.stringify(await api.notifications(claims.sub));
            if (ws.readyState !== WebSocket.OPEN) return;
            if (previous !== current) {
              ws.send(
                JSON.stringify({
                  version: 1,
                  type: previous ? 'notifications.changed' : 'ready',
                }),
              );
              previous = current;
            }
            timer = setTimeout(() => void update(), 10000);
          } catch {
            ws.close(1008, 'Reconnect with a valid session');
          }
        }
        void update();
      });
    });
  });
}
