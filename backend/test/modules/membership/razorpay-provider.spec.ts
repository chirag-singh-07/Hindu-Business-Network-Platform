import { createHmac } from 'node:crypto';
import { RazorpayProvider } from '../../../src/modules/commerce/payment-provider';
import type { ConfigService } from '@nestjs/config';

describe('Razorpay signatures', () => {
  const secret = 'test-secret-not-for-production';
  const config = { get: (key: string) => ({ PAYMENT_PROVIDER: 'razorpay',
    RAZORPAY_KEY_ID: 'rzp_test_example', RAZORPAY_KEY_SECRET: secret,
    RAZORPAY_WEBHOOK_SECRET: 'webhook-test-secret' } as Record<string, string>)[key],
  getOrThrow: (key: string) => ({ RAZORPAY_KEY_SECRET: secret,
    RAZORPAY_WEBHOOK_SECRET: 'webhook-test-secret' } as Record<string, string>)[key] } as ConfigService;
  const provider = new RazorpayProvider(config);
  it('verifies server order signatures and rejects changes', () => {
    const signature = createHmac('sha256', secret).update('order_example|pay_example').digest('hex');
    expect(provider.verifyCheckout('order_example', 'pay_example', signature)).toBe(true);
    expect(provider.verifyCheckout('order_other', 'pay_example', signature)).toBe(false);
    expect(provider.verifyCheckout('order_example', 'pay_example', '0'.repeat(64))).toBe(false);
  });
  it('authenticates the exact raw webhook body', () => {
    const body = Buffer.from('{"event":"payment.captured"}');
    const signature = createHmac('sha256', 'webhook-test-secret').update(body).digest('hex');
    expect(provider.verifyWebhook(body, signature)).toBe(true);
    expect(provider.verifyWebhook(Buffer.from('{"event":"other"}'), signature)).toBe(false);
  });
});
