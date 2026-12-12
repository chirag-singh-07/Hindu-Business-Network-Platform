"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AlertCircleIcon, ArrowLeftIcon, MailIcon } from "lucide-react"
import { useAdminAuth } from "@/components/admin-auth-provider"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"

export function ForgotPasswordView() {
  const router = useRouter()
  const { busy, pendingEmail, setFlashNotice, requestPasswordReset } =
    useAdminAuth()

  const [email, setEmail] = useState(pendingEmail)
  const [error, setError] = useState("")

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    try {
      const message = await requestPasswordReset(email.trim())
      setFlashNotice(message)
      router.push("/reset-password")
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to request a reset code."
      )
    }
  }

  return (
    <Card className="border-border/70 shadow-xl shadow-foreground/5 [--card-spacing:--spacing(6)] sm:[--card-spacing:--spacing(7)]">
      <CardHeader className="gap-2">
        <div>
          <Button
            variant="ghost"
            size="sm"
            render={<Link href="/login" />}
            nativeButton={false}
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Back to sign in
          </Button>
        </div>
        <CardTitle className="text-[1.7rem] leading-tight font-semibold tracking-[-0.04em] sm:text-3xl">
          Recover your account.
        </CardTitle>
        <CardDescription className="leading-relaxed">
          We&apos;ll send a six-digit password reset code to your admin email.
        </CardDescription>
      </CardHeader>

      <Separator />

      <CardContent className="flex flex-col gap-5 sm:gap-6">
        {error ? (
          <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertTitle>Request failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="reset-request-email">Admin email</FieldLabel>
              <InputGroup className="h-11 bg-background">
                <InputGroupAddon align="inline-start">
                  <InputGroupText>
                    <MailIcon />
                  </InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="reset-request-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  autoFocus
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@company.com"
                  className="h-full"
                />
              </InputGroup>
            </Field>
          </FieldGroup>

          <Button
            type="submit"
            size="lg"
            className="h-12 w-full"
            disabled={busy || !email.trim()}
          >
            {busy ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <MailIcon data-icon="inline-start" />
            )}
            {busy ? "Sending code..." : "Send reset code"}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-between text-xs text-muted-foreground">
        <span>Already have a code?</span>
        <Link
          href="/reset-password"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Enter reset code
        </Link>
      </CardFooter>
    </Card>
  )
}
