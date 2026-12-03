import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import type { Response } from 'express';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';
import { AdminRoleGuard } from './admin-role.guard';
import {
  AdminVerifyDto,
  ChangePasswordDto,
  EmailDto,
  LoginDto,
  RefreshTokenDto,
  RegisterDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from './dto/auth.dto';

type AuthenticatedRequest = Request & { user: { id: string; role: string } };
type AuthRequest = Request & {
  headers: Request['headers'] & { 'x-csrf-token'?: string };
};

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @Post('admin/login')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiBody({ type: LoginDto })
  @ApiOperation({ summary: 'Start admin sign-in and send an MFA code' })
  adminLogin(@Body() body: LoginDto, @Req() request: AuthRequest) {
    this.requireBrowser(request);
    return this.auth.beginAdminLogin(body);
  }

  @Post('admin/verify')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiBody({ type: AdminVerifyDto })
  @ApiOperation({ summary: 'Complete admin sign-in with an email MFA code' })
  async verifyAdmin(
    @Body() body: AdminVerifyDto,
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.requireBrowser(request);
    const result = await this.auth.verifyAdminLogin(body);
    this.setBrowserSession(response, result.refreshToken);
    return {
      accessToken: result.accessToken,
      tokenType: result.tokenType,
      expiresIn: result.expiresIn,
      user: result.user,
    };
  }

  @Get('admin/csrf')
  @ApiOperation({
    summary: 'Issue a CSRF token for an existing browser session',
  })
  adminCsrf(
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.requireBrowser(request);
    const csrfToken = randomBytes(32).toString('base64url');
    this.setCsrfCookie(response, csrfToken);
    return { csrfToken };
  }

  @Get('admin/me')
  @UseGuards(AuthGuard, AdminRoleGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Return the signed-in admin account' })
  adminMe(@Req() request: AuthenticatedRequest) {
    return this.auth.getCurrentUser(request.user.id);
  }

  @Post('register')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiBody({ type: RegisterDto })
  @ApiOperation({
    summary: 'Create a member account and send an email verification code',
  })
  register(@Body() body: RegisterDto) {
    return this.auth.register(body);
  }

  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiBody({ type: VerifyEmailDto })
  @ApiOperation({ summary: 'Verify a member account email address' })
  verifyEmail(@Body() body: VerifyEmailDto) {
    return this.auth.verifyEmail(body);
  }

  @Post('verify-email/resend')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @ApiBody({ type: EmailDto })
  @ApiOperation({ summary: 'Resend a pending email verification code' })
  resendVerification(@Body() body: EmailDto) {
    return this.auth.resendVerification(body.email);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiBody({ type: LoginDto })
  @ApiOperation({ summary: 'Sign in and create a refreshable session' })
  async login(
    @Body() body: LoginDto,
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.login(body);
    if (!this.isBrowser(request)) return result;
    this.setBrowserSession(response, result.refreshToken);
    const safeResult = {
      accessToken: result.accessToken,
      tokenType: result.tokenType,
      expiresIn: result.expiresIn,
      user: result.user,
    };
    return safeResult;
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiBody({ type: RefreshTokenDto })
  @ApiOperation({ summary: 'Rotate a refresh token' })
  async refresh(
    @Body() body: RefreshTokenDto | undefined,
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const browser = this.isBrowser(request);
    if (browser) this.assertCsrf(request);
    const refreshToken = browser
      ? this.readCookie(request, 'hbn_refresh')
      : body?.refreshToken;
    if (!refreshToken) return this.auth.refresh('');
    const result = await this.auth.refresh(refreshToken);
    if (!browser) return result;
    this.setBrowserSession(response, result.refreshToken);
    const safeResult = {
      accessToken: result.accessToken,
      tokenType: result.tokenType,
      expiresIn: result.expiresIn,
    };
    return safeResult;
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: RefreshTokenDto })
  @ApiOperation({ summary: 'Revoke a refresh session' })
  logout(
    @Body() body: RefreshTokenDto | undefined,
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const browser = this.isBrowser(request);
    if (browser) this.assertCsrf(request);
    const refreshToken = browser
      ? this.readCookie(request, 'hbn_refresh')
      : body?.refreshToken;
    if (browser) this.clearBrowserSession(response);
    return this.auth.logout(refreshToken);
  }

  @Post('password/forgot')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiBody({ type: EmailDto })
  @ApiOperation({
    summary: 'Send a password reset code when an active account exists',
  })
  forgotPassword(@Body() body: EmailDto) {
    return this.auth.requestPasswordReset(body.email);
  }

  @Post('password/reset')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiBody({ type: ResetPasswordDto })
  @ApiOperation({ summary: 'Reset a password with a one-time email code' })
  resetPassword(@Body() body: ResetPasswordDto) {
    return this.auth.resetPassword(body);
  }

  @Post('password/change')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiBody({ type: ChangePasswordDto })
  @ApiOperation({ summary: 'Change the authenticated member password' })
  changePassword(
    @Req() request: AuthenticatedRequest,
    @Body() body: ChangePasswordDto,
  ) {
    return this.auth.changePassword(request.user.id, body);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Return the authenticated member account' })
  me(@Req() request: AuthenticatedRequest) {
    return this.auth.getCurrentUser(request.user.id);
  }

  private isBrowser(request: Request): boolean {
    return request.headers['x-client-type'] === 'browser';
  }

  private setBrowserSession(response: Response, refreshToken: string): void {
    const csrfToken = randomBytes(32).toString('base64url');
    const maxAge = this.auth.refreshCookieMaxAgeSeconds();
    const secure = this.auth.isProduction() ? '; Secure' : '';
    response.append(
      'Set-Cookie',
      `hbn_refresh=${encodeURIComponent(refreshToken)}; Path=/api/v1/auth; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`,
    );
    this.setCsrfCookie(response, csrfToken, maxAge, secure);
  }

  private clearBrowserSession(response: Response): void {
    const secure = this.auth.isProduction() ? '; Secure' : '';
    response.append(
      'Set-Cookie',
      `hbn_refresh=; Path=/api/v1/auth; HttpOnly; SameSite=Lax; Max-Age=0${secure}`,
    );
    response.append(
      'Set-Cookie',
      `hbn_csrf=; Path=/; SameSite=Lax; Max-Age=0${secure}`,
    );
  }

  private setCsrfCookie(
    response: Response,
    csrfToken: string,
    maxAge = this.auth.refreshCookieMaxAgeSeconds(),
    secure = this.auth.isProduction() ? '; Secure' : '',
  ): void {
    response.append(
      'Set-Cookie',
      `hbn_csrf=${csrfToken}; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure}`,
    );
    response.setHeader('X-CSRF-Token', csrfToken);
  }

  private requireBrowser(request: Request): void {
    if (!this.isBrowser(request)) {
      throw new ForbiddenException(
        'Admin sign-in is available through the browser',
      );
    }
  }

  private assertCsrf(request: AuthRequest): void {
    const cookie = this.readCookie(request, 'hbn_csrf');
    const header = request.headers['x-csrf-token'];
    if (!cookie || !header)
      throw new ForbiddenException('CSRF validation failed');
    const left = Buffer.from(cookie);
    const right = Buffer.from(header);
    if (left.length !== right.length || !timingSafeEqual(left, right)) {
      throw new ForbiddenException('CSRF validation failed');
    }
  }

  private readCookie(request: Request, name: string): string | undefined {
    const cookies = request.headers.cookie?.split(';') ?? [];
    const entry = cookies
      .map((item) => item.trim())
      .find((item) => item.startsWith(`${name}=`));
    if (!entry) return undefined;
    try {
      return decodeURIComponent(entry.slice(name.length + 1));
    } catch {
      return undefined;
    }
  }
}
