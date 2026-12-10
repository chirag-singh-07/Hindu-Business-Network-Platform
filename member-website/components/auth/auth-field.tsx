import { Field, FieldDescription, FieldLabel, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function AuthField({ id, label, type = "text", placeholder, description, autoComplete, maxLength }: {
  id: string
  label: string
  type?: string
  placeholder?: string
  description?: string
  autoComplete?: string
  maxLength?: number
}) {
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <Input id={id} name={id} type={type} placeholder={placeholder} autoComplete={autoComplete} maxLength={maxLength} required />
        {description ? <FieldDescription>{description}</FieldDescription> : null}
      </Field>
    </FieldGroup>
  )
}
