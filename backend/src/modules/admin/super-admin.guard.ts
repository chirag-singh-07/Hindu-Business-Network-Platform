import { ForbiddenException, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { UserRole } from '../identity/schemas/user.schema';

@Injectable()
export class SuperAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      user?: { role?: UserRole };
    }>();
    if (request.user?.role !== UserRole.SuperAdmin) {
      throw new ForbiddenException('Super admin access required');
    }
    return true;
  }
}
