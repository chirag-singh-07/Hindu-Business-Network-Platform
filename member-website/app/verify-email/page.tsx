import type { Metadata } from "next"
import { AuthFrame } from "@/components/auth/auth-frame"
import { VerifyEmailForm } from "@/components/auth/auth-forms"

export const metadata: Metadata = { title: "Verify email | HBN", robots: { index: false, follow: false } }
export default function VerifyEmailPage() { return <AuthFrame mode="register"><VerifyEmailForm /></AuthFrame> }
