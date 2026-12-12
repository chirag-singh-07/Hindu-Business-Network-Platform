"use client"

import { AdminConsole } from "@/components/admin-console"
import { useAdminAuth } from "@/components/admin-auth-provider"
import { AuthShell } from "@/components/auth/auth-shell"
import { LoginView } from "@/components/auth/login-view"
import { SessionLoadingCard } from "@/components/auth/session-loading-card"

export function AdminPageRoute() {
  const { admin, checkingSession } = useAdminAuth()

  if (admin && !checkingSession) return <AdminConsole />

  return (
    <AuthShell>
      {checkingSession ? <SessionLoadingCard /> : <LoginView />}
    </AuthShell>
  )
}
