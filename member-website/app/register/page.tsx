import type { Metadata } from "next"
import { AuthFrame } from "@/components/auth/auth-frame"
import { RegisterForm } from "@/components/auth/auth-forms"

export const metadata: Metadata = { title: "Join HBN | Create a member account", robots: { index: false, follow: false } }
export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const raw = Array.isArray(params.ref) ? params.ref[0] : params.ref;
  const referralCode = raw && /^[A-Fa-f0-9]{20}$/.test(raw) ? raw.toUpperCase() : undefined;
  return <AuthFrame mode="register"><RegisterForm referralCode={referralCode} /></AuthFrame>;
}
