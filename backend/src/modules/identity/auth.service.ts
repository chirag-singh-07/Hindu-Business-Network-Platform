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
import type { UserDocument } from './schemas/user.schema';
import type {
  ChangePasswordDto,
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
    @Inject(ConfigService) private readonly config: ConfigService,
    @Inject(EmailDeliveryService)
    private readonly emailDelivery: EmailDeliveryService,
  ) {}

  async register(input: RegisterDto): Promise<{ message: string }> {
    const email = this.normalizeEmail(input.email);
    const referralCode = input.referralCode?.trim().toUpperCase();
    const referrer = referralCode
      ? await this.users
          .findOne({
            referralCode,
            role: UserRole.Member,
            status: UserStatus.Active,
          })
          .select('+referralCode')
      : null;
    if (referralCode && !referrer)
      throw new BadRequestException('Referral code is invalid or inactive');
    let user = await this.users
      .findOne({ email })
      .select(
        '+emailVerificationCodeHash +emailVerificationExpiresAt +passwordHash +firstName +lastName +phone +addressLine1 +postalCode +city +state +countryCode +termsAcceptedAt +termsVersion +referredBy',
      );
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
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          phone: input.phone,
          addressLine1: input.addressLine1.trim(),
          postalCode: input.postalCode.trim(),
          city: input.city.trim(),
          state: input.state.trim(),
          countryCode: input.countryCode.toUpperCase(),
          termsAcceptedAt: new Date(),
          termsVersion: '2026-12-12',
          role: UserRole.Member,
          status: UserStatus.PendingVerification,
          referralCode: this.createReferralCode(),
          ...(referrer ? { referredBy: referrer._id } : {}),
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
      user.passwordHash = await this.hashPassword(input.password);
      user.firstName = input.firstName.trim();
      user.lastName = input.lastName.trim();
      user.phone = input.phone;
      user.addressLine1 = input.addressLine1.trim();
      user.postalCode = input.postalCode.trim();
      user.city = input.city.trim();
      user.state = input.state.trim();
      user.countryCode = input.countryCode.toUpperCase();
      if (referrer && !user.referredBy) user.referredBy = referrer._id;
      user.termsAcceptedAt = new Date();
      user.termsVersion = '2026-12-12';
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

  private createReferralCode(): string {
    return randomBytes(10).toString('hex').toUpperCase();
  }

  async verifyEmail(
    input: VerifyEmailDto,
  ): Promise<
    TokenPair & { user: { id: string; email: string; role: UserRole } }
  > {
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
    const verified = await this.users.findOneAndUpdate(
      {
        _id: user._id,
        status: UserStatus.PendingVerification,
        emailVerificationCodeHash: user.emailVerificationCodeHash,
        emailVerificationExpiresAt: { $gt: new Date() },
        emailVerificationAttempts: { $lt: 5 },
      },
      {
        $set: { status: UserStatus.Active, emailVerificationAttempts: 0 },
        $unset: { emailVerificationCodeHash: 1, emailVerificationExpiresAt: 1 },
      },
      { returnDocument: 'after' },
    );
    if (!verified)
      throw new BadRequestException('Verification code is invalid or expired');
    const pair = await this.createSession(verified);
    return {
      ...pair,
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  async resendVerification(emailInput: string): Promise<{ message: string }> {
    const email = this.normalizeEmail(emailInput);
    const user = await this.users.findOne({
      email,
      status: UserStatus.PendingVerification,
      termsAcceptedAt: { $type: 'date' },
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
      !user.passwordHash ||
      !(await this.verifyPassword(input.password, user.passwordHash)) ||
      user.role !== UserRole.Member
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

  async adminLogin(
    input: LoginDto,
  ): Promise<
    TokenPair & { user: { id: string; email: string; role: UserRole } }
  > {
    const user = await this.users
      .findOne({ email: this.normalizeEmail(input.email) })
      .select('+passwordHash');
    if (
      !user ||
      !user.passwordHash ||
      !(await this.verifyPassword(input.password, user.passwordHash)) ||
      user.status !== UserStatus.Active ||
      !this.isStaffRole(user.role)
    ) {
      throw new UnauthorizedException('Invalid admin email or password');
    }

    const pair = await this.createSession(user);
    return {
      ...pair,
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  async refresh(
    refreshToken: string,
    scope?: 'admin' | 'member',
  ): Promise<TokenPair> {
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

    if (
      (scope === 'admin' && !this.isStaffRole(user.role)) ||
      (scope === 'member' && user.role !== UserRole.Member)
    ) {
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
      { returnDocument: 'before' },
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
    const passwordHash = await this.hashPassword(input.newPassword);
    const changed = await this.users.updateOne(
      {
        _id: user._id,
        status: UserStatus.Active,
        passwordResetCodeHash: user.passwordResetCodeHash,
        passwordResetExpiresAt: { $gt: new Date() },
        passwordResetAttempts: { $lt: 5 },
      },
      {
        $set: { passwordHash, passwordResetAttempts: 0 },
        $unset: { passwordResetCodeHash: 1, passwordResetExpiresAt: 1 },
      },
    );
    if (changed.modifiedCount !== 1)
      throw new BadRequestException('Reset code is invalid or expired');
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
      !user.passwordHash ||
      !(await this.verifyPassword(input.currentPassword, user.passwordHash))
    ) {
      throw new UnauthorizedException('Current password is incorrect');
    }
    const passwordHash = await this.hashPassword(input.newPassword);
    const changed = await this.users.updateOne(
      {
        _id: user._id,
        status: UserStatus.Active,
        passwordHash: user.passwordHash,
      },
      {
        $set: { passwordHash, passwordResetAttempts: 0 },
        $unset: { passwordResetCodeHash: 1, passwordResetExpiresAt: 1 },
      },
    );
    if (changed.modifiedCount !== 1)
      throw new UnauthorizedException('Password change unavailable');
    await this.sessions.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    return { message: 'Password updated. Sign in again.' };
  }

  async activeSessions(userId: string, current: string) {
    const rows = await this.sessions
      .find({ userId, revokedAt: null, expiresAt: { $gt: new Date() } })
      .sort({ _id: -1 })
      .limit(51)
      .select('_id expiresAt')
      .lean();
    return {
      items: rows
        .slice(0, 50)
        .map((s) => ({
          id: String(s._id),
          current: String(s._id) === current,
          expiresAt: s.expiresAt,
        })),
      more: rows.length > 50,
    };
  }

  async revokeOther(userId: string, current: string, id: string) {
    if (id === 'others') {
      await this.sessions.updateMany(
        { userId, _id: { $ne: new Types.ObjectId(current) }, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
    } else {
      if (!Types.ObjectId.isValid(id) || id.toLowerCase() === current)
        throw new BadRequestException('Choose another session');
      await this.sessions.updateOne(
        { _id: id, userId, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
    }
    return { revoked: true };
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

  pendingPasswordHash(): Promise<string> {
    return this.hashPassword(randomBytes(48).toString('base64url'));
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
