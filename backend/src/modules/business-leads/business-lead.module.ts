import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { IdentityModule } from '../identity/identity.module';
import { User, UserSchema } from '../identity/schemas/user.schema';
import { Connection, ConnectionSchema } from '../connections/schemas/connection.schema';
import { blockSchema } from '../community/community.schema';
import { BusinessLead, BusinessLeadSchema } from './business-lead.schema';
import { BusinessLeadController, BusinessLeadAdminController } from './business-lead.controller';
import { BusinessLeadService } from './business-lead.service';

@Module({
  imports: [IdentityModule, MongooseModule.forFeature([
    { name: BusinessLead.name, schema: BusinessLeadSchema },
    { name: User.name, schema: UserSchema },
    { name: Connection.name, schema: ConnectionSchema },
    { name: 'MemberBlock', schema: blockSchema },
  ])],
  controllers: [BusinessLeadController, BusinessLeadAdminController],
  providers: [BusinessLeadService],
})
export class BusinessLeadModule {}
