import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { AuthService } from '../../../src/modules/identity/auth.service';
import {
  UserRole,
  UserStatus,
} from '../../../src/modules/identity/schemas/user.schema';

describe('AuthService', () => {
  const configValues: Record<string, string | number> = {
    AUTH_ACCESS_TOKEN_SECRET:
      'unit-test-secret-that-is-at-least-thirty-two-bytes-long',
    AUTH_ACCESS_TOKEN_TTL_SECONDS: 900,
    AUTH_REFRESH_TOKEN_TTL_DAYS: 30,
    AUTH_EMAIL_OTP_TTL_MINUTES: 10,
    ADMIN_MFA_OTP_TTL_MINUTES: 5,
    NODE_ENV: 'test',
  };
  let users: {
    exists: jest.Mock;
    findOne: jest.Mock;
  };
  let sessions: {
    exists: jest.Mock;
    create: jest.Mock;
  };
  let adminChallenges: {
    create: jest.Mock;
    findOne: jest.Mock;
    findOneAndUpdate: jest.Mock;
    updateOne: jest.Mock;
  };
  let emailDelivery: { sendCode: jest.Mock };
  let service: AuthService;

  beforeEach(() => {
    users = { exists: jest.fn(), findOne: jest.fn() };
    sessions = {
      exists: jest.fn(),
      create: jest.fn().mockResolvedValue(undefined),
    };
    adminChallenges = {
      create: jest.fn().mockResolvedValue(undefined),
      findOne: jest.fn(),
      findOneAndUpdate: jest.fn(),
      updateOne: jest.fn(),
    };
    emailDelivery = { sendCode: jest.fn().mockResolvedValue(undefined) };
    const config = {
      getOrThrow: jest.fn((key: string) => configValues[key]),
    } as unknown as ConfigService;
    service = new AuthService(
      users as never,
      sessions as never,
      adminChallenges as never,
      config,
      emailDelivery as never,
    );
  });

  it('stores a salted password hash and verifies only the matching password', async () => {
    const internals = service as unknown as {
      hashPassword(password: string): Promise<string>;
      verifyPassword(password: string, encoded: string): Promise<boolean>;
    };
    const first = await internals.hashPassword('correct horse battery staple');
    const second = await internals.hashPassword('correct horse battery staple');

    expect(first).not.toBe(second);
    expect(first).not.toContain('correct horse battery staple');
    await expect(
      internals.verifyPassword('correct horse battery staple', first),
    ).resolves.toBe(true);
    await expect(
      internals.verifyPassword('wrong password', first),
    ).resolves.toBe(false);
  });

  it('issues a signed access token and stores only a refresh-token hash', async () => {
    const internals = service as unknown as {
      createSession(user: {
        _id: string;
        id: string;
        role: UserRole;
      }): Promise<{
        accessToken: string;
        refreshToken: string;
        sessionId: string;
      }>;
    };
    const pair = await internals.createSession({
      _id: '507f1f77bcf86cd799439011',
      id: '507f1f77bcf86cd799439011',
      role: UserRole.Member,
    });
    const storedSession = sessions.create.mock.calls[0][0] as {
      refreshTokenHash: string;
      _id: { toString(): string };
    };
    expect(storedSession.refreshTokenHash).not.toBe(pair.refreshToken);
    expect(storedSession._id.toString()).toBe(pair.sessionId);

    sessions.exists.mockResolvedValue(true);
    users.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({ role: UserRole.Member }),
    });
    await expect(
      service.verifyAccessToken(pair.accessToken),
    ).resolves.toMatchObject({
      sub: '507f1f77bcf86cd799439011',
      sid: pair.sessionId,
      role: UserRole.Member,
    });
    await expect(
      service.verifyAccessToken(`${pair.accessToken.slice(0, -1)}x`),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('requires an active staff role before starting admin MFA', async () => {
    const internals = service as unknown as {
      hashPassword(password: string): Promise<string>;
    };
    const passwordHash = await internals.hashPassword(
      'correct horse battery staple',
    );
    users.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        email: 'admin@example.com',
        passwordHash,
        role: UserRole.Member,
        status: UserStatus.Active,
      }),
    });

    await expect(
      service.beginAdminLogin({
        email: 'admin@example.com',
        password: 'correct horse battery staple',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(adminChallenges.create).not.toHaveBeenCalled();
    expect(emailDelivery.sendCode).not.toHaveBeenCalled();
  });

  it('sends a one-time email code for an active admin sign-in', async () => {
    const internals = service as unknown as {
      hashPassword(password: string): Promise<string>;
    };
    const passwordHash = await internals.hashPassword(
      'correct horse battery staple',
    );
    users.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        email: 'admin@example.com',
        passwordHash,
        role: UserRole.Admin,
        status: UserStatus.Active,
      }),
    });

    const response = await service.beginAdminLogin({
      email: 'admin@example.com',
      password: 'correct horse battery staple',
    });
    const stored = adminChallenges.create.mock.calls[0][0] as {
      challengeTokenHash: string;
      codeHash: string;
      expiresAt: Date;
      attempts: number;
    };

    expect(response.challengeToken).toHaveLength(43);
    expect(response.expiresIn).toBe(300);
    expect(stored.challengeTokenHash).not.toBe(response.challengeToken);
    expect(stored.codeHash).not.toBe(emailDelivery.sendCode.mock.calls[0][2]);
    expect(stored.expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(stored.attempts).toBe(0);
    expect(emailDelivery.sendCode).toHaveBeenCalledWith(
      'admin@example.com',
      'admin_mfa',
      expect.stringMatching(/^\d{6}$/),
    );
  });
});
