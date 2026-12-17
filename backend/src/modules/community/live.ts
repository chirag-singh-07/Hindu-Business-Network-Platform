import { HttpException, type INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { z } from 'zod';
import { AuthService } from '../identity/auth.service';
import { UserRole } from '../identity/schemas/user.schema';
import { CommunityService } from './community.service';

const peer = z
  .string()
  .regex(/^[a-f\d]{24}$/i)
  .toLowerCase();
const base = {
  version: z.literal(1),
  requestId: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),
};
const command = z.discriminatedUnion('type', [
  z.strictObject({ ...base, type: z.literal('join'), peer }),
  z.strictObject({ ...base, type: z.literal('leave') }),
  z.strictObject({ ...base, type: z.literal('typing'), active: z.boolean() }),
  z.strictObject({
    ...base,
    type: z.literal('send'),
    clientId: z.uuid(),
    text: z.string().max(2000).trim().min(1),
  }),
  z.strictObject({
    ...base,
    type: z.literal('receipt'),
    id: peer,
    state: z.enum(['read', 'delivered']),
  }),
]);

type Change = {
  user: string;
  peer: string;
  type: string;
  id?: string;
  active?: boolean;
};
type Client = { socket: WebSocket; user: string; token: string; peer?: string };
function emit(socket: WebSocket, data: Record<string, unknown>) {
  if (socket.readyState !== WebSocket.OPEN) return;
  if (socket.bufferedAmount > 65536) return socket.close(1013, 'Reconnect');
  socket.send(JSON.stringify({ version: 1, ...data }));
}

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
    maxPayload: 16384,
    perMessageDeflate: false,
  });
  const clients = new Set<Client>();
  const budgets = new Map<string, { until: number; count: number }>();
  async function identity(token: string) {
    const claims = await auth.verifyAccessToken(token);
    if (claims.role !== UserRole.Member) throw Error('Member required');
    return claims.sub;
  }
  async function publish(change: Change) {
    // Only joined peers get hints. REST history is authoritative after reconnect.
    const targets = [...clients].filter(
      (c) => c.user === change.peer && c.peer === change.user,
    );
    if (!targets.length) return;
    await api.pair(change.peer, change.user);
    const [from, to] = await Promise.all([
      api.settings(change.user),
      api.settings(change.peer),
    ]);
    if (change.type === 'typing' && !(from.typing && to.typing)) return;
    if (change.type === 'presence' && !(from.presence && to.presence)) return;
    if (change.type === 'message.created' && !to.messages) return;
    for (const c of targets) {
      try {
        if ((await identity(c.token)) === c.user && c.peer === change.user) {
          emit(c.socket, {
            type: change.type,
            peer: change.user,
            id: change.id,
            active: change.active,
          });
        }
      } catch {
        c.socket.close(1008, 'Session ended');
      }
    }
  }
  function change(event: Change) {
    void publish(event).catch(() => undefined);
  }
  api.changes.on('change', change);
  http.once('close', () => {
    api.changes.off('change', change);
    for (const socket of sockets.clients) socket.terminate();
    sockets.close();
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
      let client: Client | undefined;
      let previous = '';
      let timer = setTimeout(
        () => ws.close(1008, 'Authentication required'),
        5000,
      );
      let busy = false,
        windowEnd = 0,
        frames = 0;
      function leave(c: Client) {
        const old = c.peer;
        c.peer = undefined;
        if (
          old &&
          ![...clients].some(
            (other) => other.user === c.user && other.peer === old,
          )
        ) {
          change({ type: 'presence', user: c.user, peer: old, active: false });
        }
      }
      ws.once('close', () => {
        clearTimeout(timer);
        if (client) {
          clients.delete(client);
          leave(client);
        }
      });
      async function update(c: Client) {
        try {
          await identity(c.token);
          const summary = JSON.stringify(await api.notifications(c.user));
          if (ws.readyState !== WebSocket.OPEN) return;
          if (previous !== summary) {
            emit(ws, { type: previous ? 'notifications.changed' : 'ready' });
            previous = summary;
          }
          timer = setTimeout(() => void update(c), 10000);
        } catch {
          ws.close(1008, 'Session ended');
        }
      }
      async function handle(raw: string) {
        if (!client) {
          if (!raw.startsWith('Bearer ')) throw Error('Token required');
          const token = raw.slice(7);
          const user = await identity(token);
          if (ws.readyState !== WebSocket.OPEN) return;
          clearTimeout(timer);
          client = { socket: ws, token, user };
          clients.add(client);
          await update(client);
          return;
        }
        const c = client;
        await identity(c.token);
        let parsed: unknown;
        try {
          parsed = JSON.parse(raw);
        } catch {
          parsed = null;
        }
        const input = command.safeParse(parsed);
        if (!input.success) {
          emit(ws, { type: 'error', status: 400 });
          return;
        }
        const data = input.data;
        const reply = (result: Record<string, unknown>) =>
          emit(ws, { requestId: data.requestId, ...result });
        try {
          if (data.type === 'join') {
            await api.pair(c.user, data.peer);
            leave(c);
            c.peer = data.peer;
            change({
              type: 'presence',
              user: c.user,
              peer: c.peer,
              active: true,
            });
            for (const other of clients) {
              if (other.user === c.peer && other.peer === c.user) {
                try {
                  await identity(other.token);
                } catch {
                  other.socket.close(1008, 'Session ended');
                  continue;
                }
                change({
                  type: 'presence',
                  user: other.user,
                  peer: c.user,
                  active: true,
                });
                break;
              }
            }
            reply({ type: 'joined', peer: c.peer });
            return;
          }
          if (data.type === 'leave') {
            leave(c);
            reply({ type: 'left' });
            return;
          }
          if (!c.peer) {
            reply({ type: 'error', status: 409 });
            return;
          }
          if (data.type === 'send') {
            const now = Date.now();
            for (const [key, b] of budgets)
              if (b.until <= now) budgets.delete(key);
            const budget = budgets.get(c.user) ?? {
              until: now + 60000,
              count: 0,
            };
            budgets.set(c.user, budget);
            if (++budget.count > 30) {
              reply({ type: 'error', status: 429 });
              return;
            }
            const message = await api.send(c.user, c.peer, data);
            reply({ type: 'sent', id: message.id, clientId: message.clientId });
          } else if (data.type === 'receipt') {
            await api.receipt(c.user, data.id, data.state, c.peer);
            reply({ type: 'receipt', id: data.id, state: data.state });
          } else {
            await api.pair(c.user, c.peer);
            change({
              type: 'typing',
              user: c.user,
              peer: c.peer,
              active: data.active,
            });
            reply({ type: 'ack' });
          }
        } catch (error) {
          reply({
            type: 'error',
            status: error instanceof HttpException ? error.getStatus() : 500,
          });
        }
      }
      ws.on('message', (raw, binary) => {
        if (Date.now() >= windowEnd) {
          windowEnd = Date.now() + 10000;
          frames = 0;
        }
        if (binary || ++frames > 40) {
          ws.close(1008, 'Invalid frame or rate exceeded');
          return;
        }
        if (busy) {
          emit(ws, { type: 'error', status: 429 });
          return;
        }
        busy = true;
        void handle(raw.toString())
          .catch(() => ws.close(1008, 'Session ended'))
          .finally(() => {
            busy = false;
          });
      });
    });
  });
}
