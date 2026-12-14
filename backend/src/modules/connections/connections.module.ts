import { blockSchema } from '../community/community.schema';
import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { IdentityModule } from "../identity/identity.module";
import { User, UserSchema } from "../identity/schemas/user.schema";
import {
  MemberProfile,
  MemberProfileSchema,
} from "../members/schemas/member-profile.schema";
import { ConnectionsController } from "./connections.controller";
import { ConnectionsService } from "./connections.service";
import { Connection, ConnectionSchema } from "./schemas/connection.schema";
import { ConnectionsRoleGuard } from "./connections-role.guard";

@Module({
  imports: [
    IdentityModule,
    MongooseModule.forFeature([{name:'MemberBlock',schema:blockSchema},
      { name: Connection.name, schema: ConnectionSchema },
      { name: MemberProfile.name, schema: MemberProfileSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [ConnectionsController],
  providers: [ConnectionsService, ConnectionsRoleGuard],
})
export class ConnectionsModule {}
