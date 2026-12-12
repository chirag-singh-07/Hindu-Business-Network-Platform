"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { ArrowRight, Check, KeyRound, MailCheck, UserRoundPlus } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { AuthField } from "@/components/auth/auth-field"
import { AuthFooterLink, AuthHeading } from "@/components/auth/auth-frame"

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000/api/v1").replace(/\/$/, "")

function PreviewNotice() {
  return <Alert className="mb-6 border-primary/20 bg-accent/60"><MailCheck /><AlertTitle>Account action preview</AlertTitle><AlertDescription>This account action is a UI preview and is not connected yet. Member sign-in is available through HBN authentication.</AlertDescription></Alert>
}

export function LoginForm() {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState(false)

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage("")
    setError(false)
    const form = new FormData(event.currentTarget)
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-Client-Type": "browser" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message ?? "Unable to sign in. Check your credentials and try again.")
      setMessage(`Signed in as ${result.user.email} (${result.user.role}). A secure refresh cookie was set for this browser.`)
    } catch (cause) {
      setError(true)
      setMessage(cause instanceof Error ? cause.message : "Could not reach the HBN API. Check that the backend is running.")
    } finally {
      setBusy(false)
    }
  }

  return <>
    <AuthHeading eyebrow="MEMBER SIGN IN" title="Welcome back" description="Sign in with the email and password linked to your HBN member account." />
    <Alert className="mb-6 border-primary/20 bg-accent/60"><MailCheck /><AlertTitle>Member authentication</AlertTitle><AlertDescription>Sign-in connects to the HBN backend. Registration and account recovery are still previews while email delivery is being configured.</AlertDescription></Alert>
    {message ? <Alert variant={error ? "destructive" : "default"} className="mb-5"><AlertTitle>{error ? "Sign-in failed" : "Signed in"}</AlertTitle><AlertDescription>{message}</AlertDescription></Alert> : null}
    <Card className="border-border/80 shadow-sm"><CardContent className="pt-6">
      <form className="flex flex-col gap-5" onSubmit={handleLogin}>
        <AuthField id="email" label="Email address" type="email" placeholder="you@yourbusiness.com" autoComplete="email" />
        <Field><div className="flex items-center justify-between"><FieldLabel htmlFor="password">Password</FieldLabel><Link href="/forgot-password" className="text-sm font-medium text-primary hover:underline">Forgot password?</Link></div><Input id="password" name="password" type="password" autoComplete="current-password" required /></Field>
        <Button type="submit" className="w-full" size="lg" disabled={busy}>{busy ? "Signing in…" : "Sign in"}<ArrowRight data-icon="inline-end" /></Button>
      </form>
    </CardContent><CardFooter className="justify-center border-t bg-muted/40 py-4 text-sm text-muted-foreground">Protected member access</CardFooter></Card>
    <AuthFooterLink href="/register" label="Create an account">New to the network?</AuthFooterLink>
  </>
}

export function RegisterForm() {
  return <>
    <AuthHeading eyebrow="JOIN THE NETWORK" title="Create your account" description="Start with your email and a strong password. You’ll verify your email before continuing." />
    <PreviewNotice />
    <Card className="border-border/80 shadow-sm"><CardContent className="pt-6">
      <form className="flex flex-col gap-5">
        <AuthField id="email" label="Business email" type="email" placeholder="you@yourbusiness.com" autoComplete="email" maxLength={254} />
        <AuthField id="password" label="Create a password" type="password" placeholder="At least 12 characters" autoComplete="new-password" maxLength={128} description="Use 12 to 128 characters. Choose a password you do not use elsewhere." />
        <p className="text-sm leading-6 text-muted-foreground">By continuing, you confirm that you have read our <Link className="font-medium text-primary hover:underline" href="/terms-of-service">Terms of Use</Link> and <Link className="font-medium text-primary hover:underline" href="/privacy-policy">Privacy Notice</Link>. These are pre-launch drafts.</p>
        <Button type="button" className="w-full" size="lg">Create account<UserRoundPlus data-icon="inline-end" /></Button>
      </form>
    </CardContent></Card>
    <AuthFooterLink href="/login" label="Sign in">Already have an account?</AuthFooterLink>
    <div className="mt-7 flex items-center justify-center gap-2 text-xs text-muted-foreground"><Check />Email verification helps protect your account.</div>
  </>
}

export function VerifyEmailForm() {
  return <>
    <AuthHeading eyebrow="EMAIL VERIFICATION" title="Check your inbox" description="Enter the six-digit code sent to your email address to verify your account." />
    <PreviewNotice />
    <Card className="border-border/80 shadow-sm"><CardContent className="pt-6"><form className="flex flex-col gap-5">
      <AuthField id="email" label="Email address" type="email" placeholder="you@yourbusiness.com" autoComplete="email" />
      <AuthField id="code" label="Six-digit verification code" placeholder="000000" autoComplete="one-time-code" maxLength={6} description="Codes expire. Request a new one if yours is no longer valid." />
      <Button type="button" size="lg" className="w-full">Verify email<ArrowRight data-icon="inline-end" /></Button>
    </form></CardContent></Card>
    <AuthFooterLink href="/register" label="Back to registration">Need to use another email?</AuthFooterLink>
    <p className="mt-3 text-center text-xs text-muted-foreground">Resend verification code</p>
  </>
}

export function ForgotPasswordForm() {
  return <>
    <AuthHeading eyebrow="ACCOUNT RECOVERY" title="Reset your password" description="Enter the email address for your HBN account. If it exists, we’ll send a reset code." />
    <PreviewNotice />
    <Card className="border-border/80 shadow-sm"><CardContent className="pt-6"><form className="flex flex-col gap-5">
      <AuthField id="email" label="Email address" type="email" placeholder="you@yourbusiness.com" autoComplete="email" />
      <Button type="button" size="lg" className="w-full">Send reset code<ArrowRight data-icon="inline-end" /></Button>
    </form></CardContent></Card>
    <AuthFooterLink href="/reset-password" label="I have a reset code">Already received a code?</AuthFooterLink>
    <AuthFooterLink href="/login" label="Return to sign in">Remembered your password?</AuthFooterLink>
  </>
}

export function ResetPasswordForm() {
  return <>
    <AuthHeading eyebrow="ACCOUNT RECOVERY" title="Choose a new password" description="Use the reset code sent to your email and choose a new, secure password." />
    <PreviewNotice />
    <Card className="border-border/80 shadow-sm"><CardContent className="pt-6"><form className="flex flex-col gap-5">
      <AuthField id="email" label="Email address" type="email" placeholder="you@yourbusiness.com" autoComplete="email" />
      <AuthField id="code" label="Six-digit reset code" placeholder="000000" autoComplete="one-time-code" maxLength={6} />
      <AuthField id="newPassword" label="New password" type="password" placeholder="At least 12 characters" autoComplete="new-password" maxLength={128} description="Choose 12 to 128 characters." />
      <Button type="button" size="lg" className="w-full">Update password<KeyRound data-icon="inline-end" /></Button>
    </form></CardContent></Card>
    <AuthFooterLink href="/forgot-password" label="Request another code">Code expired?</AuthFooterLink>
  </>
}
