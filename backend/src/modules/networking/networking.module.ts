import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { IdentityModule } from '../identity/identity.module';
import { Connection, ConnectionSchema } from '../connections/schemas/connection.schema';
import { blockSchema } from '../community/community.schema';
import { BusinessLead, BusinessLeadSchema } from '../business-leads/business-lead.schema';
import { OneToOneMeeting, OneToOneMeetingSchema, ClosedBusinessRecord, ClosedBusinessRecordSchema } from './networking.schema';
import { NetworkingController, NetworkingAdminController } from './networking.controller';
import { NetworkingService } from './networking.service';

@Module({
  imports: [IdentityModule, MongooseModule.forFeature([
    { name: Connection.name, schema: ConnectionSchema },
    { name: 'MemberBlock', schema: blockSchema },
    { name: BusinessLead.name, schema: BusinessLeadSchema },
    { name: OneToOneMeeting.name, schema: OneToOneMeetingSchema },
    { name: ClosedBusinessRecord.name, schema: ClosedBusinessRecordSchema },
  ])],
  controllers: [NetworkingController, NetworkingAdminController],
  providers: [NetworkingService],
})
export class NetworkingModule {}
