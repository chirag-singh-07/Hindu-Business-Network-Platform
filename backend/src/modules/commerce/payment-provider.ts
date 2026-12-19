import { Inject, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type CapturedPayment = { id: string; order_id: string; status: string; amount: number; currency: string; amount_refunded: number; captured: boolean };
export interface PaymentProvider {
  readonly name: string;
  ready(): boolean;
  publicKey(): string | null;
  createOrder(amount: number, receipt: string): Promise<{ id: string }>;
  payments(orderId: string): Promise<CapturedPayment[]>;
  refund(paymentId: string, amount: number, key: string): Promise<{ id: string; status: string; amount: number; payment_id: string; currency: string }>;
  refundStatus(refundId: string): Promise<{ id: string; status: string; amount: number; payment_id: string; currency: string }>;
}
export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');

@Injectable()
export class RazorpayProvider implements PaymentProvider {
  readonly name = 'razorpay';
  constructor(@Inject(ConfigService) private readonly config: ConfigService) {}
  ready() {
    return this.config.get('PAYMENT_PROVIDER') === 'razorpay' &&
      Boolean(this.config.get('RAZORPAY_KEY_ID') && this.config.get('RAZORPAY_KEY_SECRET'));
  }
  publicKey() { return this.ready() ? this.config.get<string>('RAZORPAY_KEY_ID')! : null; }
  private async request<T>(path: string, body?: object, headers: Record<string, string> = {}): Promise<T> {
    if (!this.ready()) throw new ServiceUnavailableException('Payments are not available yet');
    try {
      const response = await fetch('https://api.razorpay.com/v1/' + path, {
        method: body ? 'POST' : 'GET',
        headers: {
          Authorization: 'Basic ' + Buffer.from(this.config.get<string>('RAZORPAY_KEY_ID')! + ':' + this.config.get<string>('RAZORPAY_KEY_SECRET')!).toString('base64'),
          'Content-Type': 'application/json', ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(15000),
        redirect: 'error',
      });
      if (!response.ok) throw new Error('Provider unavailable');
      return await response.json() as T;
    } catch {
      throw new ServiceUnavailableException('Could not confirm payment status. Try again shortly.');
    }
  }
  createOrder(amount: number, receipt: string) {
    return this.request<{ id: string }>('orders', { amount, currency: 'INR', receipt, partial_payment: false });
  }
  refund(paymentId: string, amount: number, key: string) {
    return this.request<{ id: string; status: string; amount: number; payment_id: string; currency: string }>(
      'payments/' + encodeURIComponent(paymentId) + '/refund',
      { amount, speed: 'normal' }, { 'X-Refund-Idempotency': key });
  }
  refundStatus(refundId: string) {
    return this.request<{ id: string; status: string; amount: number; payment_id: string; currency: string }>(
      'refunds/' + encodeURIComponent(refundId));
  }
  async payments(orderId: string) {
    const response = await this.request<{ items: CapturedPayment[] }>('orders/' + encodeURIComponent(orderId) + '/payments');
    return response.items;
  }
}
