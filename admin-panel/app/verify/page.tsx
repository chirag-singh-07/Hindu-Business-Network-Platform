"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAdminAuth } from "@/components/admin-auth-provider"
import { SessionLoadingCard } from "@/components/auth/session-loading-card"

export default function VerifyPage() {
  const router = useRouter()
  const { admin, checkingSession } = useAdminAuth()

  useEffect(() => {
    if (!checkingSession) {
      router.replace(admin ? "/" : "/login")
    }
  }, [admin, checkingSession, router])

  return <SessionLoadingCard />
}
