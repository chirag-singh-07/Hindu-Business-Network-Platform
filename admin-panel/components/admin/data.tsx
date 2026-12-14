"use client"
import { useCallback, useEffect, useState } from "react"
import { useAdminAuth } from "@/components/admin-auth-provider"
import { API_BASE, getApiMessage } from "@/lib/admin-auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"
import {
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  Inbox,
  AlertCircle,
} from "lucide-react"

export function useRequest() {
  const { accessToken, refreshAccessToken } = useAdminAuth()
  return useCallback(
    async <T,>(
      path: string,
      signal?: AbortSignal,
      body?: unknown,
      method: "GET" | "PATCH" | "POST" | "DELETE" = body ? "PATCH" : "GET"
    ): Promise<T> => {
      const send = (token: string) =>
        fetch(API_BASE + "/admin/" + path, {
          method,
          credentials: "include",
          cache: "no-store",
          signal,
          headers: {
            Authorization: "Bearer " + token,
            "X-Client-Type": "browser",
            ...(body ? { "Content-Type": "application/json" } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
        })
      let response = await send(accessToken)
      if (response.status === 401 && !signal?.aborted) {
        const fresh = await refreshAccessToken()
        if (!fresh)
          throw new Error(
            "Your session expired. Check your session or sign in again."
          )
        response = await send(fresh)
      }
      if (!response.ok) throw new Error(await getApiMessage(response))
      return response.json()
    },
    [accessToken, refreshAccessToken]
  )
}

export function useData<T>(path: string) {
  const request = useRequest()
  const [version, bump] = useState(0)
  const [result, setResult] = useState<{
    path: string
    version: number
    data?: T
    error?: string
  }>()
  useEffect(() => {
    const controller = new AbortController()
    const signal = controller.signal
    request<T>(path, signal)
      .then((data) => {
        if (!signal.aborted) setResult({ path, version, data })
      })
      .catch((e) => {
        if (!signal.aborted)
          setResult({
            path,
            version,
            error: e instanceof Error ? e.message : "Could not load records.",
          })
      })
    return () => controller.abort()
  }, [request, path, version])
  const ready = result?.path === path && version === result.version
  return {
    data: ready ? result.data : undefined,
    error: ready ? result.error : undefined,
    loading: !ready,
    refresh: () => bump((v) => v + 1),
  }
}
export type Page<T> = { items: T[]; nextCursor: string | null }
export function usePages<T extends Page<unknown>>(path: string) {
  const [history, setHistory] = useState<string[]>([])
  const cursor = history.at(-1)
  const result = useData<T>(
    path + (cursor ? (path.includes("?") ? "&" : "?") + "before=" + cursor : "")
  )
  const next = result.data?.nextCursor
  const pager =
    history.length || next ? (
      <div className="flex items-center justify-between gap-2 border-t pt-4">
        <Button
          variant="outline"
          disabled={!history.length || result.loading}
          onClick={() => setHistory((h) => h.slice(0, -1))}
        >
          <ArrowLeft data-icon="inline-start" />
          Previous
        </Button>
        <span className="text-xs text-muted-foreground">
          Page {history.length + 1}
        </span>
        <Button
          variant="outline"
          disabled={!next}
          onClick={() => next && setHistory((h) => [...h, next])}
        >
          Next
          <ArrowRight data-icon="inline-end" />
        </Button>
      </div>
    ) : null
  return { ...result, pager, first: () => setHistory([]) }
}
export function Heading({
  title,
  subtitle,
  refresh,
  loading,
}: {
  title: string
  subtitle: string
  refresh: () => void
  loading: boolean
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
      </div>
      <Button variant="outline" onClick={refresh} disabled={loading}>
        <RefreshCw
          data-icon="inline-start"
          className={loading ? "animate-spin motion-reduce:animate-none" : ""}
        />
        Refresh
      </Button>
    </div>
  )
}
export function Results({
  loading,
  error,
  empty,
  refresh,
  children,
}: {
  loading: boolean
  error?: string
  empty?: string
  refresh: () => void
  children: React.ReactNode
}) {
  if (error)
    return (
      <Alert variant="destructive">
        <AlertCircle />
        <AlertTitle>Couldn’t load records</AlertTitle>
        <AlertDescription>
          {error}
          <Button variant="outline" className="ml-2" onClick={refresh}>
            Try again
          </Button>
        </AlertDescription>
      </Alert>
    )
  if (loading)
    return (
      <div role="status" className="grid gap-3">
        <span className="sr-only">Loading records</span>
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
    )
  if (empty)
    return (
      <Card>
        <CardContent
          role="status"
          className="grid min-h-52 place-content-center justify-items-center gap-3 text-center"
        >
          <Inbox className="size-8 text-primary" />
          <p className="font-medium">{empty}</p>
        </CardContent>
      </Card>
    )
  return children
}
export function date(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  })
}
