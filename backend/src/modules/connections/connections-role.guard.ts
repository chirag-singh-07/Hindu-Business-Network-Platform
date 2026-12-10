import { ForbiddenException, Injectable } from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";

@Injectable()
export class ConnectionsRoleGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      user?: { role: string };
    }>();
    if (request.user?.role !== "member") {
      throw new ForbiddenException("Member access required");
    }
    return true;
  }
}
