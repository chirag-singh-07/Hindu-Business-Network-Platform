import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EmailDeliveryService {
  constructor(@Inject(ConfigService) private readonly config: ConfigService) {}

  async sendCode(
    email: string,
    purpose: 'verify' | 'reset' | 'admin_mfa',
    code: string,
  ): Promise<void> {
    const apiKey = this.config.get<string>('RESEND_API_KEY');
    const from = this.config.get<string>('EMAIL_FROM');
    if (!apiKey || !from) {
      throw new ServiceUnavailableException('Email delivery is not configured');
    }

    const subject =
      purpose === 'verify'
        ? 'Verify your HBN account'
        : purpose === 'admin_mfa'
          ? 'Admin sign-in verification code'
          : 'Reset your HBN password';
    const message =
      purpose === 'verify'
        ? `Your Hindu Business Network verification code is ${code}. It expires shortly.`
        : purpose === 'admin_mfa'
          ? `Your Hindu Business Network admin sign-in code is ${code}. It expires shortly. If you did not try to sign in, secure your account.`
          : `Your Hindu Business Network password reset code is ${code}. It expires shortly.`;
    let response: Response;
    try {
      response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ from, to: [email], subject, text: message }),
        signal: AbortSignal.timeout(8_000),
      });
    } catch {
      throw new ServiceUnavailableException(
        'Email delivery is temporarily unavailable',
      );
    }
    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Email delivery is temporarily unavailable',
      );
    }
  }
}
