"use client"

import { usePathname } from "next/navigation"
import { SiteFooter } from "@/components/site/legal-document"
import { SiteHeader } from "@/components/site/site-header"

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isMemberWorkspace = pathname === "/member" || pathname.startsWith("/member/")

  return <>
    {!isMemberWorkspace && <SiteHeader />}
    {children}
    {!isMemberWorkspace && <SiteFooter />}
  </>
}
