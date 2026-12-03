import { ForbiddenException, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { UserRole } from './schemas/user.schema';

@Injectable()
export class AdminRoleGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      user?: { role?: UserRole };
    }>();
    if (
      request.user?.role !== UserRole.Admin &&
      request.user?.role !== UserRole.SuperAdmin
    ) {
      throw new ForbiddenException('Admin access required');
    }
    return true;
  }
}
