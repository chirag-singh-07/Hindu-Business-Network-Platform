"use client"

import { useAdminAuth } from "@/components/admin-auth-provider"
import { AdminConsole } from "@/components/admin-console"
import { AuthShell } from "@/components/auth/auth-shell"
import { LoginView } from "@/components/auth/login-view"
import { SessionLoadingCard } from "@/components/auth/session-loading-card"

export default function AdminHomePage() {
  const { admin, checkingSession } = useAdminAuth()

  if (checkingSession) return <SessionLoadingCard />
  if (admin) {
    return <AdminConsole />
  }

  return (
    <AuthShell>
      <LoginView />
    </AuthShell>
  )
}
