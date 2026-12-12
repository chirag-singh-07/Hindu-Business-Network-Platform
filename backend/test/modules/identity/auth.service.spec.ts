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
  let emailDelivery: { sendCode: jest.Mock };
  let service: AuthService;

  beforeEach(() => {
    users = { exists: jest.fn(), findOne: jest.fn() };
    sessions = {
      exists: jest.fn(),
      create: jest.fn().mockResolvedValue(undefined),
    };
    emailDelivery = { sendCode: jest.fn().mockResolvedValue(undefined) };
    const config = {
      getOrThrow: jest.fn((key: string) => configValues[key]),
    } as unknown as ConfigService;
    service = new AuthService(
      users as never,
      sessions as never,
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

  it('requires an active staff role for admin sign-in', async () => {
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
      service.adminLogin({
        email: 'admin@example.com',
        password: 'correct horse battery staple',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(sessions.create).not.toHaveBeenCalled();
    expect(emailDelivery.sendCode).not.toHaveBeenCalled();
  });

  it('does not allow staff accounts through member sign-in', async () => {
    const internals = service as unknown as {
      hashPassword(password: string): Promise<string>;
    };
    const passwordHash = await internals.hashPassword(
      'correct horse battery staple',
    );
    users.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        id: '507f1f77bcf86cd799439011',
        email: 'admin@example.com',
        passwordHash,
        role: UserRole.Admin,
        status: UserStatus.Active,
      }),
    });

    await expect(
      service.login({
        email: 'admin@example.com',
        password: 'correct horse battery staple',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(sessions.create).not.toHaveBeenCalled();
  });

  it('creates an active session directly for an active admin sign-in without OTP', async () => {
    const internals = service as unknown as {
      hashPassword(password: string): Promise<string>;
    };
    const passwordHash = await internals.hashPassword(
      'correct horse battery staple',
    );
    users.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        id: '507f1f77bcf86cd799439011',
        email: 'admin@example.com',
        passwordHash,
        role: UserRole.Admin,
        status: UserStatus.Active,
      }),
    });

    const response = await service.adminLogin({
      email: 'admin@example.com',
      password: 'correct horse battery staple',
    });

    expect(response.accessToken).toBeTruthy();
    expect(response.refreshToken).toBeTruthy();
    expect(response.tokenType).toBe('Bearer');
    expect(response.user).toEqual({
      id: '507f1f77bcf86cd799439011',
      email: 'admin@example.com',
      role: UserRole.Admin,
    });
    expect(sessions.create).toHaveBeenCalledTimes(1);
    expect(emailDelivery.sendCode).not.toHaveBeenCalled();
  });
});
