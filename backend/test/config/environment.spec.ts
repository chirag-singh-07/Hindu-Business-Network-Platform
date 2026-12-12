import { validateEnvironment } from '../../src/config/environment';

describe('environment validation', () => {
  const requiredEnvironment = {
    MONGODB_URI: 'mongodb://localhost:27017/hbn_test',
    AUTH_ACCESS_TOKEN_SECRET: 'a'.repeat(32),
  };

  it('accepts a display name and email address for EMAIL_FROM', () => {
    const environment = validateEnvironment({
      ...requiredEnvironment,
      EMAIL_FROM: 'Hindu Business Network <noreply@hindubusinessnetwork.in>',
    });

    expect(environment.EMAIL_FROM).toBe(
      'Hindu Business Network <noreply@hindubusinessnetwork.in>',
    );
  });

  it('accepts a bare email address for EMAIL_FROM', () => {
    const environment = validateEnvironment({
      ...requiredEnvironment,
      EMAIL_FROM: 'noreply@hindubusinessnetwork.in',
    });

    expect(environment.EMAIL_FROM).toBe('noreply@hindubusinessnetwork.in');
  });

  it('rejects malformed sender addresses and header line breaks', () => {
    for (const EMAIL_FROM of [
      'Hindu Business Network <not-an-email>',
      'Hindu Business Network <noreply@hindubusinessnetwork.in>\r\nBcc: attacker@example.com',
    ]) {
      expect(() =>
        validateEnvironment({ ...requiredEnvironment, EMAIL_FROM }),
      ).toThrow(/EMAIL_FROM: Invalid email address or sender format/);
    }
  });
});
