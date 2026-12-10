import Link from "next/link"
import { ArrowRight, Check, KeyRound, MailCheck, UserRoundPlus } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { AuthField } from "@/components/auth/auth-field"
import { AuthFooterLink, AuthHeading } from "@/components/auth/auth-frame"

function PreviewNotice() {
  return <Alert className="mb-6 border-primary/20 bg-accent/60"><MailCheck /><AlertTitle>Member sign-in preview</AlertTitle><AlertDescription>The pages are ready to connect to HBN member authentication. Account actions are not connected in this UI preview yet.</AlertDescription></Alert>
}

export function LoginForm() {
  return <>
    <AuthHeading eyebrow="MEMBER SIGN IN" title="Welcome back" description="Sign in with the email and password linked to your HBN member account." />
    <PreviewNotice />
    <Card className="border-border/80 shadow-sm"><CardContent className="pt-6">
      <form className="flex flex-col gap-5">
        <AuthField id="email" label="Email address" type="email" placeholder="you@yourbusiness.com" autoComplete="email" />
        <Field><div className="flex items-center justify-between"><FieldLabel htmlFor="password">Password</FieldLabel><Link href="/forgot-password" className="text-sm font-medium text-primary hover:underline">Forgot password?</Link></div><Input id="password" name="password" type="password" autoComplete="current-password" required /></Field>
        <Button type="button" className="w-full" size="lg">Sign in<ArrowRight data-icon="inline-end" /></Button>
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
