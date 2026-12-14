"use client"
import { SessionLoadingCard } from "@/components/auth/session-loading-card"
import { useAdminAuth } from "@/components/admin-auth-provider"

import { AuthShell } from "@/components/auth/auth-shell"
import { ChangePasswordView } from "@/components/auth/change-password-view"

export default function ChangePasswordPage() {
  const { checkingSession } = useAdminAuth()
  if (checkingSession) return <SessionLoadingCard />
  return (
    <AuthShell>
      <ChangePasswordView />
    </AuthShell>
  )
}
