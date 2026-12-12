import { ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { EmailDeliveryService } from '../../../src/modules/identity/email-delivery.service';

describe('EmailDeliveryService', () => {
  const originalFetch = global.fetch;
  let fetchMock: jest.Mock;
  let config: ConfigService;
  let service: EmailDeliveryService;

  beforeEach(() => {
    fetchMock = jest.fn().mockResolvedValue({ ok: true } as Response);
    global.fetch = fetchMock as unknown as typeof fetch;
    config = {
      get: jest.fn((key: string) =>
        key === 'RESEND_API_KEY'
          ? 'test-key'
          : key === 'EMAIL_FROM'
            ? 'HBN <security@example.com>'
            : key === 'ADMIN_MFA_OTP_TTL_MINUTES'
              ? 5
              : 10,
      ),
    } as unknown as ConfigService;
    service = new EmailDeliveryService(config);
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it.each([
    ['verify', 'Verify your HBN account', 'Welcome to HBN'],
    ['reset', 'Reset your HBN password', 'Reset your password'],
    ['admin_mfa', 'Your HBN admin sign-in code', 'Confirm your admin sign-in'],
  ] as const)(
    'sends branded HTML and a text fallback for %s codes',
    async (purpose, subject, heading) => {
      await service.sendCode('member@example.com', purpose, '123456');

      expect(fetchMock).toHaveBeenCalledTimes(1);
      const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
      const payload = JSON.parse(String(request.body)) as {
        subject: string;
        text: string;
        html: string;
      };
      expect(payload.subject).toBe(subject);
      expect(payload.text).toContain('123456');
      expect(payload.text).toContain(heading);
      expect(payload.html).toContain('#d9682b');
      expect(payload.html).toContain('Hindu Business Network');
      expect(payload.html).toContain(heading);
      expect(payload.html).toContain('123456');
      expect(payload.html).toContain('one-time code');
    },
  );

  it('does not contact Resend when credentials are missing', async () => {
    (config.get as jest.Mock).mockImplementation((key: string) =>
      key === 'EMAIL_FROM' ? undefined : 'test-key',
    );
    await expect(
      service.sendCode('member@example.com', 'verify', '123456'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
