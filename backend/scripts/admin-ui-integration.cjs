// Run after building the backend and admin panel. Uses disposable MongoDB only.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { createRequire } = require('node:module');
const { MongoMemoryReplSet } = require('mongodb-memory-server-core');
const { NestFactory } = require('@nestjs/core');
const { ValidationPipe } = require('@nestjs/common');
const { getConnectionToken } = require('@nestjs/mongoose');
const { chromium } = createRequire(require('node:path').resolve('../admin-panel/package.json'))('@playwright/test');
async function main(){
 const repl=await MongoMemoryReplSet.create({binary:{version:'8.0.12'},replSet:{count:1}});
 let app,browser;
 try{
 process.env.MONGODB_URI=repl.getUri('admin_ui_test');
 process.env.NODE_ENV='test';
 process.env.AUTH_ACCESS_TOKEN_SECRET=crypto.randomBytes(40).toString('hex');
 const {AppModule}=require('../dist/app.module');
 app=await NestFactory.create(AppModule,{logger:['error'],abortOnError:false});
 app.setGlobalPrefix('api/v1');
 app.enableCors({origin:true,credentials:true,exposedHeaders:['X-CSRF-Token']});
 app.useGlobalPipes(new ValidationPipe({transform:true,whitelist:true,forbidNonWhitelisted:true}));
 await app.listen(0,'127.0.0.1');
 const db=app.get(getConnectionToken());
 assert.equal(db.name,'admin_ui_test');
 await Promise.all(Object.values(db.models).map(m=>m.init()));
 const password=crypto.randomBytes(18).toString('hex'), salt=crypto.randomBytes(16);
 const hash=crypto.scryptSync(password,salt,64,{N:32768,r:8,p:1,maxmem:67108864});
 const passwordHash=['scrypt',32768,8,1,salt.toString('base64url'),hash.toString('base64url')].join('$');
 const owner=await db.model('User').create({email:'owner@example.org',role:'super_admin',status:'active',passwordHash});
 await db.model('User').create({email:'staff@example.org',role:'admin',status:'active',passwordHash});
 const member=await db.model('User').create({email:'member@example.org',role:'member',status:'active',passwordHash});
 await db.model('MemberProfile').create({userId:member._id,fullName:'Sample Member',displayName:'Sample Member'});
 const {Types}=require('mongoose');
 const reviewId=new Types.ObjectId();
 await db.model('BusinessProfile').create({userId:member._id,businessName:'Sample Studio',businessType:'service_based',industry:'Design',description:'Local design services',website:'https://example.org',verificationStatus:'pending',reviewId,reviewSubmittedAt:new Date()});
 await db.model('PilotCampaign').create({owner:member._id,draft:new Types.ObjectId(),clientId:crypto.randomUUID(),title:'Sample campaign',copy:'Design for local businesses',url:'https://example.org',startsAt:new Date(Date.now()-1000),endsAt:new Date(Date.now()+86400000),open:true,status:'pending'});
 await db.model('DeletionRequest').create({owner:member._id,reason:'Please remove this test account'});
 browser=await chromium.launch({channel:'chrome',headless:true});
 const context=await browser.newContext({viewport:{width:1280,height:900}});
 // Keep the production bundle API URL, forwarding only its API requests to the isolated server.
 await context.route('**/api/v1/**',async route=>{
 const u=new URL(route.request().url());
 const response=await route.fetch({url:'http://127.0.0.1:'+app.getHttpServer().address().port+u.pathname+u.search});
 await route.fulfill({response});
 });
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const base=process.env.ADMIN_UI_URL||'http://localhost:3403';
 await page.goto(base);
 await page.getByLabel('Admin email',{exact:true}).fill(owner.email);
 await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await page.getByRole('link',{name:'Staff access',exact:true}).waitFor();
 console.log('Signed in to isolated admin panel');
 for(const section of ['Overview','Members','Businesses','Messaging','Posts','Reviews','Memberships','Ad drafts','Content review','Activity log']){
  await page.getByRole('link',{name:section,exact:true}).click();
  await page.getByRole('heading',{level:1}).waitFor();
 }
 async function section(name){await page.getByRole('link',{name,exact:true}).click();}
 async function confirm(label){await page.getByRole('button',{name:label,exact:true}).click();const dialog=page.getByRole('dialog');const input=dialog.getByLabel('Reason for this action');if(await input.count())await input.fill('Reviewed in isolated UI test');await dialog.getByRole('button',{name:'Confirm '+label.toLowerCase(),exact:true}).click();await dialog.waitFor({state:'hidden'});}
 await section('Verification');
 await page.getByText('Sample Studio',{exact:true}).waitFor();
 await confirm('Approve profile');
 assert.equal((await db.model('BusinessProfile').findOne({userId:member._id})).verificationStatus,'verified');
 console.log('Profile approval passed');
 await section('Campaigns');
 await page.getByText('Sample campaign',{exact:true}).waitFor();
 await confirm('Approve campaign');
 await page.getByRole('button',{name:'Pause campaign',exact:true}).waitFor();
 await page.screenshot({path:require('node:path').join(require('node:os').tmpdir(),'hbn-admin-campaigns.png'),fullPage:true});
 await confirm('Pause campaign');
 await page.getByRole('button',{name:'Resume campaign',exact:true}).waitFor();
 await confirm('Resume campaign');
 console.log('Campaign moderation passed');
 await section('Members');
 await page.getByRole('button',{name:'View member',exact:true}).click();
 await page.getByRole('button',{name:'Suspend account',exact:true}).waitFor();
 await confirm('Suspend account');
 await page.getByRole('button',{name:'Restore account',exact:true}).waitFor();
 await confirm('Restore account');
 await page.getByRole('button',{name:'Revoke sessions',exact:true}).waitFor();
 await confirm('Revoke sessions');
 assert.equal((await db.model('User').findById(member._id)).status,'active');
 console.log('Member access controls passed');
 await section('Staff access');
 await page.getByText('staff@example.org',{exact:true}).waitFor();
 await section('Deletion requests');
 await page.getByText('Please remove this test account',{exact:true}).waitFor();
 // Refresh must preserve authentication.
 await page.reload();
 await page.getByRole('heading',{name:'Deletion requests',exact:true}).waitFor();
 for(const width of [320,390,768,1280]){
  await page.setViewportSize({width,height:900});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow at '+width);
  if(width===390)await page.screenshot({path:require('node:path').join(require('node:os').tmpdir(),'hbn-admin-mobile.png'),fullPage:true});
 }
 await page.setViewportSize({width:1280,height:900});
 await confirm('Delete member');
 assert.equal((await db.model('User').findById(member._id)).status,'deleted');
 await section('Activity log');
 await page.getByText('Account suspended',{exact:true}).waitFor();
 assert.deepEqual(errors,[]);
 await context.clearCookies();
 await page.reload();
 await page.getByLabel('Admin email',{exact:true}).fill('staff@example.org');
 await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await page.getByRole('link',{name:'Members',exact:true}).waitFor();
 assert.equal(await page.getByRole('link',{name:'Staff access',exact:true}).count(),0);
 assert.equal(await page.getByRole('link',{name:'Campaigns',exact:true}).count(),0);
 console.log('Admin UI real API checks passed: profile approval, campaigns, access, sessions, deletion, audit, reload and responsive widths');
 await context.close();
 }finally{if(browser)await browser.close();if(app)await app.close();await repl.stop();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
