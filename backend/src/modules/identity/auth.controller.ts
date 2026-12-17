import {
  Body,
  Controller,
  Delete,
  Param,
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
  ChangePasswordDto,
  EmailDto,
  LoginDto,
  RefreshTokenDto,
  RegisterDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from './dto/auth.dto';

type AuthenticatedRequest = Request & {
  user: { id: string; role: string; sessionId: string };
};
type AuthRequest = Request & {
  headers: Request['headers'] & { 'x-csrf-token'?: string };
};

const browserCookies = {
  admin: { refresh: 'hbn_refresh', csrf: 'hbn_csrf' },
  member: { refresh: 'hbn_member_refresh', csrf: 'hbn_member_csrf' },
} as const;
type BrowserScope = keyof typeof browserCookies;

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @Post('admin/login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiBody({ type: LoginDto })
  @ApiOperation({ summary: 'Sign in an admin account and create a session' })
  async adminLogin(
    @Body() body: LoginDto,
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.requireBrowser(request);
    const result = await this.auth.adminLogin(body);
    this.setBrowserSession(response, result.refreshToken, 'admin');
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
    this.setCsrfCookie(response, csrfToken, 'admin');
    return { csrfToken };
  }

  @Get('admin/me')
  @UseGuards(AuthGuard, AdminRoleGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Return the signed-in admin account' })
  adminMe(@Req() request: AuthenticatedRequest) {
    this.requireBrowser(request);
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
  async verifyEmail(
    @Body() body: VerifyEmailDto,
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.verifyEmail(body);
    if (!this.isBrowser(request)) return result;
    this.setBrowserSession(response, result.refreshToken, 'member');
    return {
      accessToken: result.accessToken,
      tokenType: result.tokenType,
      expiresIn: result.expiresIn,
      user: result.user,
    };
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
    this.setBrowserSession(response, result.refreshToken, 'member');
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
    if (!this.isBrowser(request))
      return this.auth.refresh(body?.refreshToken ?? '', 'member');
    const scope = this.browserScope(request);
    this.assertCsrf(request, scope);
    const refreshToken = this.readCookie(
      request,
      browserCookies[scope].refresh,
    );
    const result = await this.auth.refresh(refreshToken ?? '', scope);
    this.setBrowserSession(response, result.refreshToken, scope);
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
    if (!this.isBrowser(request)) return this.auth.logout(body?.refreshToken);
    const scope = this.browserScope(request);
    this.assertCsrf(request, scope);
    const refreshToken = this.readCookie(
      request,
      browserCookies[scope].refresh,
    );
    this.clearBrowserSession(response, scope);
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

  @Get('sessions')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  sessions(@Req() r: AuthenticatedRequest) {
    return this.auth.activeSessions(r.user.id, r.user.sessionId);
  }

  @Delete('sessions/:id')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  revokeOther(@Req() r: AuthenticatedRequest, @Param('id') id: string) {
    return this.auth.revokeOther(r.user.id, r.user.sessionId, id);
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

  private browserScope(request: Request): BrowserScope {
    return request.headers['x-session-scope'] === 'member' ? 'member' : 'admin';
  }

  private setBrowserSession(
    response: Response,
    refreshToken: string,
    scope: BrowserScope,
  ): void {
    const csrfToken = randomBytes(32).toString('base64url');
    const maxAge = this.auth.refreshCookieMaxAgeSeconds();
    const secure = this.auth.isProduction() ? '; Secure' : '';
    response.append(
      'Set-Cookie',
      `${browserCookies[scope].refresh}=${encodeURIComponent(refreshToken)}; Path=/api/v1/auth; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`,
    );
    this.setCsrfCookie(response, csrfToken, scope, maxAge, secure);
  }

  private clearBrowserSession(response: Response, scope: BrowserScope): void {
    const secure = this.auth.isProduction() ? '; Secure' : '';
    response.append(
      'Set-Cookie',
      `${browserCookies[scope].refresh}=; Path=/api/v1/auth; HttpOnly; SameSite=Lax; Max-Age=0${secure}`,
    );
    response.append(
      'Set-Cookie',
      `${browserCookies[scope].csrf}=; Path=/; SameSite=Lax; Max-Age=0${secure}`,
    );
  }

  private setCsrfCookie(
    response: Response,
    csrfToken: string,
    scope: BrowserScope,
    maxAge = this.auth.refreshCookieMaxAgeSeconds(),
    secure = this.auth.isProduction() ? '; Secure' : '',
  ): void {
    response.append(
      'Set-Cookie',
      `${browserCookies[scope].csrf}=${csrfToken}; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure}`,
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

  private assertCsrf(request: AuthRequest, scope: BrowserScope): void {
    const cookie = this.readCookie(request, browserCookies[scope].csrf);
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
