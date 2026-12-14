import { notFound } from "next/navigation"
import { PublicPost } from "@/components/member/post-detail"
export const metadata = {
  title: "Community post | HBN",
  robots: { index: false, follow: false },
}
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound()
  return <PublicPost id={id} key={id} />
}
