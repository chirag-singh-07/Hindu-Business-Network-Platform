"use client"
import { useId, useRef, useState } from "react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupTextarea } from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { useRequest } from "./data"

export function Decision({
  label,
  description,
  path,
  body = {},
  method = "PATCH",
  destructive = false,
  requireReason = true,
  changed,
}: {
  label: string
  description: string
  path: string
  body?: Record<string, unknown>
  method?: "PATCH" | "POST" | "DELETE"
  destructive?: boolean
  requireReason?: boolean
  changed: () => void
}) {
  const request = useRequest(),
    id = useId(),
    lock = useRef(false)
  const [open, setOpen] = useState(false),
    [reason, setReason] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState(false)
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (lock.current || (requireReason && !reason.trim())) return
    lock.current = true
    setBusy(true)
    setError("")
    try {
      await request(
        path,
        undefined,
        method === "DELETE"
          ? undefined
          : { ...body, ...(requireReason ? { reason: reason.trim() } : {}) },
        method
      )
      setOpen(false)
      setSuccess(true)
      changed()
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "The action failed. Please retry."
      )
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return (
    <div className="grid gap-2">
      <Button
        variant={destructive ? "destructive" : "outline"}
        onClick={() => {
          setReason("")
          setError("")
          setSuccess(false)
          setOpen(true)
        }}
      >
        {label}
      </Button>
      {success && (
        <p role="status" className="text-sm text-muted-foreground">
          Action completed.
        </p>
      )}
      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!lock.current) setOpen(v)
        }}
      >
        <DialogContent
          showCloseButton={!busy}
          className="max-h-[90dvh] overflow-y-auto sm:max-w-lg"
        >
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
          <form onSubmit={submit} className="grid gap-4">
            {requireReason && (
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor={id}>Reason for this action</FieldLabel>
                  <InputGroup>
                    <InputGroupTextarea
                      id={id}
                      required
                      disabled={busy}
                      maxLength={500}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Explain your decision clearly"
                    />
                  </InputGroup>
                </Field>
              </FieldGroup>
            )}
            {error && (
              <Alert variant="destructive">
                <AlertTitle>Action unsuccessful</AlertTitle>
                <AlertDescription>
                  {error} Refresh the list if the record has changed.
                </AlertDescription>
              </Alert>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant={destructive ? "destructive" : "default"}
                disabled={busy || (requireReason && !reason.trim())}
              >
                {busy && <Spinner data-icon="inline-start" />}Confirm{" "}
                {label.toLowerCase()}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
