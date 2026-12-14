"use client"
import {
  CheckedForm,
  CheckedField,
  CheckedSelect,
  CheckedTextarea,
  CheckedInput,
  formData,
} from "@/components/checked-form"

import { useEffect, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import {
  ArrowRight,
  BriefcaseBusiness,
  ImagePlus,
  MapPin,
  ShieldCheck,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { example, imageMessage } from "@/lib/field-rules"
import { FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useToast } from "@/components/ui/toast-provider"
import { memberApiFetch } from "@/lib/member-session"

export function BusinessSetupForm() {
  const router = useRouter()
  const { toast } = useToast()
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState("")
  const [logo, setLogo] = useState<File | null>(null)
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview]
  )

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!logo) {
      toast({
        title: "Business logo required",
        description: "Choose a PNG, JPEG, or WebP logo up to 5 MB.",
        variant: "error",
      })
      return
    }
    setBusy(true)
    const form = formData(event.currentTarget)
    form.set("logo", logo)
    form.set("visibility", "members")
    form.set("contactVisibility", "private")
    try {
      const response = await memberApiFetch("/members/me/business-profile", {
        method: "POST",
        body: form,
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok)
        throw new Error(
          Array.isArray(result.message)
            ? result.message.join(" ")
            : (result.message ?? "Your business profile could not be saved.")
        )
      toast({
        title: "Business profile created",
        description: "Your HBN member space is ready.",
        variant: "success",
      })
      router.push("/member")
    } catch (cause) {
      toast({
        title: "Business setup failed",
        description:
          cause instanceof Error
            ? cause.message
            : "Please sign in again and retry.",
        variant: "error",
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen bg-background px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="mb-7 flex items-center gap-3">
          <div className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
            <BriefcaseBusiness />
          </div>
          <div>
            <p className="text-xs font-bold tracking-[0.18em] text-primary uppercase">
              Final step · Business profile
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Introduce your business
            </h1>
          </div>
        </div>
        <p className="mb-6 max-w-2xl text-sm leading-6 text-muted-foreground">
          Add the details members need to understand what you offer. Your
          private address and contact details stay visible only to you unless
          you change their visibility later.
        </p>
        <Card className="border-border/70 shadow-sm">
          <CardContent className="p-5 sm:p-8">
            <CheckedForm onSubmit={submit} className="flex flex-col gap-6">
              <div className="grid gap-5 sm:grid-cols-2">
                <CheckedField name="businessName">
                  <FieldLabel htmlFor="businessName">Business name</FieldLabel>
                  <Input
                    id="businessName"
                    name="businessName"
                    maxLength={160}
                    required
                    placeholder={example("businessName")}
                  />
                </CheckedField>
                <CheckedField name="businessType">
                  <FieldLabel htmlFor="businessType">Business type</FieldLabel>
                  <CheckedSelect
                    id="businessType"
                    name="businessType"
                    required
                    className="h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value="">Choose a type</option>
                    <option value="product_based">Product based</option>
                    <option value="service_based">Service based</option>
                  </CheckedSelect>
                </CheckedField>
              </div>
              <CheckedField name="industry">
                <FieldLabel htmlFor="industry">Industry</FieldLabel>
                <Input
                  id="industry"
                  name="industry"
                  maxLength={80}
                  placeholder="e.g. Food, technology, consulting"
                  required
                />
              </CheckedField>
              <CheckedField name="description">
                <FieldLabel htmlFor="description">
                  Information about your business
                </FieldLabel>
                <CheckedTextarea
                  id="description"
                  name="description"
                  required
                  minLength={10}
                  maxLength={1500}
                  rows={5}
                  placeholder="What do you offer, and who do you serve?"
                  className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </CheckedField>
              <div className="flex items-center gap-2 text-sm font-semibold">
                <MapPin className="size-4 text-primary" />
                Business location
              </div>
              <CheckedField name="addressLine1">
                <FieldLabel htmlFor="addressLine1">Business address</FieldLabel>
                <Input
                  id="addressLine1"
                  name="addressLine1"
                  maxLength={160}
                  required
                  placeholder={example("addressLine1")}
                />
              </CheckedField>
              <div className="grid gap-5 sm:grid-cols-2">
                <CheckedField name="city">
                  <FieldLabel htmlFor="city">City / location</FieldLabel>
                  <Input
                    id="city"
                    name="city"
                    maxLength={80}
                    required
                    placeholder={example("city")}
                  />
                </CheckedField>
                <CheckedField name="state">
                  <FieldLabel htmlFor="state">State / region</FieldLabel>
                  <Input
                    id="state"
                    name="state"
                    maxLength={80}
                    required
                    placeholder={example("state")}
                  />
                </CheckedField>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <CheckedField name="countryCode">
                  <FieldLabel htmlFor="countryCode">Country code</FieldLabel>
                  <Input
                    id="countryCode"
                    name="countryCode"
                    maxLength={2}
                    placeholder="IN"
                    required
                  />
                </CheckedField>
                <CheckedField name="postalCode">
                  <FieldLabel htmlFor="postalCode">Postal code</FieldLabel>
                  <Input
                    id="postalCode"
                    name="postalCode"
                    maxLength={20}
                    required
                    placeholder={example("postalCode")}
                  />
                </CheckedField>
              </div>
              <div className="flex items-center gap-2 text-sm font-semibold">
                <ShieldCheck className="size-4 text-primary" />
                Business contact details
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <CheckedField name="contactPhone">
                  <FieldLabel htmlFor="contactPhone">Business phone</FieldLabel>
                  <Input
                    id="contactPhone"
                    name="contactPhone"
                    type="tel"
                    placeholder="+919876543210"
                    required
                    maxLength={24}
                  />
                </CheckedField>
                <CheckedField name="contactEmail">
                  <FieldLabel htmlFor="contactEmail">Business email</FieldLabel>
                  <Input
                    id="contactEmail"
                    name="contactEmail"
                    type="email"
                    required
                    placeholder={example("contactEmail")}
                    maxLength={254}
                  />
                </CheckedField>
              </div>
              <CheckedField
                name="logo"
                className="relative focus-within:ring-2 focus-within:ring-ring rounded-xl"
              >
                <FieldLabel htmlFor="logo">
                  Business logo / profile picture{" "}
                  <span className="text-destructive">*</span>
                </FieldLabel>
                <label
                  htmlFor="logo"
                  className="flex min-h-32 min-w-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/30 bg-primary/[0.03] p-4 text-center hover:bg-primary/[0.06]"
                >
                  {preview ? (
                    <Image
                      src={preview}
                      alt="Business logo preview"
                      width={80}
                      height={80}
                      unoptimized
                      className="size-20 rounded-xl object-cover"
                    />
                  ) : (
                    <ImagePlus className="size-7 text-primary" />
                  )}
                  <span className="text-sm font-medium wrap-anywhere">
                    {logo?.name ?? "Choose a logo image"}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    PNG, JPG or WebP · up to 5 MB
                  </span>
                </label>
                <CheckedInput
                  name="logo"
                  id="logo"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  required
                  className="sr-only"
                  onChange={(event) => {
                    const selected = event.target.files?.[0] ?? null
                    if (imageMessage(selected ?? undefined)) {
                      setLogo(null)
                      setPreview("")
                      event.target.value = ""
                      return
                    }
                    setLogo(selected)
                    setPreview(selected ? URL.createObjectURL(selected) : "")
                  }}
                />
              </CheckedField>
              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={busy}
              >
                {busy ? "Saving your profile…" : "Finish setup"}
                <ArrowRight data-icon="inline-end" />
              </Button>
            </CheckedForm>
          </CardContent>
        </Card>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Your profile details are handled according to the HBN{" "}
          <Link
            className="font-medium text-primary hover:underline"
            href="/privacy-policy"
          >
            Privacy Notice
          </Link>
          .
        </p>
      </div>
    </main>
  )
}
