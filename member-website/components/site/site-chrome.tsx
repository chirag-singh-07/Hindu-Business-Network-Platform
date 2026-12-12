"use client"

import { usePathname } from "next/navigation"
import { SiteFooter } from "@/components/site/legal-document"
import { SiteHeader } from "@/components/site/site-header"

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isMemberWorkspace = pathname === "/member" || pathname.startsWith("/member/")
  const isAuthPage = [
    "/login",
    "/register",
    "/verify-email",
    "/forgot-password",
    "/reset-password",
  ].includes(pathname)
  const showPublicChrome = !isMemberWorkspace && !isAuthPage

  return <>
    {showPublicChrome && <SiteHeader />}
    {children}
    {showPublicChrome && <SiteFooter />}
  </>
}
