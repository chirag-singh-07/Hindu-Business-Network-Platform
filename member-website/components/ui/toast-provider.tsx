"use client"

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react"
import { CircleCheck, CircleX, X } from "lucide-react"

type ToastItem = { id: number; title: string; description?: string; variant: "success" | "error" }
type ToastContextValue = { toast: (item: Omit<ToastItem, "id">) => void }
const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const toast = useCallback((item: Omit<ToastItem, "id">) => {
    const id = Date.now() + Math.random()
    setItems((current) => [...current, { ...item, id }])
    window.setTimeout(() => setItems((current) => current.filter((entry) => entry.id !== id)), 5000)
  }, [])
  const value = useMemo(() => ({ toast }), [toast])
  return <ToastContext.Provider value={value}>
    {children}
    <div aria-live="polite" aria-atomic="false" className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-3">
      {items.map((item) => <div key={item.id} role={item.variant === "error" ? "alert" : "status"} className="pointer-events-auto flex gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-lg">
        {item.variant === "success" ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-primary" /> : <CircleX className="mt-0.5 size-5 shrink-0 text-destructive" />}
        <div className="min-w-0 flex-1"><p className="font-semibold">{item.title}</p>{item.description ? <p className="mt-1 text-sm text-muted-foreground">{item.description}</p> : null}</div>
        <button type="button" aria-label="Dismiss notification" className="rounded-md p-1 text-muted-foreground hover:bg-muted" onClick={() => setItems((current) => current.filter((entry) => entry.id !== item.id))}><X className="size-4" /></button>
      </div>)}
    </div>
  </ToastContext.Provider>
}

export function useToast() {
  const value = useContext(ToastContext)
  if (!value) throw new Error("useToast must be used within ToastProvider")
  return value
}
