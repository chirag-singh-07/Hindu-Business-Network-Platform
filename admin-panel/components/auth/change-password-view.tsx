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
} from "lucide-react"
import { useAdminAuth } from "@/components/admin-auth-provider"
import { SessionLoadingCard } from "@/components/auth/session-loading-card"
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
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"

export function ChangePasswordView() {
  const router = useRouter()
  const { admin, busy, checkingSession, changePassword } = useAdminAuth()

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState("")

  const passwordMismatch =
    confirmPassword.length > 0 && newPassword !== confirmPassword

  if (checkingSession) {
    return <SessionLoadingCard />
  }

  if (!admin) {
    return (
      <Card className="border-border/70 shadow-xl shadow-foreground/5 [--card-spacing:--spacing(6)] sm:[--card-spacing:--spacing(7)]">
        <CardHeader className="gap-2">
          <CardTitle className="text-2xl font-semibold tracking-tight">
            Sign in required
          </CardTitle>
          <CardDescription>
            You must be signed in to change your admin account password.
          </CardDescription>
        </CardHeader>
        <Separator />
        <CardContent>
          <Alert>
            <AlertCircleIcon />
            <AlertTitle>No active session</AlertTitle>
            <AlertDescription>
              Sign in with your admin credentials or use password recovery if
              you forgot your password.
            </AlertDescription>
          </Alert>
        </CardContent>
        <CardFooter className="flex gap-2">
          <Button
            className="flex-1"
            render={<Link href="/login" />}
            nativeButton={false}
          >
            Sign in
          </Button>
          <Button
            variant="outline"
            className="flex-1"
            render={<Link href="/forgot-password" />}
            nativeButton={false}
          >
            Forgot password
          </Button>
        </CardFooter>
      </Card>
    )
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.")
      return
    }
    try {
      await changePassword(currentPassword, newPassword)
      router.push("/login")
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to update your password."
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
            render={<Link href="/" />}
            nativeButton={false}
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Back to console
          </Button>
        </div>
        <CardTitle className="text-[1.7rem] leading-tight font-semibold tracking-[-0.04em] sm:text-3xl">
          Change your password.
        </CardTitle>
        <CardDescription className="leading-relaxed">
          Updating your password for{" "}
          <span className="font-medium text-foreground">{admin.email}</span>{" "}
          will revoke active sessions so you can sign in fresh.
        </CardDescription>
      </CardHeader>

      <Separator />

      <CardContent className="flex flex-col gap-5 sm:gap-6">
        {error ? (
          <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertTitle>Update failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="current-password">
                Current password
              </FieldLabel>
              <InputGroup className="h-11 bg-background">
                <InputGroupAddon align="inline-start">
                  <InputGroupText>
                    <LockKeyholeIcon />
                  </InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="current-password"
                  name="currentPassword"
                  type={showCurrent ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  placeholder="Enter current password"
                  className="h-full"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-sm"
                    aria-label={
                      showCurrent
                        ? "Hide current password"
                        : "Show current password"
                    }
                    onClick={() => setShowCurrent((prev) => !prev)}
                  >
                    {showCurrent ? <EyeOffIcon /> : <EyeIcon />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            </Field>

            <Field>
              <FieldLabel htmlFor="change-new-password">
                New password
              </FieldLabel>
              <InputGroup className="h-11 bg-background">
                <InputGroupAddon align="inline-start">
                  <InputGroupText>
                    <LockKeyholeIcon />
                  </InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="change-new-password"
                  name="newPassword"
                  type={showNew ? "text" : "password"}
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
                      showNew ? "Hide new password" : "Show new password"
                    }
                    onClick={() => setShowNew((prev) => !prev)}
                  >
                    {showNew ? <EyeOffIcon /> : <EyeIcon />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              <FieldDescription>
                Must be between 12 and 128 characters.
              </FieldDescription>
            </Field>

            <Field data-invalid={passwordMismatch || undefined}>
              <FieldLabel htmlFor="change-confirm-password">
                Confirm new password
              </FieldLabel>
              <InputGroup className="h-11 bg-background">
                <InputGroupAddon align="inline-start">
                  <InputGroupText>
                    <LockKeyholeIcon />
                  </InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="change-confirm-password"
                  name="confirmPassword"
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                  aria-invalid={passwordMismatch || undefined}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Re-enter new password"
                  className="h-full"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-sm"
                    aria-label={
                      showConfirm
                        ? "Hide confirmation password"
                        : "Show confirmation password"
                    }
                    onClick={() => setShowConfirm((prev) => !prev)}
                  >
                    {showConfirm ? <EyeOffIcon /> : <EyeIcon />}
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
              !currentPassword ||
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
    </Card>
  )
}
