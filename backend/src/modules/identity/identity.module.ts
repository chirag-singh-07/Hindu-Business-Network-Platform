import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthController } from './auth.controller';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { AdminRoleGuard } from './admin-role.guard';
import { EmailDeliveryService } from './email-delivery.service';
import { AuthSession, AuthSessionSchema } from './schemas/auth-session.schema';
import { User, UserSchema } from './schemas/user.schema';
import {
  AdminAuthChallenge,
  AdminAuthChallengeSchema,
} from './schemas/admin-auth-challenge.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: AuthSession.name, schema: AuthSessionSchema },
      { name: AdminAuthChallenge.name, schema: AdminAuthChallengeSchema },
    ]),
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthGuard, AdminRoleGuard, EmailDeliveryService],
  exports: [AuthGuard, AdminRoleGuard, AuthService],
})
export class IdentityModule {}
