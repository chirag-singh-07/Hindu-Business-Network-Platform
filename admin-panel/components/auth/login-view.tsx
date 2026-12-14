"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
  EyeIcon,
  EyeOffIcon,
  LockKeyholeIcon,
  MailIcon,
  ShieldCheckIcon,
} from "lucide-react"
import { useAdminAuth } from "@/components/admin-auth-provider"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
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

export function LoginView() {
  const router = useRouter()
  const { busy, pendingEmail, flashNotice, setFlashNotice, login } =
    useAdminAuth()

  const [email, setEmail] = useState(pendingEmail)
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setFlashNotice("")
    try {
      await login(email.trim(), password)
      router.replace("/")
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to reach the admin API."
      )
    }
  }

  return (
    <Card className="border-border/70 shadow-xl shadow-foreground/5 [--card-spacing:--spacing(6)] sm:[--card-spacing:--spacing(7)]">
      <CardHeader className="gap-2">
        <div className="flex items-center gap-2.5">
          <Badge variant="secondary" className="gap-1.5">
            <ShieldCheckIcon />
            Admin Portal
          </Badge>
        </div>
        <CardTitle className="pt-1 text-[1.7rem] leading-tight font-semibold tracking-[-0.04em] sm:text-3xl">
          Welcome back.
        </CardTitle>
        <CardDescription className="max-w-sm leading-relaxed">
          Sign in with your approved staff account to continue to the HBN
          operations console.
        </CardDescription>
      </CardHeader>

      <Separator />

      <CardContent className="flex flex-col gap-5 sm:gap-6">
        {flashNotice ? (
          <Alert>
            <CheckCircle2Icon />
            <AlertTitle>Notice</AlertTitle>
            <AlertDescription>{flashNotice}</AlertDescription>
          </Alert>
        ) : null}

        {error ? (
          <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertTitle>Sign-in failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="admin-email">Admin email</FieldLabel>
              <InputGroup className="h-11 bg-background">
                <InputGroupAddon align="inline-start">
                  <InputGroupText>
                    <MailIcon />
                  </InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="admin-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@company.com"
                  className="h-full"
                />
              </InputGroup>
              <FieldDescription>
                Requires an active admin or super admin account.
              </FieldDescription>
            </Field>

            <Field>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="admin-password">Password</FieldLabel>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <InputGroup className="h-11 bg-background">
                <InputGroupAddon align="inline-start">
                  <InputGroupText>
                    <LockKeyholeIcon />
                  </InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="h-full"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-sm"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            </Field>
          </FieldGroup>

          <Button
            type="submit"
            size="lg"
            className="h-12 w-full"
            disabled={busy || !email.trim() || !password}
          >
            {busy ? (
              <>
                <Spinner data-icon="inline-start" />
                Signing in...
              </>
            ) : (
              <>
                Sign in
                <ArrowRightIcon data-icon="inline-end" />
              </>
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-between gap-3 text-xs text-muted-foreground">
        <span>Staff credentials required</span>
        <Link
          href="/reset-password"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Have a reset code?
        </Link>
      </CardFooter>
    </Card>
  )
}
