"use client";

import { ArrowRight, Copy, Gift, MessageCircle, UsersRound } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast-provider";
import { State, Title, useData } from "./shared";

type ReferralSummary = {
  referralCode: string;
  verifiedRegistrations: number;
  rewards: { available: boolean; status: string; creditPerReferralMinor: number; paidReferrals: number; pendingCredits: number; availableCredits: number; availableMinor: number; redeemedCredits: number };
};

export function Referrals() {
  const result = useData<ReferralSummary>("/referrals/me");
  const { toast } = useToast();
  const referralPath = result.data
    ? `/register?ref=${encodeURIComponent(result.data.referralCode)}`
    : "";

  async function copyLink() {
    try {
      if (!referralPath) return;
      await navigator.clipboard.writeText(new URL(referralPath, window.location.origin).toString());
      toast({ title: "Referral link copied", description: "Share it with a business owner.", variant: "success" });
    } catch {
      toast({ title: "Could not copy the link", description: "Select and copy the referral link manually.", variant: "error" });
    }
  }

  return (
    <div className="grid gap-5">
      <Title title="Invite businesses" description="Grow HBN through direct member referrals." refresh={result.refresh} />
      <State {...result}>
        {result.data && (
          <>
            <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-accent/70 via-background to-background shadow-sm">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <CardTitle className="flex items-center gap-2"><Gift className="size-5 text-primary" />Your referral link</CardTitle>
                    <CardDescription className="mt-2 max-w-2xl leading-6">Invite a business owner to create a free HBN account. Referrals count after they verify their email.</CardDescription>
                  </div>
                  <Badge variant="secondary">Direct referrals</Badge>
                </div>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="grid gap-2 rounded-xl border bg-background/80 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">Your unique code</p>
                    <p className="mt-1 break-all font-mono text-lg font-semibold tracking-[0.12em]">{result.data.referralCode}</p>
                  </div>
                  <Button variant="outline" disabled={!referralPath} onClick={() => void copyLink()}><Copy data-icon="inline-start" />Copy referral link</Button>
                  <p className="break-all text-xs text-muted-foreground sm:col-span-2">{referralPath}</p>
                </div>
                <Button disabled={!referralPath} onClick={() => {
                  const shareUrl = new URL(referralPath, window.location.origin).toString();
                  const shareText = `Join Hindu Business Network with my referral link: ${shareUrl}`;
                  window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, "_blank", "noopener,noreferrer");
                }} className="w-fit">
                  <MessageCircle data-icon="inline-start" />Share on WhatsApp <ArrowRight data-icon="inline-end" />
                </Button>
              </CardContent>
            </Card>

            <div className="grid gap-4 sm:grid-cols-2">
              <Card>
                <CardHeader className="pb-2"><CardDescription>Verified direct registrations</CardDescription></CardHeader>
                <CardContent className="flex items-center gap-3"><UsersRound className="size-5 text-primary" /><p className="text-3xl font-semibold tracking-tight">{result.data.verifiedRegistrations}</p></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardDescription>Referral rewards</CardDescription></CardHeader>
                <CardContent className="grid gap-2">
                  <Badge variant="outline" className="w-fit">₹{result.data.rewards.availableMinor / 100} ready for renewal</Badge>
                  <p className="text-sm leading-6 text-muted-foreground">Earn ₹100 toward your next paid renewal for each direct referral whose payment is verified and refund window has closed. {result.data.rewards.pendingCredits} pending · {result.data.rewards.redeemedCredits} used. Credit is applied automatically to one renewal at checkout; it cannot be withdrawn as cash.</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="font-medium">Build your HBN presence</p><p className="mt-1 text-sm text-muted-foreground">A complete business profile helps people understand who you invite them to meet.</p></div>
                <Button nativeButton={false} render={<Link href="/member/profile" />} variant="outline">Review your profile <ArrowRight data-icon="inline-end" /></Button>
              </CardContent>
            </Card>
          </>
        )}
      </State>
    </div>
  );
}
