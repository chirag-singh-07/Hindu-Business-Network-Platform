import { Field, FieldDescription, FieldLabel, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function AuthField({ id, label, type = "text", placeholder, description, autoComplete, maxLength, minLength, defaultValue, pattern }: {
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
}) {
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <Input id={id} name={id} type={type} placeholder={placeholder} autoComplete={autoComplete} maxLength={maxLength} minLength={minLength} defaultValue={defaultValue} pattern={pattern} required />
        {description ? <FieldDescription>{description}</FieldDescription> : null}
      </Field>
    </FieldGroup>
  )
}
