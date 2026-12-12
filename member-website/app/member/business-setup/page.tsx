import type { Metadata } from "next"
import { BusinessSetupForm } from "@/components/member/business-setup-form"

export const metadata: Metadata = { title: "Business profile setup | HBN", robots: { index: false, follow: false } }

export default function BusinessSetupPage() {
  return <BusinessSetupForm />
}
