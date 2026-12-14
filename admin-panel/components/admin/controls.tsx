"use client"
import { useId, useState, type FormEvent } from "react"
import { Plus, Trash2, CheckCircle2 } from "lucide-react"
import { useAdminAuth } from "@/components/admin-auth-provider"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupInput,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { useRequest } from "./data"

type Input = [
  name: string,
  label: string,
  max: number,
  type?: "email" | "url" | "textarea" | "number",
]
const forms = {
  member: {
    title: "Add member",
    submit: "Create pending account",
    hint: "No invitation is sent. Ask the member to register with this email, choose a password and verify their address.",
    fields: [
      ["firstName", "First name", 60],
      ["lastName", "Last name", 60],
      ["email", "Email address", 254, "email"],
    ],
  },
  post: {
    title: "Add post",
    submit: "Publish post",
    hint: "This post will appear in the public feed as HBN staff.",
    fields: [["content", "Post", 3000, "textarea"]],
  },
  comment: {
    title: "Add comment",
    submit: "Publish comment",
    hint: "This reply will be public and labeled HBN staff.",
    fields: [["content", "Comment", 2000, "textarea"]],
  },
  review: {
    title: "Add review",
    submit: "Publish staff review",
    hint: "Members who can view this profile can see the staff label. One review per staff account per member, even after deletion. Staff reviews do not affect peer ratings.",
    fields: [
      ["rating", "Rating (1 to 5)", 5, "number"],
      ["text", "Review", 1000, "textarea"],
    ],
  },
  draft: {
    title: "Add draft",
    submit: "Save draft",
    hint: "Only you can open this draft. Saving it does not publish an advertisement.",
    fields: [
      ["title", "Title", 100],
      ["copy", "Advertisement copy", 500, "textarea"],
      ["url", "Destination URL (HTTPS)", 2048, "url"],
    ],
  },
} satisfies Record<
  string,
  { title: string; submit: string; hint: string; fields: Input[] }
>

export function CreateRecord({
  kind,
  path,
  changed,
}: {
  kind: keyof typeof forms
  path: string
  changed: () => void
}) {
  const { admin } = useAdminAuth()
  const request = useRequest()
  const id = useId()
  const [open, toggle] = useState(false)
  const [saving, save] = useState(false)
  const [error, fail] = useState("")
  const [success, done] = useState(false)
  if (admin?.role !== "super_admin") return null
  const form = forms[kind]
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const values = new FormData(event.currentTarget)
    const body = Object.fromEntries(
      form.fields.map(([key]) => {
        const value = String(values.get(key) ?? "").trim()
        return [key, key === "rating" ? Number(value) : value]
      })
    )
    save(true)
    fail("")
    try {
      await request(path, undefined, body, "POST")
      toggle(false)
      done(true)
      changed()
    } catch (e) {
      fail(e instanceof Error ? e.message : "Could not save this record.")
    } finally {
      save(false)
    }
  }
  if (!open)
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Button
          onClick={() => {
            toggle(true)
            done(false)
            fail("")
          }}
          aria-expanded={false}
        >
          <Plus data-icon="inline-start" />
          {form.title}
        </Button>
        {success && (
          <span role="status" className="flex items-center gap-2 text-sm">
            <CheckCircle2 className="size-4 text-primary" />
            {kind === "member"
              ? "Pending account created. Ask the member to register with the same email."
              : kind === "draft"
                ? "Draft saved."
                : "Published."}
          </span>
        )}
      </div>
    )
  return (
    <Card className="min-w-0 border-primary/30">
      <CardHeader>
        <CardTitle>{form.title}</CardTitle>
        <CardDescription>{form.hint}</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="grid grid-cols-1 gap-5" onSubmit={submit}>
          <FieldGroup
            className={
              kind === "member"
                ? "grid grid-cols-1 gap-4 sm:grid-cols-2"
                : "gap-4"
            }
          >
            {form.fields.map(([name, label, max, type]: Input) => (
              <Field
                key={name}
                className={type === "email" ? "sm:col-span-2" : ""}
              >
                <FieldLabel htmlFor={id + name}>{label}</FieldLabel>
                <InputGroup>
                  {type === "textarea" ? (
                    <InputGroupTextarea
                      id={id + name}
                      name={name}
                      required
                      disabled={saving}
                      maxLength={max}
                      className="min-h-24"
                    />
                  ) : (
                    <InputGroupInput
                      id={id + name}
                      name={name}
                      type={type ?? "text"}
                      required
                      disabled={saving}
                      maxLength={max}
                      min={type === "number" ? 1 : undefined}
                      max={type === "number" ? max : undefined}
                      placeholder={type === "url" ? "https://" : undefined}
                    />
                  )}
                </InputGroup>
              </Field>
            ))}
          </FieldGroup>
          {error && (
            <Alert variant="destructive">
              <AlertTitle>{error}</AlertTitle>
            </Alert>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={saving}>
              {saving && <Spinner data-icon="inline-start" />}
              {form.submit}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => toggle(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

export function DeleteRecord({
  kind,
  path,
  changed,
}: {
  kind: "post" | "comment" | "draft" | "review"
  path: string
  changed: () => void
}) {
  const { admin } = useAdminAuth()
  const request = useRequest()
  const [busy, setBusy] = useState(false)
  const [error, fail] = useState("")
  if (admin?.role !== "super_admin") return null
  async function remove() {
    if (
      busy ||
      !window.confirm(
        "Delete this " +
          kind +
          (kind === "post" ? " and its comments and likes" : "") +
          "? This cannot be undone."
      )
    )
      return
    setBusy(true)
    fail("")
    try {
      await request(path, undefined, undefined, "DELETE")
      changed()
    } catch (e) {
      fail(e instanceof Error ? e.message : "Could not delete this record.")
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="grid min-w-0 justify-items-start gap-2">
      <Button size="sm" disabled={busy} variant="destructive" onClick={remove}>
        {busy ? (
          <Spinner data-icon="inline-start" />
        ) : (
          <Trash2 data-icon="inline-start" />
        )}
        Delete {kind}
      </Button>
      {error && (
        <Alert variant="destructive">
          <AlertTitle>{error}</AlertTitle>
        </Alert>
      )}
    </div>
  )
}
