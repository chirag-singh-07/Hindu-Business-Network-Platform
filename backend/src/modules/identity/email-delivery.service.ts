import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EmailDeliveryService {
  constructor(@Inject(ConfigService) private readonly config: ConfigService) {}

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };
      return entities[character] ?? character;
    });
  }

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

    const copy = {
      verify: {
        subject: 'Verify your HBN account',
        heading: 'Welcome to HBN',
        intro: 'Use this one-time code to verify your email and continue creating your member account.',
        label: 'EMAIL VERIFICATION CODE',
        expiry: this.config.get<number>('AUTH_EMAIL_OTP_TTL_MINUTES') ?? 10,
        security: 'If you did not start creating an HBN account, you can ignore this message.',
      },
      reset: {
        subject: 'Reset your HBN password',
        heading: 'Reset your password',
        intro: 'Use this one-time code to choose a new password for your HBN account.',
        label: 'PASSWORD RESET CODE',
        expiry: this.config.get<number>('AUTH_EMAIL_OTP_TTL_MINUTES') ?? 10,
        security: 'If you did not request a password reset, ignore this email. Your password will remain unchanged.',
      },
      admin_mfa: {
        subject: 'Your HBN admin sign-in code',
        heading: 'Confirm your admin sign-in',
        intro: 'Enter this one-time code to continue your Hindu Business Network admin sign-in.',
        label: 'ADMIN SIGN-IN CODE',
        expiry: this.config.get<number>('ADMIN_MFA_OTP_TTL_MINUTES') ?? 5,
        security: 'If you did not try to sign in, do not share this code and contact your platform administrator.',
      },
    }[purpose];
    const safeCode = this.escapeHtml(code);
    const message = `${copy.heading}\n\n${copy.intro}\n\n${code}\n\nThis code expires in ${copy.expiry} minutes.\n\n${copy.security}\n\nHindu Business Network`;
    const html = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="color-scheme" content="light"><title>${copy.heading}</title></head>
  <body style="margin:0;padding:0;background-color:#f6f3ef;font-family:Arial,Helvetica,sans-serif;color:#332a24;-webkit-text-size-adjust:100%;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${copy.intro}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;background-color:#f6f3ef;padding:32px 12px;">
      <tr><td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;border-collapse:separate;border-spacing:0;background:#ffffff;border:1px solid #eee5dc;border-radius:20px;overflow:hidden;">
          <tr><td style="height:7px;background:#d9682b;font-size:0;line-height:0;">&nbsp;</td></tr>
          <tr><td style="padding:30px 32px 12px;">
            <table role="presentation" cellspacing="0" cellpadding="0" style="border-collapse:collapse;"><tr>
              <td style="width:42px;height:42px;border-radius:50%;background:#d9682b;color:#ffffff;text-align:center;vertical-align:middle;font-size:15px;font-weight:700;letter-spacing:1px;">HBN</td>
              <td style="padding-left:12px;color:#49372b;font-size:14px;font-weight:700;letter-spacing:.2px;">Hindu Business Network</td>
            </tr></table>
          </td></tr>
          <tr><td style="padding:20px 32px 0;"><p style="margin:0 0 10px;color:#c65b23;font-size:11px;font-weight:700;letter-spacing:1.8px;">${copy.label}</p><h1 style="margin:0;color:#332a24;font-size:28px;line-height:1.25;font-weight:700;">${copy.heading}</h1><p style="margin:16px 0 0;color:#6f6259;font-size:16px;line-height:1.65;">${copy.intro}</p></td></tr>
          <tr><td style="padding:24px 32px 8px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;border-spacing:0;background:#fff8f3;border:1px solid #f1ddcf;border-radius:14px;"><tr><td align="center" style="padding:20px 12px 8px;color:#806958;font-size:10px;font-weight:700;letter-spacing:1.8px;">YOUR ONE-TIME CODE</td></tr><tr><td align="center" style="padding:0 12px 18px;color:#c6531b;font-size:36px;line-height:1.3;font-weight:700;letter-spacing:9px;">${safeCode}</td></tr></table></td></tr>
          <tr><td style="padding:10px 32px 0;color:#6f6259;font-size:14px;line-height:1.65;">This code expires in <strong style="color:#49372b;">${copy.expiry} minutes</strong>. For your security, never share it with anyone.</td></tr>
          <tr><td style="padding:20px 32px 30px;"><p style="margin:0;border-top:1px solid #eee5dc;padding-top:18px;color:#806958;font-size:13px;line-height:1.65;">${copy.security}</p></td></tr>
          <tr><td style="padding:18px 32px;background:#fbf8f4;color:#8d8075;font-size:11px;line-height:1.6;">Hindu Business Network<br>Connecting people. Sharing knowledge. Growing together.</td></tr>
        </table>
        <p style="margin:18px 0 0;color:#9a8d82;font-size:11px;line-height:1.5;">This is an automated security message. Please do not reply.</p>
      </td></tr>
    </table>
  </body>
</html>`;
    let response: Response;
    try {
      response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ from, to: [email], subject: copy.subject, text: message, html }),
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
