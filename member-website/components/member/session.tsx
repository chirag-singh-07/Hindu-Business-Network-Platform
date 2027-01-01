"use client"
import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react"
import Image from "next/image"
import { useData, type User, Jump } from "./shared"
import { Button } from "@/components/ui/button"
import { MembershipPrompt } from "./membership-prompt"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
const Session = createContext<User | null>(null)
export function useMember() {
  const user = useContext(Session)
  if (!user) throw Error("Sign in required")
  return user
}
export default function SessionGate({ children }: { children: ReactNode }) {
  const loginHref = useSyncExternalStore(() => () => {}, () => {
    const event = new URLSearchParams(window.location.search).get("event")
    return window.location.pathname === "/member/city-groups" && event && /^[a-f0-9]{24}$/i.test(event)
      ? "/login?event=" + event : "/login"
  }, () => "/login")
  useEffect(() => {
    const login = () => {
      const event = new URLSearchParams(window.location.search).get("event")
      if (window.location.pathname === "/member/city-groups" && event && /^[a-f0-9]{24}$/i.test(event)) {
        window.location.replace("/login?event=" + event)
        return
      }
      const post = window.location.pathname.match(
        /^\/member\/posts\/([a-f0-9]{24})$/i
      )
      window.location.replace(post ? "/login?post=" + post[1] : "/login")
    }
    window.addEventListener("member-expired", login)
    return () => window.removeEventListener("member-expired", login)
  }, [])
  const r = useData<User>("/auth/me")
  if (r.data?.role === "member")
    return <Session.Provider value={r.data}>{children}<MembershipPrompt memberId={r.data.id} /></Session.Provider>
  return (
    <main className="member-stage grid min-h-svh place-items-center px-5 py-10 text-center">
      <div className="member-glass flex w-full max-w-sm flex-col items-center rounded-[32px] px-8 py-10">
        <div className="relative grid size-24 place-items-center">
          <span aria-hidden className="absolute inset-0 rounded-full border border-primary/20" />
          <span aria-hidden className="absolute inset-1 rounded-full border-[3px] border-primary/15 border-t-primary motion-safe:animate-spin" />
          <Image src="/hbn-logo.jpg" alt="HBN" width={65} height={65} priority className="size-[65px] rounded-full object-cover shadow-lg shadow-primary/15" />
        </div>
        {r.loading ? (
          <div role="status" aria-live="polite" className="mt-7">
            <h1 className="text-xl font-semibold tracking-tight">Opening your network</h1>
            <p className="mt-2 text-sm text-muted-foreground">Bringing your member space together</p>
            <span aria-hidden className="mt-5 flex justify-center gap-2"><span className="size-1.5 rounded-full bg-primary motion-safe:animate-pulse" /><span className="size-1.5 rounded-full bg-primary/65 motion-safe:animate-pulse [animation-delay:140ms]" /><span className="size-1.5 rounded-full bg-primary/40 motion-safe:animate-pulse [animation-delay:280ms]" /></span>
          </div>
        ) : (
          <div className="mt-7 grid w-full justify-items-center gap-4">
            <Alert variant="destructive" className="text-left"><AlertTitle>Couldn’t open your member space</AlertTitle><AlertDescription>{r.error ?? "Sign in with a member account."}</AlertDescription></Alert>
            <Button variant="outline" onClick={r.refresh}>Try again</Button>
            <Jump href={loginHref}>Sign in</Jump>
          </div>
        )}
      </div>
    </main>
  )
}
