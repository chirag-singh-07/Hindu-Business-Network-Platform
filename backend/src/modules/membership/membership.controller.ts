import { Controller, Get, Inject, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { AuthGuard } from "../identity/auth.guard";
import { MembershipRoleGuard } from "./membership-role.guard";
import { MembershipService } from "./membership.service";

type AuthenticatedRequest = Request & { user: { id: string } };

@ApiTags("membership")
@Controller("membership")
export class MembershipController {
  constructor(
    @Inject(MembershipService)
    private readonly membership: MembershipService,
  ) {}

  @Get("plans")
  @ApiOperation({
    summary: "List the free baseline and published membership plans",
  })
  listPlans() {
    return this.membership.listPlans();
  }

  @Get("me")
  @ApiBearerAuth()
  @UseGuards(AuthGuard, MembershipRoleGuard)
  @ApiOperation({
    summary: "Read the signed-in member’s effective tier and entitlements",
  })
  getCurrentMembership(@Req() request: AuthenticatedRequest) {
    return this.membership.getCurrentMembership(request.user.id);
  }
}
