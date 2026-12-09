"use client"

import { AuthShell } from "@/components/auth/auth-shell"
import { ForgotPasswordView } from "@/components/auth/forgot-password-view"

export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <ForgotPasswordView />
    </AuthShell>
  )
}

