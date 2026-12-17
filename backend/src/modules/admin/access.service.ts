import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import type { Connection, Model } from 'mongoose';
import { User, UserRole, UserStatus } from '../identity/schemas/user.schema';
import { AuthSession } from '../identity/schemas/auth-session.schema';
import { MemberProfile } from '../members/schemas/member-profile.schema';
import { BusinessProfile } from '../members/schemas/business-profile.schema';
import { AdminAuditAction, AdminAuditLog } from './schemas/admin-audit-log.schema';
import { oid, older, page } from '../community/community.service';
import type { PageDto } from '../community/community.dto';
@Injectable()
export class AccessService {
 constructor(
 @InjectConnection() private readonly db:Connection,
 @InjectModel(User.name) private readonly users:Model<User>,
 @InjectModel(AuthSession.name) private readonly authSessions:Model<AuthSession>,
 @InjectModel(MemberProfile.name) private readonly profiles:Model<MemberProfile>,
 @InjectModel(BusinessProfile.name) private readonly businesses:Model<BusinessProfile>,
 @InjectModel(AdminAuditLog.name) private readonly logs:Model<AdminAuditLog>){}
 async staff(q:PageDto){
 const rows=await this.users.find({role:{$in:[UserRole.Admin,UserRole.SuperAdmin]},status:{$ne:UserStatus.Deleted},...older(q)}).sort({_id:-1}).limit(q.limit+1);
 return page(rows,q.limit,r=>({id:String(r._id),email:r.email,role:r.role,status:r.status,createdAt:r.createdAt}));
 }
 private async target(id:string){
 const user=await this.users.findOne({_id:oid(id),status:{$ne:UserStatus.Deleted}});
 if(!user)throw new NotFoundException('Account unavailable');
 return user;
 }
 async detail(id:string){
 const user=await this.target(id);
 if(user.role!==UserRole.Member)throw new NotFoundException('Member unavailable');
 const [profile,business]=await Promise.all([this.profiles.findOne({userId:user._id}),this.businesses.findOne({userId:user._id})]);
 return {id,status:user.status,createdAt:user.createdAt,email:user.email.replace(/^(.).*(@.*)$/,'$1***$2'),
 profile:profile?{displayName:profile.displayName,visibility:profile.visibility}:null,
 business:business?{name:business.businessName,industry:business.industry,status:business.verificationStatus}:null};
 }
 async sessions(id:string,q:PageDto){
 await this.target(id);
 const rows=await this.authSessions.find({userId:oid(id),revokedAt:null,expiresAt:{$gt:new Date()},...older(q)}).sort({_id:-1}).limit(q.limit+1);
 return page(rows,q.limit,r=>({id:String(r._id),expiresAt:r.expiresAt}));
 }
 async change(actor:string,id:string,reason:string,status?:'active'|'suspended'){
 if(actor===id)throw new ConflictException('Use your own account session controls');
 return this.db.transaction(async session=>{
 const user=await this.users.findOne({_id:oid(id),role:{$in:[UserRole.Member,UserRole.Admin]},status:{$in:[UserStatus.Active,UserStatus.Suspended]}}).session(session);
 if(!user)throw new NotFoundException('Active or suspended member/admin required. Super admins are protected.');
 if(status && user.status===status)return {id,status:user.status,changed:false};
 if(status)user.status=status==='active'?UserStatus.Active:UserStatus.Suspended;
 await user.save({session});
 await this.authSessions.updateMany({userId:user._id,revokedAt:null},{$set:{revokedAt:new Date()}},{session});
 await this.logs.create([{actorId:oid(actor),targetId:user._id,subjectId:user._id,reason:reason.trim(),
 action:status==='active'?AdminAuditAction.AccountRestored:status==='suspended'?AdminAuditAction.AccountSuspended:AdminAuditAction.SessionsRevoked}],{session});
 return {id,status:user.status,changed:true};
 });
 }
}

