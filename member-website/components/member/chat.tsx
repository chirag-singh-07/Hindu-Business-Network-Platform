"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { NotificationCenter } from "./notification-center";
import { memberAccessToken, memberLiveUrl } from "@/lib/member-session";
import { cn } from "@/lib/utils";
import {
  api,
  Action,
  Editor,
  Person,
  Title,
  Jump,
  State,
  useList,
  useData,
  date,
  Report,
  type Profile,
  type Plan,
} from "./shared";

type Chat = { peerId: string; unread: number; updatedAt: string };
type Notice = {
  pendingRequests: number;
  receivedReviews: number;
  conversations: Chat[];
  moreConversations: boolean;
};
type Message = {
  id: string;
  senderId: string;
  recipientId: string;
  text: string | null;
  createdAt: string;
  readAt?: string;
  deliveredAt?: string;
};
function ChatName({ id, info }: { id: string; info?: string }) {
  const r = useData<Profile>("/members/" + id + "/profile");
  return (
    <Person
      name={r.data?.displayName ?? "Member " + id.slice(-6)}
      info={info}
    />
  );
}
function Conversation({ chat }: { chat: Chat }) {
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <ChatName id={chat.peerId} info={date(chat.updatedAt)} />
        <Jump href={"/member/messages?peer=" + chat.peerId}>
          {chat.unread ? chat.unread + " unread" : "Open chat"}
        </Jump>
      </CardContent>
    </Card>
  );
}
export function Notifications({ compact = false }: { compact?: boolean }) {
  const r = useData<Notice>("/notifications", 30000);
  const d = r.data;
  const unread = d?.conversations.reduce((sum, c) => sum + c.unread, 0) ?? 0;
  if (!compact) return <NotificationCenter />;
  return (
    <>
      {!compact && <Title title="Notifications" refresh={r.refresh} />}
      <State {...r}>
        {d && (
          <Card>
            <CardContent className="grid gap-3">
              <h2 className="font-semibold">Network activity</h2>
              {[
                [
                  "/member/connections?tab=incoming",
                  "Requests",
                  d.pendingRequests,
                ],
                [
                  "/member/messages",
                  "Unread messages",
                  unread + (d.moreConversations ? "+" : ""),
                ],
                ["/member/reviews", "Reviews received", d.receivedReviews],
              ].map(([href, label, n]) => (
                <a
                  key={href}
                  href={String(href)}
                  className="flex items-center justify-between gap-2 text-sm hover:text-primary"
                >
                  {label}
                  <Badge variant="secondary">{n}</Badge>
                </a>
              ))}
            </CardContent>
          </Card>
        )}
        {!compact &&
          d?.conversations
            .filter((c) => c.unread)
            .slice(0, 5)
            .map((c) => <Conversation chat={c} key={c.peerId} />)}
      </State>
    </>
  );
}
function Thread({ peer, me }: { peer: string; me: string }) {
  const path = "/conversations/" + peer + "/messages";
  const r = useList<Message>(path, "before", 12000);
  const pending = useRef<{ text: string; clientId: string } | null>(null);
  const [form, reset] = useState(0);
  const refreshHistory = useRef(r.first);
  const liveSocket = useRef<WebSocket | null>(null);
  const typingTimer = useRef<number | undefined>(undefined);
  const remoteTypingTimer = useRef<number | undefined>(undefined);
  const joined = useRef(false);
  const [live, setLive] = useState(false);
  const [presence, setPresence] = useState(false);
  const [typing, setTyping] = useState(false);
  const [liveMessages, setLiveMessages] = useState<Message[]>([]);
  const lastMessageId = useRef("");
  const catchingUp = useRef(false);
  const typingSent = useRef(false);
  const catchUpRef = useRef<() => Promise<void>>(async () => undefined);
  useEffect(() => {
    refreshHistory.current = r.first;
  }, [r.first]);
  useEffect(() => {
    if (!lastMessageId.current && r.data?.items.length)
      lastMessageId.current = r.data.items[0].id;
  }, [r.data]);
  async function catchUp() {
    if (catchingUp.current) return;
    const initialCursor = lastMessageId.current;
    if (!initialCursor) {
      refreshHistory.current();
      return;
    }
    catchingUp.current = true;
    try {
      let cursor = initialCursor;
      for (;;) {
        const page = await api<{ items: Message[]; nextCursor: string | null }>(
          path + "?after=" + encodeURIComponent(cursor) + "&limit=50",
        );
        if (page.items.length) {
          setLiveMessages((current) => {
            const seen = new Set(current.map((item) => item.id));
            return [...current, ...page.items.filter((item) => !seen.has(item.id))];
          });
          cursor = page.items.at(-1)!.id;
          lastMessageId.current = cursor;
        }
        if (!page.nextCursor || page.nextCursor === initialCursor) break;
        if (page.nextCursor === cursor && page.items.length === 0) break;
        if (page.nextCursor === cursor) continue;
        cursor = page.nextCursor;
      }
    } catch {
      refreshHistory.current();
    } finally {
      catchingUp.current = false;
    }
  }
  catchUpRef.current = catchUp;
  useEffect(() => {
    if (r.data?.items.length) {
      if (!lastMessageId.current)
        lastMessageId.current = r.data.items[0].id;
      if (joined.current) void catchUpRef.current();
    }
  }, [r.data]);
  useEffect(() => {
    let stopped = false;
    let socket: WebSocket | undefined;
    let retry: number | undefined;
    async function connect() {
      try {
        const access = await memberAccessToken();
        if (stopped) return;
        socket = new WebSocket(memberLiveUrl());
        liveSocket.current = socket;
        joined.current = false;
        socket.onopen = () => socket?.send("Bearer " + access);
        socket.onmessage = (event) => {
          let message: { type?: string; peer?: string; active?: boolean };
          try {
            message = JSON.parse(String(event.data));
          } catch {
            return;
          }
          if (message.type === "ready") {
            setLive(true);
            socket?.send(
              JSON.stringify({
                version: 1,
                requestId: "join-" + crypto.randomUUID(),
                type: "join",
                peer,
              }),
            );
          } else if (message.type === "joined") {
            joined.current = true;
            void catchUpRef.current();
          } else if (message.type === "notifications.changed") {
            void catchUpRef.current();
          } else if (
            message.peer === peer &&
            ["message.created", "message.delivered", "message.read"].includes(
              message.type ?? "",
            )
          ) {
            if (message.type === "message.created") void catchUpRef.current();
            else refreshHistory.current();
          } else if (message.peer === peer && message.type === "presence") {
            setPresence(!!message.active);
          } else if (message.peer === peer && message.type === "typing") {
            setTyping(!!message.active);
            window.clearTimeout(remoteTypingTimer.current);
            if (message.active)
              remoteTypingTimer.current = window.setTimeout(
                () => setTyping(false),
                3000,
              );
          }
        };
        socket.onclose = () => {
          setLive(false);
          joined.current = false;
          if (liveSocket.current === socket) liveSocket.current = null;
          setPresence(false);
          setTyping(false);
          window.clearTimeout(remoteTypingTimer.current);
          typingSent.current = false;
          if (!stopped) retry = window.setTimeout(() => void connect(), 3000);
        };
        socket.onerror = () => socket?.close();
      } catch {
        if (!stopped) retry = window.setTimeout(() => void connect(), 5000);
      }
    }
    void connect();
    return () => {
      stopped = true;
      window.clearTimeout(retry);
      socket?.close();
      liveSocket.current = null;
      joined.current = false;
      typingSent.current = false;
      window.clearTimeout(typingTimer.current);
      window.clearTimeout(remoteTypingTimer.current);
    };
  }, [peer]);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <ChatName id={peer} />
          <p className="mt-1 text-xs text-muted-foreground">
            {typing
              ? "Typing…"
              : presence
                ? "Active in chat"
                : live
                  ? "Live updates on"
                  : "Connecting to live updates…"}
          </p>
        </div>
        <Jump href="/member/messages">Inbox</Jump>
      </div>
      <State
        {...r}
        empty={r.data?.items.length ? undefined : "Send your first message."}
      >
        {r.pager}
        {[
          ...new Map(
            [...(r.data?.items ?? []), ...liveMessages]
              .map((message) => [message.id, message] as const),
          ).values(),
        ]
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
          .map((m) => {
          const mine = m.senderId === me;
          return (
            <article
              key={m.id}
              className={cn(
                "grid w-fit max-w-[94%] gap-2 rounded-2xl border p-4 sm:max-w-[80%]",
                mine
                  ? "justify-self-end rounded-br-sm bg-accent"
                  : "rounded-bl-sm bg-card",
              )}
            >
              <p className="whitespace-pre-wrap wrap-anywhere">
                {m.text ?? "Message removed"}
              </p>
              <span className="text-xs text-muted-foreground">
                {date(m.createdAt)}{" "}
                {mine &&
                  (m.readAt ? "Read" : m.deliveredAt ? "Delivered" : "Sent")}
              </span>
              {!mine && m.text && (
                <>
                  {!m.readAt && (
                    <Action
                      path={"/messages/" + m.id + "/read"}
                      method="PUT"
                      after={r.refresh}
                    >
                      Mark as read
                    </Action>
                  )}
                  <Report kind="message" id={m.id} />
                </>
              )}
            </article>
          );
          })}
      </State>
      <Card>
        <CardContent>
          <Editor
            key={form}
            fields={[["text", "Message", 2000, "textarea"]]}
            submit="Send message"
            onFieldChange={(name, value) => {
              if (
                name !== "text" ||
                !joined.current ||
                liveSocket.current?.readyState !== WebSocket.OPEN
              )
                return;
              const active = !!value.trim();
              window.clearTimeout(typingTimer.current);
              if (active !== typingSent.current) {
                typingSent.current = active;
                liveSocket.current.send(
                  JSON.stringify({
                    version: 1,
                    requestId: "typing-" + crypto.randomUUID(),
                    type: "typing",
                    active,
                  }),
                );
              }
              if (active)
                typingTimer.current = window.setTimeout(() => {
                  if (
                    joined.current &&
                    liveSocket.current?.readyState === WebSocket.OPEN
                  ) {
                    typingSent.current = false;
                    liveSocket.current.send(
                      JSON.stringify({
                        version: 1,
                        requestId: "typing-" + crypto.randomUUID(),
                        type: "typing",
                        active: false,
                      }),
                    );
                  }
                }, 1800);
            }}
            save={async (data) => {
              const text = data.text.trim();
              if (!text) throw Error("Enter a message.");
              if (pending.current?.text !== text)
                pending.current = { text, clientId: crypto.randomUUID() };
              await api(path, "POST", pending.current);
              if (
                joined.current &&
                liveSocket.current?.readyState === WebSocket.OPEN
              ) {
                typingSent.current = false;
                liveSocket.current.send(
                  JSON.stringify({
                    version: 1,
                    requestId: "typing-" + crypto.randomUUID(),
                    type: "typing",
                    active: false,
                  }),
                );
              }
              pending.current = null;
              reset((k) => k + 1);
              r.first();
            }}
          />
        </CardContent>
      </Card>
    </>
  );
}
function Inbox() {
  const r = useList<Chat>("/conversations", "before", 20000);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Jump href="/member/connections">Message a connection</Jump>
        <Button variant="ghost" size="sm" onClick={r.refresh}>
          Refresh
        </Button>
      </div>
      <State
        {...r}
        empty={r.data?.items.length ? undefined : "No conversations yet."}
      >
        {r.data?.items.map((c) => (
          <Conversation chat={c} key={c.peerId} />
        ))}
      </State>
      {r.pager}
    </>
  );
}
export function Messages({ peer, me }: { peer?: string; me: string }) {
  const access = useData<Plan>("/membership/me", 60000);
  return (
    <>
      <Title title="Messages" refresh={access.refresh} />
      <State {...access}>
        {access.data?.entitlements.includes("chat.send") ? (
          peer ? (
            <Thread key={peer} peer={peer} me={me} />
          ) : (
            <Inbox />
          )
        ) : (
          <Card>
            <CardContent className="grid gap-4">
              <p>
                Direct messaging requires a plan with chat access and an
                accepted connection.
              </p>
              <Jump href="/member/membership">View membership</Jump>
            </CardContent>
          </Card>
        )}
      </State>
    </>
  );
}
