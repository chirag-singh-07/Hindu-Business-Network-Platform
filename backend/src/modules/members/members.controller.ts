import {
  Body,
  Controller,
  Get,
  Header,
  Inject,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { AuthGuard } from '../identity/auth.guard';
import { MembersRoleGuard } from './members-role.guard';
import { MembersService } from './members.service';
import {
  CreateBusinessProfileDto,
  UpdateBusinessProfileDto,
} from './dto/business-profile.dto';
import {
  CreateMemberProfileDto,
  UpdateMemberProfileDto,
} from './dto/member-profile.dto';

type AuthenticatedRequest = Request & { user: { id: string } };
type MemoryUpload = { buffer: Buffer; mimetype: string; size: number };

@ApiTags('members')
@ApiBearerAuth()
@UseGuards(AuthGuard, MembersRoleGuard)
@Controller('members')
export class MembersController {
  constructor(
    @Inject(MembersService) private readonly members: MembersService,
  ) {}

  @Get('me/export')
  @Header('Cache-Control', 'private, no-store')
  @Header('Content-Disposition', 'attachment; filename="hbn-profile.json"')
  @ApiOperation({
    summary: 'Export my registration, consent and profile details',
  })
  exportProfile(@Req() request: AuthenticatedRequest) {
    return this.members.exportProfile(request.user.id);
  }

  @Get('me/profile')
  @ApiOperation({
    summary:
      'Get the signed-in member profile, or null if it has not been created',
  })
  getOwnProfile(@Req() request: AuthenticatedRequest) {
    return this.members.getOwnMemberProfile(request.user.id);
  }

  @Post('me/profile')
  @ApiBody({ type: CreateMemberProfileDto })
  @ApiOperation({ summary: 'Create the signed-in member profile' })
  createProfile(
    @Req() request: AuthenticatedRequest,
    @Body() body: CreateMemberProfileDto,
  ) {
    return this.members.createMemberProfile(request.user.id, body);
  }

  @Patch('me/profile')
  @ApiBody({ type: UpdateMemberProfileDto })
  @ApiOperation({ summary: 'Update fields on the signed-in member profile' })
  updateProfile(
    @Req() request: AuthenticatedRequest,
    @Body() body: UpdateMemberProfileDto,
  ) {
    return this.members.updateMemberProfile(request.user.id, body);
  }

  @Get(':userId/profile')
  @ApiOperation({
    summary: 'View another member’s safe, visibility-filtered profile',
  })
  async getMemberProfile(
    @Param('userId') userId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    await this.members.checkPeer(request.user.id, userId);
    return this.members.getMemberProfile(userId);
  }

  @Get('me/business-profile')
  @ApiOperation({
    summary: 'Get the signed-in member’s business profile, or null if missing',
  })
  getOwnBusinessProfile(@Req() request: AuthenticatedRequest) {
    return this.members.getOwnBusinessProfile(request.user.id);
  }

  @Get('me/business-logo')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  @ApiOperation({ summary: 'Read the signed-in member’s business picture' })
  async getOwnBusinessLogo(
    @Req() request: AuthenticatedRequest,
    @Res() response: Response,
  ) {
    const { buffer, mimeType } = await this.members.getOwnBusinessLogo(
      request.user.id,
    );
    response.setHeader('Content-Type', mimeType);
    response.setHeader('Content-Length', buffer.length);
    response.setHeader('Content-Disposition', 'inline');
    response.send(buffer);
  }

  @Get(':userId/business-logo')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  @ApiOperation({ summary: 'Read a visible member business picture' })
  async getPeerBusinessLogo(
    @Param('userId') userId: string,
    @Req() request: AuthenticatedRequest,
    @Res() response: Response,
  ) {
    const { buffer, mimeType } = await this.members.getPeerBusinessLogo(
      request.user.id,
      userId,
    );
    response.setHeader('Content-Type', mimeType);
    response.setHeader('Content-Length', buffer.length);
    response.setHeader('Content-Disposition', 'inline');
    response.send(buffer);
  }

  @Post('me/business-profile')
  @UseInterceptors(
    FileInterceptor('logo', {
      limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 20 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    type: CreateBusinessProfileDto,
    schema: {
      type: 'object',
      required: [
        'businessName',
        'businessType',
        'industry',
        'addressLine1',
        'postalCode',
        'contactEmail',
        'contactPhone',
        'logo',
      ],
      properties: {
        businessName: { type: 'string', maxLength: 160 },
        businessType: {
          type: 'string',
          enum: ['product_based', 'service_based'],
        },
        industry: { type: 'string', maxLength: 80 },
        description: { type: 'string', maxLength: 1500 },
        addressLine1: { type: 'string', maxLength: 160 },
        city: { type: 'string', maxLength: 80 },
        state: { type: 'string', maxLength: 80 },
        countryCode: { type: 'string', minLength: 2, maxLength: 2 },
        postalCode: { type: 'string', maxLength: 20 },
        contactEmail: { type: 'string', format: 'email' },
        contactPhone: { type: 'string', example: '+919876543210' },
        logo: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOperation({
    summary: 'Create a business profile for the signed-in member',
  })
  createBusinessProfile(
    @Req() request: AuthenticatedRequest,
    @Body() body: CreateBusinessProfileDto,
    @UploadedFile() logo: MemoryUpload,
  ) {
    return this.members.createBusinessProfile(request.user.id, body, logo);
  }

  @Patch('me/business-profile')
  @ApiBody({ type: UpdateBusinessProfileDto })
  @ApiOperation({ summary: 'Update the signed-in member’s business profile' })
  updateBusinessProfile(
    @Req() request: AuthenticatedRequest,
    @Body() body: UpdateBusinessProfileDto,
  ) {
    return this.members.updateBusinessProfile(request.user.id, body);
  }

  @Get(':userId/business-profile')
  @ApiOperation({
    summary: 'View another member’s safe, visibility-filtered business profile',
  })
  async getBusinessProfile(
    @Param('userId') userId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    await this.members.checkPeer(request.user.id, userId);
    return this.members.getBusinessProfile(userId);
  }
}
