import {
  Controller,
  ForbiddenException,
  Get,
  Headers,
  Inject,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard } from '../identity/auth.guard';
import { AdminRoleGuard } from '../identity/admin-role.guard';
// Keep the DTO as a runtime import so Nest's ValidationPipe can inspect its parameter metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { ListAdminMembersDto } from './dto/list-admin-members.dto';
import { AdminMembersService } from './admin-members.service';

@ApiTags('admin-members')
@ApiBearerAuth()
@Controller('admin/members')
@UseGuards(AuthGuard, AdminRoleGuard)
export class AdminMembersController {
  constructor(
    @Inject(AdminMembersService)
    private readonly members: AdminMembersService,
  ) {}

  @Get()
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, enum: ['all', 'active', 'pending_verification', 'suspended'] })
  @ApiOperation({ summary: 'List member accounts for the admin workspace' })
  list(
    @Headers('x-client-type') clientType: string | undefined,
    @Query() query: ListAdminMembersDto,
  ) {
    if (clientType !== 'browser') {
      throw new ForbiddenException('Admin routes require a browser client');
    }
    return this.members.list(query);
  }
}
