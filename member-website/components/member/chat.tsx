"use client"
import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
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
} from "./shared"

type Chat = { peerId: string; unread: number; updatedAt: string }
type Notice = {
  pendingRequests: number
  receivedReviews: number
  conversations: Chat[]
  moreConversations: boolean
}
type Message = {
  id: string
  senderId: string
  recipientId: string
  text: string | null
  createdAt: string
  readAt?: string
  deliveredAt?: string
}
function ChatName({ id, info }: { id: string; info?: string }) {
  const r = useData<Profile>("/members/" + id + "/profile")
  return (
    <Person
      name={r.data?.displayName ?? "Member " + id.slice(-6)}
      info={info}
    />
  )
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
  )
}
export function Notifications({ compact = false }: { compact?: boolean }) {
  const r = useData<Notice>("/notifications", 30000)
  const d = r.data
  const unread = d?.conversations.reduce((sum, c) => sum + c.unread, 0) ?? 0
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
  )
}
function Thread({ peer, me }: { peer: string; me: string }) {
  const path = "/conversations/" + peer + "/messages"
  const r = useList<Message>(path, "before", 12000)
  const pending = useRef<{ text: string; clientId: string } | null>(null)
  const [form, reset] = useState(0)
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ChatName id={peer} />
        <Jump href="/member/messages">Inbox</Jump>
      </div>
      <State
        {...r}
        empty={r.data?.items.length ? undefined : "Send your first message."}
      >
        {r.pager}
        {[...(r.data?.items ?? [])].reverse().map((m) => {
          const mine = m.senderId === me
          return (
            <article
              key={m.id}
              className={cn(
                "grid w-fit max-w-[94%] gap-2 rounded-2xl border p-4 sm:max-w-[80%]",
                mine
                  ? "justify-self-end rounded-br-sm bg-accent"
                  : "rounded-bl-sm bg-card"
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
          )
        })}
      </State>
      <Card>
        <CardContent>
          <Editor
            key={form}
            fields={[["text", "Message", 2000, "textarea"]]}
            submit="Send message"
            save={async (data) => {
              const text = data.text.trim()
              if (!text) throw Error("Enter a message.")
              if (pending.current?.text !== text)
                pending.current = { text, clientId: crypto.randomUUID() }
              await api(path, "POST", pending.current)
              pending.current = null
              reset((k) => k + 1)
              r.first()
            }}
          />
        </CardContent>
      </Card>
    </>
  )
}
function Inbox() {
  const r = useList<Chat>("/conversations", "before", 20000)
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
  )
}
export function Messages({ peer, me }: { peer?: string; me: string }) {
  const access = useData<Plan>("/membership/me", 60000)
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
  )
}
