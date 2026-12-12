"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  LockKeyholeIcon,
  MailCheckIcon,
  MailIcon,
} from "lucide-react"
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
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"

export function ResetPasswordView() {
  const router = useRouter()
  const { busy, pendingEmail, flashNotice, setFlashNotice, resetPassword } =
    useAdminAuth()

  const [email, setEmail] = useState(pendingEmail)
  const [code, setCode] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState("")

  const passwordMismatch =
    confirmPassword.length > 0 && newPassword !== confirmPassword

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.")
      return
    }
    try {
      await resetPassword(email.trim(), code, newPassword)
      router.push("/login")
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to reset the password."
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
            render={<Link href="/forgot-password" />}
            nativeButton={false}
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Back to code request
          </Button>
        </div>
        <CardTitle className="text-[1.7rem] leading-tight font-semibold tracking-[-0.04em] sm:text-3xl">
          Set a new password.
        </CardTitle>
        <CardDescription className="leading-relaxed">
          Enter your email, the six-digit reset code, and a strong new password.
        </CardDescription>
      </CardHeader>

      <Separator />

      <CardContent className="flex flex-col gap-5 sm:gap-6">
        {flashNotice ? (
          <Alert>
            <MailCheckIcon />
            <AlertTitle>Reset code requested</AlertTitle>
            <AlertDescription>{flashNotice}</AlertDescription>
          </Alert>
        ) : null}

        {error ? (
          <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertTitle>Reset failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="reset-email">Admin email</FieldLabel>
              <InputGroup className="h-11 bg-background">
                <InputGroupAddon align="inline-start">
                  <InputGroupText>
                    <MailIcon />
                  </InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="reset-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="admin@hindubusinessnetwork.org"
                  className="h-full"
                />
              </InputGroup>
            </Field>

            <Field>
              <FieldLabel htmlFor="reset-otp">Reset code</FieldLabel>
              <div className="flex justify-center py-1">
                <InputOTP
                  id="reset-otp"
                  maxLength={6}
                  value={code}
                  onChange={(value) => setCode(value.replace(/\D/g, ""))}
                >
                  <InputOTPGroup>
                    <InputOTPSlot
                      index={0}
                      className="size-9 text-sm sm:size-11 sm:text-base"
                    />
                    <InputOTPSlot
                      index={1}
                      className="size-9 text-sm sm:size-11 sm:text-base"
                    />
                    <InputOTPSlot
                      index={2}
                      className="size-9 text-sm sm:size-11 sm:text-base"
                    />
                  </InputOTPGroup>
                  <InputOTPSeparator />
                  <InputOTPGroup>
                    <InputOTPSlot
                      index={3}
                      className="size-9 text-sm sm:size-11 sm:text-base"
                    />
                    <InputOTPSlot
                      index={4}
                      className="size-9 text-sm sm:size-11 sm:text-base"
                    />
                    <InputOTPSlot
                      index={5}
                      className="size-9 text-sm sm:size-11 sm:text-base"
                    />
                  </InputOTPGroup>
                </InputOTP>
              </div>
            </Field>

            <Field>
              <FieldLabel htmlFor="reset-new-password">New password</FieldLabel>
              <InputGroup className="h-11 bg-background">
                <InputGroupAddon align="inline-start">
                  <InputGroupText>
                    <LockKeyholeIcon />
                  </InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="reset-new-password"
                  name="newPassword"
                  type={showNewPassword ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="At least 12 characters"
                  className="h-full"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-sm"
                    aria-label={
                      showNewPassword ? "Hide password" : "Show password"
                    }
                    onClick={() => setShowNewPassword((prev) => !prev)}
                  >
                    {showNewPassword ? <EyeOffIcon /> : <EyeIcon />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              <FieldDescription>
                Must be between 12 and 128 characters.
              </FieldDescription>
            </Field>

            <Field data-invalid={passwordMismatch || undefined}>
              <FieldLabel htmlFor="reset-confirm-password">
                Confirm new password
              </FieldLabel>
              <InputGroup className="h-11 bg-background">
                <InputGroupAddon align="inline-start">
                  <InputGroupText>
                    <LockKeyholeIcon />
                  </InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="reset-confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                  aria-invalid={passwordMismatch || undefined}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Re-enter your new password"
                  className="h-full"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-sm"
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                  >
                    {showConfirmPassword ? <EyeOffIcon /> : <EyeIcon />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              {passwordMismatch ? (
                <FieldDescription className="text-destructive">
                  Passwords do not match.
                </FieldDescription>
              ) : null}
            </Field>
          </FieldGroup>

          <Button
            type="submit"
            size="lg"
            className="h-12 w-full"
            disabled={
              busy ||
              !email.trim() ||
              code.length !== 6 ||
              newPassword.length < 12 ||
              passwordMismatch
            }
          >
            {busy ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <KeyRoundIcon data-icon="inline-start" />
            )}
            {busy ? "Updating password..." : "Update password"}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-between text-xs text-muted-foreground">
        <span>Remembered your password?</span>
        <Link
          href="/login"
          onClick={() => setFlashNotice("")}
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Return to sign in
        </Link>
      </CardFooter>
    </Card>
  )
}
