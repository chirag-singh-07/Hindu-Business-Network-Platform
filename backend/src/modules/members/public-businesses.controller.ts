import {
  BadRequestException,
  Controller,
  Get,
  Header,
  Inject,
  Param,
  Query,
  Res,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Types } from 'mongoose';
import { MembersService } from './members.service';

@ApiTags('public businesses')
@Controller('businesses')
export class PublicBusinessesController {
  constructor(@Inject(MembersService) private readonly members: MembersService) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  @ApiQuery({ name: 'q', required: false, schema: { type: 'string', maxLength: 80 } })
  @ApiQuery({ name: 'city', required: false, schema: { type: 'string', maxLength: 80 } })
  @ApiQuery({ name: 'state', required: false, schema: { type: 'string', maxLength: 80 } })
  @ApiQuery({ name: 'industry', required: false, schema: { type: 'string', maxLength: 80 } })
  @ApiQuery({ name: 'category', required: false, schema: { type: 'string', maxLength: 80 } })
  @ApiQuery({ name: 'before', required: false, schema: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' } })
  @ApiQuery({ name: 'limit', required: false, schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 } })
  @ApiOperation({
    summary: 'Search public business listings and return a cursor page',
  })
  list(
    @Query('q') q?: string,
    @Query('city') city?: string,
    @Query('state') state?: string,
    @Query('industry') industry?: string,
    @Query('category') category?: string,
    @Query('before') before?: string,
    @Query('limit') rawLimit?: string,
  ) {
    this.assertFilter('q', q, 80);
    this.assertFilter('city', city, 80);
    this.assertFilter('state', state, 80);
    this.assertFilter('industry', industry, 80);
    this.assertFilter('category', category, 80);
    if (before && !/^[a-f\d]{24}$/i.test(before))
      throw new BadRequestException('Invalid business directory cursor');
    const limit = rawLimit === undefined ? 20 : Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 50)
      throw new BadRequestException('limit must be between 1 and 50');
    if (before && !Types.ObjectId.isValid(before))
      throw new BadRequestException('Invalid business directory cursor');
    return this.members.listPublicBusinesses({
      q,
      city,
      state,
      industry,
      category,
      before,
      limit,
    });
  }

  @Get(':businessId/logo')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  @ApiOperation({ summary: 'Read a logo for a currently public business' })
  async logo(
    @Param('businessId') businessId: string,
    @Res() response: Response,
  ) {
    const { buffer, mimeType } =
      await this.members.getPublicBusinessLogo(businessId);
    response.setHeader('Content-Type', mimeType);
    response.setHeader('Content-Length', buffer.length);
    response.setHeader('Content-Disposition', 'inline');
    response.send(buffer);
  }

  @Get(':businessId')
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Read one explicitly public business listing' })
  get(@Param('businessId') businessId: string) {
    return this.members.getPublicBusiness(businessId);
  }

  private assertFilter(name: string, value: string | undefined, max: number) {
    if (
      value !== undefined &&
      (typeof value !== 'string' || value.length > max)
    )
      throw new BadRequestException(`${name} must contain at most ${max} characters`);
  }
}
