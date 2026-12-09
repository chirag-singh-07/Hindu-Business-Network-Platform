"use client"

import { AuthShell } from "@/components/auth/auth-shell"
import { ResetPasswordView } from "@/components/auth/reset-password-view"

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <ResetPasswordView />
    </AuthShell>
  )
}
