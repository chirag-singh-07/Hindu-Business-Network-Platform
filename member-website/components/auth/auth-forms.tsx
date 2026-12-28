"use client"

import { useEffect, useMemo, useState, useSyncExternalStore, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  ArrowRight,
  Check,
  KeyRound,
  MailCheck,
  ShieldCheck,
  UserRoundPlus,
} from "lucide-react"
import { OTPInput, REGEXP_ONLY_DIGITS } from "input-otp"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import {
  CheckedForm,
  CheckedField,
  CheckedInput,
  formData,
  useFeedback,
} from "@/components/checked-form"
import { fieldMessage } from "@/lib/field-rules"
import { FieldLabel } from "@/components/ui/field"
import { useToast } from "@/components/ui/toast-provider"
import {
  AuthField,
  AuthPasswordField,
  PasswordInput,
} from "@/components/auth/auth-field"
import { AuthFooterLink, AuthHeading } from "@/components/auth/auth-frame"
import { setMemberAccessToken } from "@/lib/member-session"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000/api/v1"
).replace(/\/$/, "")

function eventReturn() {
  const event = new URLSearchParams(window.location.search).get("event")
  return event && /^[a-f0-9]{24}$/i.test(event) ? event : null
}

function useEventReturn() {
  return useSyncExternalStore(() => () => {}, eventReturn, () => null)
}

function EmailNotice() {
  return (
    <Alert className="mb-6 border-primary/20 bg-accent/60">
      <MailCheck />
      <AlertTitle>Secure email verification</AlertTitle>
      <AlertDescription>
        HBN sends one-time codes to confirm your email or protect account
        recovery. Check your inbox after continuing.
      </AlertDescription>
    </Alert>
  )
}

function useAuthAction(
  path: string,
  fallback: string,
  validate?: (values: Record<string, string>) => string | null,
  omitFields: string[] = []
) {
  const { toast } = useToast()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage("")
    setError(false)
    const values = Object.fromEntries(
      Array.from(formData(event.currentTarget).entries(), ([key, value]) => [
        key,
        String(value),
      ])
    )
    const validationMessage = validate?.(values)
    if (validationMessage) {
      toast({
        title: "Check your details",
        description: validationMessage,
        variant: "error",
      })
      return
    }
    for (const field of omitFields) delete values[field]
    setBusy(true)
    try {
      const response = await fetch(`${API_BASE_URL}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.message ?? fallback)
      setMessage(result.message ?? fallback)
      toast({
        title: "Request received",
        description: result.message ?? fallback,
        variant: "success",
      })
    } catch (cause) {
      setError(true)
      setMessage(
        cause instanceof Error && cause.message
          ? cause.message
          : "Could not reach the HBN API. Check that the backend is running."
      )
      toast({
        title: "Could not complete that",
        description:
          cause instanceof Error
            ? cause.message
            : "Check that the backend is running.",
        variant: "error",
      })
    } finally {
      setBusy(false)
    }
  }
  return { busy, message, error, submit }
}

function ActionFeedback({
  message,
  error,
  nextHref,
  nextLabel,
}: {
  message: string
  error: boolean
  nextHref?: string
  nextLabel?: string
}) {
  if (!message) return null
  return (
    <>
      <Alert variant={error ? "destructive" : "default"} className="mb-5">
        <AlertTitle>
          {error ? "We could not complete that" : "You're all set"}
        </AlertTitle>
        <AlertDescription>{message}</AlertDescription>
      </Alert>
      {!error && nextHref && nextLabel ? (
        <Link
          href={nextHref}
          className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
        >
          {nextLabel}
          <ArrowRight className="size-4" />
        </Link>
      ) : null}
    </>
  )
}

export function LoginForm() {
  const router = useRouter()
  const event = useEventReturn()
  const { toast } = useToast()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState(false)

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage("")
    setError(false)
    const form = formData(event.currentTarget)
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-Client-Type": "browser",
        },
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
        }),
      })
      const result = await response.json()
      if (!response.ok)
        throw new Error(
          result.message ??
            "Unable to sign in. Check your credentials and try again."
        )
      if (typeof result.accessToken === "string")
        setMemberAccessToken(result.accessToken, result.expiresIn)
      const post = new URLSearchParams(window.location.search).get("post")
      router.replace(
        post && /^[a-f0-9]{24}$/i.test(post)
          ? "/member/posts/" + post
          : eventReturn() ? "/member/city-groups?event=" + eventReturn() : "/member"
      )
      toast({
        title: "Welcome back",
        description: "You are signed in to your HBN member account.",
        variant: "success",
      })
    } catch (cause) {
      setError(true)
      setMessage(
        cause instanceof Error
          ? cause.message
          : "Could not reach the HBN API. Check that the backend is running."
      )
      toast({
        title: "Sign-in failed",
        description:
          cause instanceof Error
            ? cause.message
            : "Check that the backend is running.",
        variant: "error",
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <AuthHeading
        eyebrow="MEMBER SIGN IN"
        title="Welcome back"
        description="Sign in with the email and password linked to your HBN member account."
      />
      <ActionFeedback message={message} error={error} />
      <Card className="border-border/80 shadow-sm">
        <CardContent className="pt-6">
          <CheckedForm className="flex flex-col gap-5" onSubmit={handleLogin}>
            <AuthField
              id="email"
              label="Email address"
              type="email"
              placeholder="name@example.com"
              autoComplete="email"
              maxLength={254}
            />
            <CheckedField name="password">
              <div className="flex items-center justify-between">
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Link
                  href="/forgot-password"
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <PasswordInput
                id="password"
                name="password"
                placeholder="Enter your password"
                autoComplete="current-password"
                maxLength={128}
                required
              />
            </CheckedField>
            <Button type="submit" className="w-full" size="lg" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
              <ArrowRight data-icon="inline-end" />
            </Button>
          </CheckedForm>
        </CardContent>
        <CardFooter className="justify-center border-t bg-muted/40 py-4 text-sm text-muted-foreground">
          Protected member access
        </CardFooter>
      </Card>
      <AuthFooterLink href="/verify-email" label="Verify email">
        Waiting for a verification code?
      </AuthFooterLink>
      <AuthFooterLink href={event ? "/register?event=" + event : "/register"} label="Create an account">
        New to the network?
      </AuthFooterLink>
    </>
  )
}

export function RegisterForm({
  referralCode,
}: {
  referralCode?: string;
}) {
  const router = useRouter()
  const event = useEventReturn()
  const { toast } = useToast()
  const [step, setStep] = useState(1)
  const [details, setDetails] = useState<Record<string, string>>({})
  const [password, setPassword] = useState("")
  const [busy, setBusy] = useState(false)
  const requirements = useMemo(
    () => [
      { label: "At least 12 characters", valid: password.length >= 12 },
      { label: "A lowercase letter", valid: /[a-z]/.test(password) },
      { label: "An uppercase letter", valid: /[A-Z]/.test(password) },
      { label: "A number", valid: /\d/.test(password) },
      { label: "A symbol", valid: /[^A-Za-z0-9]/.test(password) },
    ],
    [password]
  )
  const strength = requirements.filter((item) => item.valid).length

  function continueToPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = Object.fromEntries(
      Array.from(formData(event.currentTarget).entries(), ([key, value]) => [
        key,
        String(value),
      ])
    )
    setDetails(values)
    setStep(2)
  }

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = formData(event.currentTarget)
    if (strength < requirements.length) {
      toast({
        title: "Strengthen your password",
        description: "Meet each password requirement before continuing.",
        variant: "error",
      })
      return
    }
    if (data.get("termsAccepted") !== "on") {
      toast({
        title: "Terms acceptance required",
        description:
          "Agree to the Terms of Use and Privacy Notice to create your account.",
        variant: "error",
      })
      return
    }
    setBusy(true)
    const email = details.email ?? ""
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...details,
          ...(details.referralCode?.trim()
            ? { referralCode: details.referralCode.trim() }
            : {}),
          password,
          termsAccepted: true,
        }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok)
        throw new Error(result.message ?? "Your account could not be created.")
      window.sessionStorage.setItem("hbn.pending-verification-email", email)
      toast({
        title: "Verification code sent",
        description: "Check your email for the six-digit code.",
        variant: "success",
      })
      router.push(eventReturn() ? "/verify-email?event=" + eventReturn() : "/verify-email")
    } catch (cause) {
      toast({
        title: "Registration failed",
        description:
          cause instanceof Error
            ? cause.message
            : "Check that the backend is running.",
        variant: "error",
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <AuthHeading
        eyebrow={`JOIN THE NETWORK · STEP ${step} OF 2`}
        title={step === 1 ? "Your personal details" : "Secure your account"}
        description={
          step === 1
            ? "Tell us how to reach you and where you’re based."
            : "Choose a strong password and accept the member terms."
        }
      />
      <EmailNotice />
      <Card className="border-border/80 shadow-sm">
        <CardContent className="pt-6">
          {step === 1 ? (
            <CheckedForm
              key="signup-details"
              className="flex flex-col gap-5"
              onSubmit={continueToPassword}
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <AuthField
                  id="firstName"
                  label="First name"
                  placeholder="e.g. Chirag"
                  autoComplete="given-name"
                  maxLength={60}
                  defaultValue={details.firstName}
                />
                <AuthField
                  id="lastName"
                  label="Last name"
                  placeholder="e.g. Singh"
                  autoComplete="family-name"
                  maxLength={60}
                  defaultValue={details.lastName}
                />
              </div>
              <AuthField
                id="email"
                label="Email address"
                type="email"
                placeholder="name@example.com"
                autoComplete="email"
                maxLength={254}
                defaultValue={details.email}
              />
              <AuthField
                id="phone"
                label="Phone number"
                type="tel"
                placeholder="+919876543210"
                autoComplete="tel"
                maxLength={24}
                description="Use international format with country code, e.g. +919876543210."
                defaultValue={details.phone}
              />
              <AuthField
                id="addressLine1"
                label="Address"
                placeholder="Street address and building"
                autoComplete="street-address"
                maxLength={160}
                defaultValue={details.addressLine1}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <AuthField
                  id="city"
                  label="City / location"
                  placeholder="e.g. Mumbai"
                  autoComplete="address-level2"
                  maxLength={80}
                  defaultValue={details.city}
                />
                <AuthField
                  id="state"
                  label="State / region"
                  placeholder="e.g. Maharashtra"
                  autoComplete="address-level1"
                  maxLength={80}
                  defaultValue={details.state}
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <AuthField
                  id="countryCode"
                  label="Country code (ISO-2)"
                  placeholder="IN"
                  maxLength={2}
                  pattern="[A-Za-z]{2}"
                  defaultValue={details.countryCode}
                />
                <AuthField
                  id="postalCode"
                  label="Postal code"
                  placeholder="e.g. 400001"
                  autoComplete="postal-code"
                  maxLength={20}
                  defaultValue={details.postalCode}
                />
              <AuthField
                id="referralCode"
                label="Member referral code (optional)"
                placeholder="20-character invitation code"
                maxLength={20}
                minLength={20}
                pattern="[A-Fa-f0-9]{20}"
                required={false}
                defaultValue={details.referralCode || referralCode}
                description="If a member invited you, their code helps HBN track the direct referral."
              />
              </div>
              <Button type="submit" className="w-full" size="lg">
                Continue
                <ArrowRight data-icon="inline-end" />
              </Button>
            </CheckedForm>
          ) : (
            <CheckedForm
              key="signup-password"
              className="flex flex-col gap-5"
              onSubmit={createAccount}
            >
              <p className="text-sm text-muted-foreground">
                Creating an account for{" "}
                <span className="font-semibold text-foreground">
                  {details.email}
                </span>
              </p>
              <CheckedField name="password">
                <FieldLabel htmlFor="password">Create a password</FieldLabel>
                <PasswordInput
                  id="password"
                  name="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 12 characters"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                />
              </CheckedField>
              <div
                aria-live="polite"
                className="rounded-xl border bg-muted/30 p-4"
              >
                <div
                  className="mb-3 flex gap-1.5"
                  aria-label={`Password strength ${strength} of ${requirements.length}`}
                >
                  {requirements.map((item) => (
                    <span
                      key={item.label}
                      className={`h-1.5 flex-1 rounded-full ${item.valid ? "bg-primary" : "bg-muted"}`}
                    />
                  ))}
                </div>
                <p className="mb-2 text-sm font-semibold">
                  Password strength:{" "}
                  {strength <= 2
                    ? "Needs work"
                    : strength <= 4
                      ? "Good"
                      : "Strong"}
                </p>
                <ul className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
                  {requirements.map((item) => (
                    <li
                      key={item.label}
                      className={item.valid ? "text-primary" : ""}
                    >
                      {item.valid ? "✓" : "○"} {item.label}
                    </li>
                  ))}
                </ul>
              </div>
              <CheckedField name="termsAccepted">
                <label className="flex items-start gap-3 text-sm leading-6 text-muted-foreground">
                  <CheckedInput
                    type="checkbox"
                    name="termsAccepted"
                    required
                    className="mt-1 size-4 accent-primary"
                  />
                  <span>
                    I agree to the{" "}
                    <Link
                      className="font-medium text-primary hover:underline"
                      href="/terms-of-service"
                    >
                      Terms of Use
                    </Link>{" "}
                    and{" "}
                    <Link
                      className="font-medium text-primary hover:underline"
                      href="/privacy-policy"
                    >
                      Privacy Notice
                    </Link>
                    . These are pre-launch drafts.
                  </span>
                </label>
              </CheckedField>
              <div className="grid gap-3 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => setStep(1)}
                >
                  <ArrowLeft data-icon="inline-start" />
                  Back
                </Button>
                <Button type="submit" size="lg" disabled={busy}>
                  {busy ? "Sending code…" : "Create account"}
                  <UserRoundPlus data-icon="inline-end" />
                </Button>
              </div>
            </CheckedForm>
          )}
        </CardContent>
      </Card>
      <AuthFooterLink href={event ? "/login?event=" + event : "/login"} label="Sign in">
        Already have an account?
      </AuthFooterLink>
      <div className="mt-7 flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Check />
        Email verification helps protect your account.
      </div>
    </>
  )
}

function CodeInput(props: React.ComponentProps<typeof OTPInput>) {
  return <OTPInput {...props} {...useFeedback()} />
}
export function VerifyEmailForm() {
  const router = useRouter()
  const { toast } = useToast()
  const [email, setEmail] = useState("")
  const [verificationCode, setVerificationCode] = useState("")
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const pendingEmail =
      window.sessionStorage.getItem("hbn.pending-verification-email") ?? ""
    if (pendingEmail) requestAnimationFrame(() => setEmail(pendingEmail))
  }, [])
  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!email) {
      toast({
        title: "Signup email not found",
        description: "Enter the email address you registered with.",
        variant: "error",
      })
      return
    }
    if (!/^\d{6}$/.test(verificationCode)) {
      toast({
        title: "Enter the full code",
        description: "Your email verification code must contain six digits.",
        variant: "error",
      })
      return
    }
    setBusy(true)
    try {
      const response = await fetch(`${API_BASE_URL}/auth/verify-email`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-Client-Type": "browser",
        },
        body: JSON.stringify({ email: email.trim(), code: verificationCode }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok)
        throw new Error(result.message ?? "The code could not be verified.")
      if (typeof result.accessToken === "string")
        setMemberAccessToken(result.accessToken, result.expiresIn)
      window.sessionStorage.removeItem("hbn.pending-verification-email")
      toast({
        title: "Email verified",
        description: "Now add your business profile to finish joining HBN.",
        variant: "success",
      })
      router.push(eventReturn() ? "/member/city-groups?event=" + eventReturn() : "/member/business-setup")
    } catch (cause) {
      toast({
        title: "Verification failed",
        description:
          cause instanceof Error
            ? cause.message
            : "Check the code and try again.",
        variant: "error",
      })
    } finally {
      setBusy(false)
    }
  }
  async function resend() {
    if (busy || fieldMessage("email", email, { required: true, max: 254 }))
      return
    setBusy(true)
    try {
      const response = await fetch(`${API_BASE_URL}/auth/verify-email/resend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok)
        throw new Error(result.message ?? "Could not resend your code.")
      toast({
        title: "Code requested",
        description: result.message,
        variant: "success",
      })
    } catch (cause) {
      toast({
        title: "Could not resend code",
        description:
          cause instanceof Error ? cause.message : "Try again shortly.",
        variant: "error",
      })
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <AuthHeading
        eyebrow="EMAIL VERIFICATION · STEP 3 OF 3"
        title="Check your inbox"
        description="One quick step to secure your HBN member account."
      />
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-primary/15 bg-accent/60 p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          <MailCheck className="size-5" />
        </span>
        <div>
          <p className="text-sm font-semibold">
            Verify your registration email
          </p>
          <p className="mt-1 text-sm leading-5 text-muted-foreground">
            Use the email you registered with. Request a new code if your
            previous code has expired.
          </p>
        </div>
      </div>
      <Card className="border-border/80 shadow-sm">
        <CardContent className="pt-6">
          <CheckedForm className="flex flex-col gap-5" onSubmit={verify}>
            <CheckedField name="email">
              <FieldLabel htmlFor="verification-email">
                Registration email
              </FieldLabel>
              <Input
                name="email"
                type="email"
                id="verification-email"
                required
                autoComplete="email"
                maxLength={254}
                placeholder="name@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setVerificationCode("")
                }}
              />
            </CheckedField>
            <CheckedField name="code">
              <FieldLabel htmlFor="verification-code">
                Six-digit code
              </FieldLabel>
              <CodeInput
                required
                placeholder="000000"
                id="verification-code"
                name="code"
                value={verificationCode}
                onChange={setVerificationCode}
                maxLength={6}
                pattern={REGEXP_ONLY_DIGITS}
                inputMode="numeric"
                autoComplete="one-time-code"
                aria-label="Six-digit email verification code"
                containerClassName="relative flex w-full justify-center gap-2 sm:gap-3"
                render={({ slots }) => (
                  <div className="flex w-full justify-center gap-2 sm:gap-3">
                    {slots.map((slot, index) => (
                      <span
                        key={index}
                        className={`grid min-w-0 flex-1 aspect-square max-w-12 place-items-center rounded-xl border bg-background text-xl font-semibold text-foreground shadow-xs transition-colors sm:size-12 ${slot.isActive ? "border-primary ring-2 ring-primary/20" : slot.char ? "border-primary/40" : "border-border"}`}
                      >
                        {slot.char || (
                          <span className="text-muted-foreground/40">-</span>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              />
              <p className="text-xs text-muted-foreground">
                Use the newest code we sent. Codes contain digits only.
              </p>
            </CheckedField>
            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy ? "Verifying…" : "Verify and continue"}
              <ArrowRight data-icon="inline-end" />
            </Button>
            <div className="flex flex-col items-center gap-3 border-t pt-4 text-center">
              <p className="text-sm text-muted-foreground">
                Didn’t receive the code?
              </p>
              <Button
                type="button"
                size="default"
                variant="outline"
                className="min-h-10"
                onClick={resend}
                disabled={
                  busy ||
                  !!fieldMessage("email", email, { required: true, max: 254 })
                }
              >
                Resend code
              </Button>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="size-3.5 text-primary" />
                Your code is private and expires for your security.
              </p>
            </div>
          </CheckedForm>
        </CardContent>
      </Card>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        Wrong email address?{" "}
        <Link
          href="/register"
          className="font-semibold text-primary hover:underline"
        >
          Back to registration
        </Link>
      </p>
    </>
  )
}

export function ForgotPasswordForm() {
  const action = useAuthAction(
    "/auth/password/forgot",
    "If an active account exists for that address, a reset code will be sent."
  )
  return (
    <>
      <AuthHeading
        eyebrow="ACCOUNT RECOVERY"
        title="Reset your password"
        description="Enter the email address for your HBN account. If it exists, we’ll send a reset code."
      />
      <EmailNotice />
      <ActionFeedback
        message={action.message}
        error={action.error}
        nextHref="/reset-password"
        nextLabel="Continue with your reset code"
      />
      <Card className="border-border/80 shadow-sm">
        <CardContent className="pt-6">
          <CheckedForm className="flex flex-col gap-5" onSubmit={action.submit}>
            <AuthField
              id="email"
              label="Email address"
              type="email"
              placeholder="name@example.com"
              autoComplete="email"
              maxLength={254}
            />
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={action.busy}
            >
              {action.busy ? "Sending code…" : "Send reset code"}
              <ArrowRight data-icon="inline-end" />
            </Button>
          </CheckedForm>
        </CardContent>
      </Card>
      <AuthFooterLink href="/reset-password" label="I have a reset code">
        Already received a code?
      </AuthFooterLink>
      <AuthFooterLink href="/login" label="Return to sign in">
        Remembered your password?
      </AuthFooterLink>
    </>
  )
}

export function ResetPasswordForm() {
  const action = useAuthAction(
    "/auth/password/reset",
    "Your password was updated. You can now sign in.",
    (values) =>
      values.newPassword === values.confirmNewPassword
        ? null
        : "The new password and confirmation do not match.",
    ["confirmNewPassword"]
  )
  return (
    <>
      <AuthHeading
        eyebrow="ACCOUNT RECOVERY"
        title="Choose a new password"
        description="Use the reset code sent to your email and choose a new, secure password."
      />
      <EmailNotice />
      <ActionFeedback
        message={action.message}
        error={action.error}
        nextHref="/login"
        nextLabel="Return to sign in"
      />
      <Card className="border-border/80 shadow-sm">
        <CardContent className="pt-6">
          <CheckedForm className="flex flex-col gap-5" onSubmit={action.submit}>
            <AuthField
              id="email"
              label="Email address"
              type="email"
              placeholder="name@example.com"
              autoComplete="email"
              maxLength={254}
            />
            <AuthField
              id="code"
              label="Six-digit reset code"
              placeholder="000000"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="[0-9]{6}"
            />
            <AuthPasswordField
              id="newPassword"
              label="New password"
              placeholder="Enter a new password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              description="Use 12 to 128 characters."
            />
            <AuthPasswordField
              id="confirmNewPassword"
              label="Confirm new password"
              placeholder="Enter the same password again"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
            />
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={action.busy}
            >
              {action.busy ? "Updating password…" : "Update password"}
              <KeyRound data-icon="inline-end" />
            </Button>
          </CheckedForm>
        </CardContent>
      </Card>
      <AuthFooterLink href="/forgot-password" label="Request another code">
        Code expired?
      </AuthFooterLink>
    </>
  )
}
