"use client"
import { SessionLoadingCard } from "@/components/auth/session-loading-card"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAdminAuth } from "@/components/admin-auth-provider"
import { AuthShell } from "@/components/auth/auth-shell"
import { LoginView } from "@/components/auth/login-view"

export default function LoginPage() {
  const router = useRouter()
  const { admin, checkingSession } = useAdminAuth()

  useEffect(() => {
    if (!checkingSession && admin) {
      router.replace("/")
    }
  }, [admin, checkingSession, router])

  if (checkingSession || admin) return <SessionLoadingCard />

  return (
    <AuthShell>
      <LoginView />
    </AuthShell>
  )
}
