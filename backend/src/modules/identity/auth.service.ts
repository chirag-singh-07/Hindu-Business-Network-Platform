import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  scrypt as scryptCallback,
  timingSafeEqual,
} from 'node:crypto';
import { Types } from 'mongoose';
import type { Model } from 'mongoose';
import { EmailDeliveryService } from './email-delivery.service';
import { AuthSession } from './schemas/auth-session.schema';
import { User, UserRole, UserStatus } from './schemas/user.schema';
import { AdminAuthChallenge } from './schemas/admin-auth-challenge.schema';
import type { UserDocument } from './schemas/user.schema';
import type {
  ChangePasswordDto,
  AdminVerifyDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from './dto/auth.dto';

const scrypt = (
  password: string,
  salt: Buffer,
  length: number,
  options: { N: number; r: number; p: number; maxmem: number },
) =>
  new Promise<Buffer>((resolve, reject) => {
    scryptCallback(password, salt, length, options, (error, result) => {
      if (error) reject(error);
      else resolve(result as Buffer);
    });
  });
const ACCESS_ISSUER = 'hbn-backend';

type TokenPair = {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
};
type AccessClaims = {
  sub: string;
  sid: string;
  role: UserRole;
  iss: string;
  iat: number;
  exp: number;
};

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(AuthSession.name)
    private readonly sessions: Model<AuthSession>,
    @InjectModel(AdminAuthChallenge.name)
    private readonly adminChallenges: Model<AdminAuthChallenge>,
    @Inject(ConfigService) private readonly config: ConfigService,
    @Inject(EmailDeliveryService)
    private readonly emailDelivery: EmailDeliveryService,
  ) {}

  async register(input: RegisterDto): Promise<{ message: string }> {
    const email = this.normalizeEmail(input.email);
    let user = await this.users
      .findOne({ email })
      .select('+emailVerificationCodeHash +emailVerificationExpiresAt');
    if (user && user.status !== UserStatus.PendingVerification) {
      return {
        message:
          'If this address can be registered, a verification code will be sent.',
      };
    }

    const code = this.createCode();
    const expiresAt = this.codeExpiry();
    if (!user) {
      const passwordHash = await this.hashPassword(input.password);
      try {
        user = await this.users.create({
          email,
          passwordHash,
          role: UserRole.Member,
          status: UserStatus.PendingVerification,
          emailVerificationCodeHash: this.hashCode(code),
          emailVerificationExpiresAt: expiresAt,
          emailVerificationAttempts: 0,
        });
      } catch (error) {
        if (this.isDuplicateKey(error)) {
          return {
            message:
              'If this address can be registered, a verification code will be sent.',
          };
        }
        throw error;
      }
    } else {
      user.emailVerificationCodeHash = this.hashCode(code);
      user.emailVerificationExpiresAt = expiresAt;
      user.emailVerificationAttempts = 0;
      await user.save();
    }

    await this.emailDelivery.sendCode(email, 'verify', code);
    return {
      message:
        'If this address can be registered, a verification code will be sent.',
    };
  }

  async verifyEmail(input: VerifyEmailDto): Promise<{ message: string }> {
    const user = await this.users
      .findOne({
        email: this.normalizeEmail(input.email),
        status: UserStatus.PendingVerification,
      })
      .select(
        '+emailVerificationCodeHash +emailVerificationExpiresAt +emailVerificationAttempts',
      );
    if (
      !user ||
      !this.isValidCode(
        input.code,
        user.emailVerificationCodeHash,
        user.emailVerificationExpiresAt,
      )
    ) {
      if (user)
        await this.users.updateOne(
          { _id: user._id, emailVerificationAttempts: { $lt: 5 } },
          { $inc: { emailVerificationAttempts: 1 } },
        );
      throw new BadRequestException('Verification code is invalid or expired');
    }
    if (user.emailVerificationAttempts >= 5)
      throw new BadRequestException('Verification code is invalid or expired');
    user.status = UserStatus.Active;
    user.emailVerificationCodeHash = undefined;
    user.emailVerificationExpiresAt = undefined;
    user.emailVerificationAttempts = 0;
    await user.save();
    return { message: 'Email verified. You can now sign in.' };
  }

  async resendVerification(emailInput: string): Promise<{ message: string }> {
    const email = this.normalizeEmail(emailInput);
    const user = await this.users.findOne({
      email,
      status: UserStatus.PendingVerification,
    });
    if (user) {
      const code = this.createCode();
      user.emailVerificationCodeHash = this.hashCode(code);
      user.emailVerificationExpiresAt = this.codeExpiry();
      user.emailVerificationAttempts = 0;
      await user.save();
      await this.emailDelivery.sendCode(email, 'verify', code);
    }
    return {
      message:
        'If a pending account exists for that address, a verification code will be sent.',
    };
  }

  async login(
    input: LoginDto,
  ): Promise<
    TokenPair & { user: { id: string; email: string; role: UserRole } }
  > {
    const user = await this.users
      .findOne({ email: this.normalizeEmail(input.email) })
      .select('+passwordHash');
    if (
      !user ||
      !(await this.verifyPassword(input.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (user.status !== UserStatus.Active) {
      throw new ForbiddenException(
        user.status === UserStatus.PendingVerification
          ? 'Verify your email before signing in'
          : 'This account is unavailable',
      );
    }
    const pair = await this.createSession(user);
    return {
      ...pair,
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  async beginAdminLogin(input: LoginDto): Promise<{
    challengeToken: string;
    expiresIn: number;
    message: string;
  }> {
    const user = await this.users
      .findOne({ email: this.normalizeEmail(input.email) })
      .select('+passwordHash');
    if (
      !user ||
      !(await this.verifyPassword(input.password, user.passwordHash)) ||
      user.status !== UserStatus.Active ||
      !this.isStaffRole(user.role)
    ) {
      throw new UnauthorizedException('Invalid admin email or password');
    }

    const challengeToken = randomBytes(32).toString('base64url');
    const code = this.createCode();
    const expiresIn =
      this.config.getOrThrow<number>('ADMIN_MFA_OTP_TTL_MINUTES') * 60;
    await this.adminChallenges.create({
      userId: user._id,
      challengeTokenHash: this.hashToken(challengeToken),
      codeHash: this.hashCode(code),
      expiresAt: new Date(Date.now() + expiresIn * 1000),
      attempts: 0,
      consumedAt: null,
    });
    await this.emailDelivery.sendCode(user.email, 'admin_mfa', code);
    return {
      challengeToken,
      expiresIn,
      message: 'A sign-in code was sent to your admin email address.',
    };
  }

  async verifyAdminLogin(
    input: AdminVerifyDto,
  ): Promise<
    TokenPair & { user: { id: string; email: string; role: UserRole } }
  > {
    const challenge = await this.adminChallenges
      .findOne({ challengeTokenHash: this.hashToken(input.challengeToken) })
      .select('+challengeTokenHash +codeHash +expiresAt +attempts +consumedAt');
    const invalid = () =>
      new BadRequestException('Admin sign-in code is invalid or expired');
    if (
      !challenge ||
      challenge.consumedAt ||
      challenge.expiresAt <= new Date() ||
      challenge.attempts >= 5
    ) {
      throw invalid();
    }
    if (
      !this.isValidCode(input.code, challenge.codeHash, challenge.expiresAt)
    ) {
      await this.adminChallenges.updateOne(
        {
          _id: challenge._id,
          attempts: { $lt: 5 },
          consumedAt: null,
          expiresAt: { $gt: new Date() },
        },
        { $inc: { attempts: 1 } },
      );
      throw invalid();
    }

    const consumed = await this.adminChallenges.findOneAndUpdate(
      {
        _id: challenge._id,
        attempts: { $lt: 5 },
        consumedAt: null,
        expiresAt: { $gt: new Date() },
      },
      { $set: { consumedAt: new Date() } },
      { new: true },
    );
    if (!consumed) throw invalid();

    const user = await this.users.findOne({
      _id: challenge.userId,
      status: UserStatus.Active,
      role: { $in: [UserRole.Admin, UserRole.SuperAdmin] },
    });
    if (!user) throw new UnauthorizedException('Admin account is unavailable');
    return {
      ...(await this.createSession(user)),
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    const separator = refreshToken.indexOf('.');
    if (separator < 1) throw new UnauthorizedException('Invalid refresh token');
    const sessionId = refreshToken.slice(0, separator);
    if (!Types.ObjectId.isValid(sessionId))
      throw new UnauthorizedException('Invalid refresh token');
    const session = await this.sessions
      .findById(sessionId)
      .select('+refreshTokenHash');
    if (
      !session ||
      !this.safeHashMatches(refreshToken, session.refreshTokenHash) ||
      session.expiresAt <= new Date()
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    if (session.revokedAt) {
      await this.sessions.updateMany(
        { userId: session.userId, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
      throw new UnauthorizedException('Session expired; sign in again');
    }

    const user = await this.users.findById(session.userId);
    if (!user || user.status !== UserStatus.Active) {
      await this.revokeSession(session.id);
      throw new UnauthorizedException('Invalid refresh token');
    }

    const revokedAt = new Date();
    const rotated = await this.sessions.findOneAndUpdate(
      {
        _id: session._id,
        refreshTokenHash: session.refreshTokenHash,
        revokedAt: null,
      },
      { $set: { revokedAt } },
      { new: false },
    );
    if (!rotated) throw new UnauthorizedException('Invalid refresh token');
    const pair = await this.createSession(user);
    await this.sessions.updateOne(
      { _id: session._id },
      { $set: { replacedBySessionId: new Types.ObjectId(pair.sessionId) } },
    );
    return pair;
  }

  async logout(refreshToken?: string): Promise<{ message: string }> {
    if (refreshToken) {
      const sessionId = refreshToken.split('.', 1)[0];
      if (sessionId && Types.ObjectId.isValid(sessionId)) {
        const session = await this.sessions
          .findById(sessionId)
          .select('+refreshTokenHash');
        if (
          session &&
          this.safeHashMatches(refreshToken, session.refreshTokenHash)
        )
          await this.revokeSession(session.id);
      }
    }
    return { message: 'Signed out' };
  }

  async requestPasswordReset(emailInput: string): Promise<{ message: string }> {
    const email = this.normalizeEmail(emailInput);
    const user = await this.users.findOne({ email, status: UserStatus.Active });
    if (user) {
      const code = this.createCode();
      user.passwordResetCodeHash = this.hashCode(code);
      user.passwordResetExpiresAt = this.codeExpiry();
      user.passwordResetAttempts = 0;
      await user.save();
      await this.emailDelivery.sendCode(email, 'reset', code);
    }
    return {
      message:
        'If an active account exists for that address, a reset code will be sent.',
    };
  }

  async resetPassword(input: ResetPasswordDto): Promise<{ message: string }> {
    const user = await this.users
      .findOne({
        email: this.normalizeEmail(input.email),
        status: UserStatus.Active,
      })
      .select(
        '+passwordResetCodeHash +passwordResetExpiresAt +passwordResetAttempts',
      );
    if (
      !user ||
      !this.isValidCode(
        input.code,
        user.passwordResetCodeHash,
        user.passwordResetExpiresAt,
      )
    ) {
      if (user)
        await this.users.updateOne(
          { _id: user._id, passwordResetAttempts: { $lt: 5 } },
          { $inc: { passwordResetAttempts: 1 } },
        );
      throw new BadRequestException('Reset code is invalid or expired');
    }
    if (user.passwordResetAttempts >= 5)
      throw new BadRequestException('Reset code is invalid or expired');
    user.passwordHash = await this.hashPassword(input.newPassword);
    user.passwordResetCodeHash = undefined;
    user.passwordResetExpiresAt = undefined;
    user.passwordResetAttempts = 0;
    await user.save();
    await this.sessions.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    return { message: 'Password updated. Sign in again.' };
  }

  async changePassword(
    userId: string,
    input: ChangePasswordDto,
  ): Promise<{ message: string }> {
    const user = await this.users
      .findOne({ _id: userId, status: UserStatus.Active })
      .select('+passwordHash');
    if (
      !user ||
      !(await this.verifyPassword(input.currentPassword, user.passwordHash))
    ) {
      throw new UnauthorizedException('Current password is incorrect');
    }
    user.passwordHash = await this.hashPassword(input.newPassword);
    await user.save();
    await this.sessions.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    return { message: 'Password updated. Sign in again.' };
  }

  async getCurrentUser(
    userId: string,
  ): Promise<{ id: string; email: string; role: UserRole }> {
    const user = await this.users.findOne({
      _id: userId,
      status: UserStatus.Active,
    });
    if (!user) throw new UnauthorizedException('Account is unavailable');
    return { id: user.id, email: user.email, role: user.role };
  }

  refreshCookieMaxAgeSeconds(): number {
    return (
      this.config.getOrThrow<number>('AUTH_REFRESH_TOKEN_TTL_DAYS') *
      24 *
      60 *
      60
    );
  }

  isProduction(): boolean {
    return this.config.getOrThrow<string>('NODE_ENV') === 'production';
  }

  async verifyAccessToken(token: string): Promise<AccessClaims> {
    const parts = token.split('.');
    const [header, payload, signature] = parts;
    if (parts.length !== 3 || !header || !payload || !signature)
      throw new UnauthorizedException('Invalid access token');
    const expected = this.sign(`${header}.${payload}`);
    if (!this.safeTextEqual(signature, expected))
      throw new UnauthorizedException('Invalid access token');
    let claims: AccessClaims;
    try {
      claims = JSON.parse(
        Buffer.from(payload, 'base64url').toString('utf8'),
      ) as AccessClaims;
    } catch {
      throw new UnauthorizedException('Invalid access token');
    }
    if (
      claims.iss !== ACCESS_ISSUER ||
      claims.exp <= Math.floor(Date.now() / 1000) ||
      !Types.ObjectId.isValid(claims.sub) ||
      !Types.ObjectId.isValid(claims.sid)
    ) {
      throw new UnauthorizedException('Invalid access token');
    }
    const [session, user] = await Promise.all([
      this.sessions.exists({
        _id: claims.sid,
        userId: claims.sub,
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      }),
      this.users
        .findOne({ _id: claims.sub, status: UserStatus.Active })
        .select('role'),
    ]);
    if (!session || !user || user.role !== claims.role)
      throw new UnauthorizedException('Session is unavailable');
    return claims;
  }

  private async createSession(
    user: UserDocument,
  ): Promise<TokenPair & { sessionId: string }> {
    const sessionId = new Types.ObjectId();
    const refreshToken = `${sessionId.toString()}.${randomBytes(32).toString('base64url')}`;
    const expiresAt = new Date(
      Date.now() +
        this.config.getOrThrow<number>('AUTH_REFRESH_TOKEN_TTL_DAYS') *
          24 *
          60 *
          60 *
          1000,
    );
    await this.sessions.create({
      _id: sessionId,
      userId: user._id,
      refreshTokenHash: this.hashToken(refreshToken),
      expiresAt,
    });
    const expiresIn = this.config.getOrThrow<number>(
      'AUTH_ACCESS_TOKEN_TTL_SECONDS',
    );
    const now = Math.floor(Date.now() / 1000);
    const header = this.base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const claims: AccessClaims = {
      sub: user.id,
      sid: sessionId.toString(),
      role: user.role,
      iss: ACCESS_ISSUER,
      iat: now,
      exp: now + expiresIn,
    };
    const payload = this.base64url(JSON.stringify(claims));
    const unsigned = `${header}.${payload}`;
    return {
      accessToken: `${unsigned}.${this.sign(unsigned)}`,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn,
      sessionId: sessionId.toString(),
    };
  }

  private async revokeSession(sessionId: string): Promise<void> {
    await this.sessions.updateOne(
      { _id: sessionId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16);
    const derived = (await scrypt(password, salt, 64, {
      N: 1 << 15,
      r: 8,
      p: 1,
      maxmem: 64 * 1024 * 1024,
    })) as Buffer;
    return `scrypt$32768$8$1$${salt.toString('base64url')}$${derived.toString('base64url')}`;
  }

  private async verifyPassword(
    password: string,
    encoded?: string,
  ): Promise<boolean> {
    if (!encoded) return false;
    const [, n, r, p, saltValue, hashValue] = encoded.split('$');
    if (!saltValue || !hashValue || n !== '32768' || r !== '8' || p !== '1')
      return false;
    const expected = Buffer.from(hashValue, 'base64url');
    const actual = (await scrypt(
      password,
      Buffer.from(saltValue, 'base64url'),
      expected.length,
      { N: Number(n), r: Number(r), p: Number(p), maxmem: 64 * 1024 * 1024 },
    )) as Buffer;
    return (
      actual.length === expected.length && timingSafeEqual(actual, expected)
    );
  }

  private createCode(): string {
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }
  private codeExpiry(): Date {
    return new Date(
      Date.now() +
        this.config.getOrThrow<number>('AUTH_EMAIL_OTP_TTL_MINUTES') *
          60 *
          1000,
    );
  }
  private hashCode(code: string): string {
    return createHmac(
      'sha256',
      this.config.getOrThrow<string>('AUTH_ACCESS_TOKEN_SECRET'),
    )
      .update(code)
      .digest('hex');
  }
  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
  private isValidCode(code: string, hash?: string, expiresAt?: Date): boolean {
    return Boolean(
      hash &&
      expiresAt &&
      expiresAt > new Date() &&
      this.safeTextEqual(this.hashCode(code), hash),
    );
  }
  private safeHashMatches(token: string, expected?: string): boolean {
    return Boolean(
      expected && this.safeTextEqual(this.hashToken(token), expected),
    );
  }
  private safeTextEqual(left: string, right: string): boolean {
    const a = Buffer.from(left);
    const b = Buffer.from(right);
    return a.length === b.length && timingSafeEqual(a, b);
  }
  private sign(value: string): string {
    return createHmac(
      'sha256',
      this.config.getOrThrow<string>('AUTH_ACCESS_TOKEN_SECRET'),
    )
      .update(value)
      .digest('base64url');
  }
  private base64url(value: string): string {
    return Buffer.from(value).toString('base64url');
  }
  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private isStaffRole(role: UserRole): boolean {
    return role === UserRole.Admin || role === UserRole.SuperAdmin;
  }
  private isDuplicateKey(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    );
  }
}
