import type { Metadata } from 'next';
import LegalPageShell from '@/components/LegalPageShell';

export const metadata: Metadata = {
  title: 'Membership refund policy',
  description: 'Learn when HBN members can request a refund of a paid membership payment.',
};

export default async function RefundPolicyPage() {
  const catalog = await fetch(`${process.env.HBN_API_BASE_URL || 'http://localhost:3000/api/v1'}/commerce/catalog`, { cache: 'no-store' })
    .then((response) => response.ok ? response.json() as Promise<{ refundDays: number }> : null)
    .catch(() => null);
  const days = catalog?.refundDays;
  return <LegalPageShell
    eyebrow="Membership payments"
    title="Refund policy"
    summary="Review the refund request window and how a paid membership refund is handled."
    sections={[
      { id: 'request-window', title: 'Request window', paragraphs: [days === undefined
        ? 'The current refund request window is temporarily unavailable. Please check the terms shown at checkout and on your payment receipt.'
        : `You may request a refund within ${days} days after your payment is confirmed. The window shown at checkout and saved on your payment receipt applies to that purchase, even if HBN changes the terms for future purchases.`] },
      { id: 'how-to-request', title: 'How to request', paragraphs: ['Sign in to your member account, open Membership, find the payment, and use Request refund. Include a short reason so the team can review the request. A request is not a completed refund.'] },
      { id: 'processing', title: 'Processing and access', paragraphs: ['HBN reviews eligible requests and sends approved refunds to the original payment method through the payment provider. The provider may take additional time to process the refund. Your membership access is updated after the provider confirms the refund.'] },
      { id: 'questions', title: 'Questions', paragraphs: ['Keep your receipt number when contacting HBN about a payment. Your payment history in Membership shows the latest status available to HBN.'] },
    ]}
  />;
}
