import type { Metadata } from "next"
import { AuthFrame } from "@/components/auth/auth-frame"
import { RegisterForm } from "@/components/auth/auth-forms"

export const metadata: Metadata = { title: "Join HBN | Create a member account", robots: { index: false, follow: false } }
export default function RegisterPage() { return <AuthFrame mode="register"><RegisterForm /></AuthFrame> }
