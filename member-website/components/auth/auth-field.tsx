"use client"

import { useState, type ComponentProps } from "react"
import { Eye, EyeOff } from "lucide-react"
import { CheckedField } from "@/components/checked-form"
import { FieldDescription, FieldLabel, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function AuthField({
  id,
  label,
  type = "text",
  placeholder,
  description,
  autoComplete,
  maxLength,
  minLength,
  defaultValue,
  pattern,
  required = true,
}: {
  id: string
  label: string
  type?: string
  placeholder?: string
  description?: string
  autoComplete?: string
  maxLength?: number
  minLength?: number
  defaultValue?: string
  pattern?: string
  required?: boolean
}) {
  return (
    <FieldGroup>
      <CheckedField name={id}>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <Input
          inputMode={id === "code" ? "numeric" : undefined}
          id={id}
          name={id}
          type={type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          maxLength={maxLength}
          minLength={minLength}
          defaultValue={defaultValue}
          pattern={pattern}
          required={required}
        />
        {description ? (
          <FieldDescription>{description}</FieldDescription>
        ) : null}
      </CheckedField>
    </FieldGroup>
  )
}

type PasswordInputProps = Omit<ComponentProps<typeof Input>, "type">

export function PasswordInput({ className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        className={`pr-12 ${className ?? ""}`}
      />
      <button
        type="button"
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        title={visible ? "Hide password" : "Show password"}
        onClick={() => setVisible((current) => !current)}
        className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {visible ? (
          <EyeOff aria-hidden="true" className="size-4" />
        ) : (
          <Eye aria-hidden="true" className="size-4" />
        )}
      </button>
    </div>
  )
}

export function AuthPasswordField({
  id,
  label,
  placeholder,
  description,
  autoComplete,
  maxLength,
  minLength,
}: {
  id: string
  label: string
  placeholder?: string
  description?: string
  autoComplete?: string
  maxLength?: number
  minLength?: number
}) {
  return (
    <FieldGroup>
      <CheckedField name={id}>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <PasswordInput
          id={id}
          name={id}
          placeholder={placeholder}
          autoComplete={autoComplete}
          maxLength={maxLength}
          minLength={minLength}
          required
        />
        {description ? (
          <FieldDescription>{description}</FieldDescription>
        ) : null}
      </CheckedField>
    </FieldGroup>
  )
}
