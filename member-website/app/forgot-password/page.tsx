import type { Metadata } from "next"
import { AuthFrame } from "@/components/auth/auth-frame"
import { ForgotPasswordForm } from "@/components/auth/auth-forms"

export const metadata: Metadata = { title: "Reset password | HBN", robots: { index: false, follow: false } }
export default function ForgotPasswordPage() { return <AuthFrame mode="recovery"><ForgotPasswordForm /></AuthFrame> }
