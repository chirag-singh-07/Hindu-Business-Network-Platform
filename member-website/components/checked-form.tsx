"use client"
import {
  createContext,
  useContext,
  useState,
  useId,
  type ComponentProps,
} from "react"
import { clean, fieldMessage, imageMessage } from "@/lib/field-rules"
import { Field } from "@/components/ui/field"
type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
type Issues = Record<string, string>
const Errors = createContext<Issues>({})
const Feedback = createContext<{ id: string; message: string } | null>(null)

export function CheckedField({
  name,
  children,
  ...props
}: ComponentProps<typeof Field> & { name: string }) {
  const id = useId()
  const message = useContext(Errors)[name] || ""
  return (
    <Feedback.Provider value={{ id, message }}>
      <Field
        {...props}
        invalid={message ? true : undefined}
        data-invalid={message ? true : undefined}
      >
        {children}
        {message && (
          <p
            role="alert"
            id={id}
            className="text-sm text-destructive wrap-anywhere"
          >
            {message}
          </p>
        )}
      </Field>
    </Feedback.Provider>
  )
}
export function useFeedback() {
  const info = useContext(Feedback)
  return info?.message
    ? { "aria-invalid": true as const, "aria-describedby": info.id }
    : {}
}
export function CheckedTextarea(props: ComponentProps<"textarea">) {
  return <textarea {...props} {...useFeedback()} />
}
export function CheckedSelect(props: ComponentProps<"select">) {
  return <select {...props} {...useFeedback()} />
}
export function CheckedInput(props: ComponentProps<"input">) {
  return <input {...props} {...useFeedback()} />
}

function controls(form: HTMLFormElement) {
  return Array.from(form.elements).filter(
    (el): el is Control =>
      (el instanceof HTMLInputElement ||
        el instanceof HTMLSelectElement ||
        el instanceof HTMLTextAreaElement) &&
      !!el.name &&
      !el.disabled
  )
}
function validate(c: Control, form: HTMLFormElement) {
  const read = (key: string) =>
    (form.elements.namedItem(key) as Control | null)?.value
  if (c instanceof HTMLInputElement) {
    if (c.type === "file")
      return (
        imageMessage(c.files?.[0]) ||
        (!c.files?.length && c.required ? "Choose a business logo." : "")
      )
    if (c.type === "checkbox")
      return fieldMessage(c.name, c.checked ? "on" : "")
    if (c.validity.badInput) return "Enter a whole number from 1 to 5."
  }
  if (c instanceof HTMLSelectElement)
    return c.required && !c.value ? "Choose an option." : ""
  const message = fieldMessage(c.name, c.value, {
    required: c.required,
    min: c.minLength > 0 ? c.minLength : undefined,
    max: c.maxLength > 0 ? c.maxLength : undefined,
    country: read("countryCode"),
    password: read("newPassword"),
    signup: !!form.elements.namedItem("termsAccepted"),
  })
  if (message === "Enter a value to continue.") {
    if (c.name === "content") return "Write something before submitting."
    if (c.name === "code") return "Enter the six digits from your email."
    const label = c.labels?.[0]?.textContent?.trim()
    return label ? label + " is required." : message
  }
  return message || (!c.validity.valid ? c.validationMessage : "")
}
export function CheckedForm({
  onSubmit,
  children,
  ...props
}: ComponentProps<"form">) {
  const [issues, set] = useState<Issues>({})
  function update(form: HTMLFormElement, target: EventTarget, blur: boolean) {
    const changes: Issues = {}
    for (const c of controls(form)) {
      if (
        (c === target && (blur || c.type === "file")) ||
        (Object.hasOwn(issues, c.name) && c.type !== "file")
      )
        changes[c.name] = validate(c, form)
    }
    if (Object.keys(changes).length) set((prev) => ({ ...prev, ...changes }))
  }
  return (
    <Errors.Provider value={issues}>
      <form
        {...props}
        noValidate
        onBlurCapture={(e) => update(e.currentTarget, e.target, true)}
        onChangeCapture={(e) => update(e.currentTarget, e.target, false)}
        onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          const fields = controls(form)
          const next: Issues = {}
          for (const c of fields) next[c.name] = validate(c, form)
          const first = fields.find((c) => next[c.name])
          if (first) {
            set(next)
            first.focus()
            first
              .closest('[data-slot="field"]')
              ?.scrollIntoView({ block: "nearest" })
            return
          }
          set({})
          onSubmit?.(event)
        }}
      >
        {children}
      </form>
    </Errors.Provider>
  )
}
export function formData(form: HTMLFormElement) {
  const data = new FormData(form)
  for (const [name, value] of data)
    if (typeof value === "string") data.set(name, clean(name, value))
  return data
}
