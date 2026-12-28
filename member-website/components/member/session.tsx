"use client"
import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react"
import Image from "next/image"
import { useData, type User, Jump } from "./shared"
import { Button } from "@/components/ui/button"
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
    return <Session.Provider value={r.data}>{children}</Session.Provider>
  return (
    <main className="grid min-h-svh place-content-center justify-items-center gap-5 px-6 text-center">
      <div className="relative grid size-20 place-items-center">
        <span
          aria-hidden
          className="absolute inset-0 rounded-full border-2 border-primary/20 border-t-primary motion-safe:animate-spin"
        />
        <Image
          src="/hbn-logo.jpg"
          alt="HBN"
          width={60}
          height={60}
          className="rounded-full"
        />
      </div>
      {r.loading ? (
        <p role="status">Checking your member session</p>
      ) : (
        <>
          <p role="alert">{r.error ?? "Sign in with a member account."}</p>
          <Button variant="outline" onClick={r.refresh}>
            Try again
          </Button>
          <Jump href={loginHref}>Sign in</Jump>
        </>
      )}
    </main>
  )
}
