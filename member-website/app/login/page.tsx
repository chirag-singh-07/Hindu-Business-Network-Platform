import type { Metadata } from "next"
import { AuthFrame } from "@/components/auth/auth-frame"
import { LoginForm } from "@/components/auth/auth-forms"

export const metadata: Metadata = { title: "Member sign in | HBN", robots: { index: false, follow: false } }
export default function LoginPage() { return <AuthFrame mode="login"><LoginForm /></AuthFrame> }
