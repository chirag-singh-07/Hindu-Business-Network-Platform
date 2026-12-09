"use client"

import { AuthShell } from "@/components/auth/auth-shell"
import { ChangePasswordView } from "@/components/auth/change-password-view"

export default function ChangePasswordPage() {
  return (
    <AuthShell>
      <ChangePasswordView />
    </AuthShell>
  )
}

