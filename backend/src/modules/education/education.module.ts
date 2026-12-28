import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { IdentityModule } from '../identity/identity.module';
import { User, UserSchema } from '../identity/schemas/user.schema';
import { EducationSubmission, EducationSubmissionSchema } from './education.schema';
import { EducationController, EducationAdminController } from './education.controller';
import { EducationService } from './education.service';
import { MemberNotice, MemberNoticeSchema } from '../community/member-notice.schema';

@Module({
  imports: [IdentityModule, MongooseModule.forFeature([
    { name: User.name, schema: UserSchema },
    { name: EducationSubmission.name, schema: EducationSubmissionSchema },
    { name: MemberNotice.name, schema: MemberNoticeSchema },
  ])],
  controllers: [EducationController, EducationAdminController],
  providers: [EducationService],
})
export class EducationModule {}
