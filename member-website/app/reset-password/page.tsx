import type { Metadata } from "next"
import { AuthFrame } from "@/components/auth/auth-frame"
import { ResetPasswordForm } from "@/components/auth/auth-forms"

export const metadata: Metadata = { title: "Choose a new password | HBN", robots: { index: false, follow: false } }
export default function ResetPasswordPage() { return <AuthFrame mode="recovery"><ResetPasswordForm /></AuthFrame> }
