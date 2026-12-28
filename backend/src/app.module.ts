import { Module } from '@nestjs/common';
import { CommerceModule } from './modules/commerce/commerce.module';
import { RequirementModule } from './modules/requirements/requirement.module';
import { BusinessLeadModule } from './modules/business-leads/business-lead.module';
import { NetworkingModule } from './modules/networking/networking.module';
import { CityGroupModule } from './modules/city-groups/city-group.module';
import { EducationModule } from './modules/education/education.module';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { validateEnvironment } from './config/environment';
import { HealthModule } from './modules/health/health.module';
import { IdentityModule } from './modules/identity/identity.module';
import { MembersModule } from './modules/members/members.module';
import { SocialModule } from './modules/social/social.module';
import { ConnectionsModule } from './modules/connections/connections.module';
import { MembershipModule } from './modules/membership/membership.module';
import { AdminModule } from './modules/admin/admin.module';
import { CommunityModule } from './modules/community/community.module';
import { AdminMembersModule } from './modules/admin-members/admin-members.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('MONGODB_URI'),
        serverSelectionTimeoutMS: 5_000,
        autoIndex: config.get<string>('NODE_ENV') !== 'production',
      }),
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    CommerceModule,
    RequirementModule,
    BusinessLeadModule,
    NetworkingModule,
    CityGroupModule,
    EducationModule,
    HealthModule,
    IdentityModule,
    MembersModule,
    SocialModule,
    ConnectionsModule,
    MembershipModule,
    AdminMembersModule,
    AdminModule,
    CommunityModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
