import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,existsSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {workflow,verifiedUrl,accountList} from '../tools/install-core.mjs';
import {start} from '../tools/start.mjs';
import {configFor} from '../tools/cloud.mjs';
const id='7'.repeat(32),user=(chosen=id)=>JSON.stringify({loggedIn:true,authType:'OAuth Token',accounts:[{id:chosen,name:'연습 전용'}]});
const password=randomUUID(),profile={action:'review',label:'테스트학원',code:'MOCK',password,repeat:password};
const publish={action:'install',saved:true,free:true,publish:true};
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'onda-test-'));
 const fake={published:0,success:true,sub:'myschool',async prepare(){},async login(){return user()},async identity(){return user()},async address(){return this.sub},async check(target,boot){
  assert(!JSON.stringify(boot).includes(password));assert.equal(boot.login,'director');
  const settings=configFor(target);assert.deepEqual(settings.migrations[0].new_sqlite_classes,['SchoolLedger']);assert(!('d1_databases' in settings));
  this.marker=boot.marker
 },async deploy(){this.published++},async verify(url,name,marker){assert.equal(marker,this.marker);assert.equal(verifiedUrl(name,url),url);return this.success},async close(){},async missing(){return false}};
 const w=workflow('.',fake,dir);
 t.after(async()=>{await w.close();rmSync(dir,{recursive:true,force:true})});
 return {dir,fake,w}
}
async function begin(w){for(const action of ['online','login'])await w.command({action});await w.command(profile);assert.equal(w.status().stage,'review')}
test('One deployment after explicit consent, journal excludes credentials, opening a second time is read-only',async t=>{
 const {w,dir,fake}=fixture(t);await begin(w);
 const key=w.status().key;assert(key.length>40);
 for(const flag of ['free','publish','saved']){await w.command({...publish,[flag]:false});assert.equal(fake.published,0);assert.equal(w.status().stage,'review')}
 await Promise.all([w.command(publish),w.command(publish)]);assert.equal(fake.published,1);assert.equal(w.status().stage,'complete');
 const receipt=readFileSync(join(dir,'cloud.json'),'utf8');
 assert(!receipt.includes(key)&&!receipt.includes(password)&&!receipt.includes('hash')&&!w.status().key);
 const w2=workflow('.',fake,dir);await w2.command({action:'online'});assert.equal(w2.status().url,w.status().url);assert.equal(fake.published,1);await w2.close()
});
test('Wrong account and domain changes block publication',async t=>{
 const {w,dir,fake}=fixture(t);
 await begin(w);fake.identity=async()=>user('f'.repeat(32));await w.command(publish);assert.equal(w.status().stage,'connect');assert(!existsSync(join(dir,'cloud.json')));assert.equal(fake.published,0);
 fake.identity=async()=>user();await w.command({action:'login'});await w.command(profile);fake.sub='another';await w.command(publish);assert.equal(fake.published,0);
 assert(!verifiedUrl('onda-'+'a'.repeat(20),'https://onda-'+'a'.repeat(20)+'.x.workers.dev.example.org'));assert.throws(()=>accountList('{"loggedIn":false}'))
});
test('Incomplete installation stays pending, refuses silent replacement, verifies once reachable',async t=>{
 const {w,fake}=fixture(t);await begin(w);fake.success=false;await w.command(publish);
 assert.equal(w.status().stage,'pending');await w.command({action:'retry'});assert.equal(w.status().stage,'pending');
 fake.success=true;await w.command({action:'verify'});assert.equal(w.status().stage,'complete');assert.equal(fake.published,1)
});
test('Local setup origin and token required. Blank classroom persists after restart without online requests',async t=>{
 const {dir,w,fake}=fixture(t);
 const server=await start(process.cwd(),fake,dir);const u=new URL(server.url);
 try{
  const headers={'Content-Type':'application/json',Origin:u.origin,Authorization:'Bearer '+u.hash.slice(1)};
  const post=(h)=>fetch(u.origin+'/install',{method:'POST',headers:h,body:JSON.stringify({action:'status'})});
  assert.equal((await post({...headers,Origin:'https://test.invalid'})).status,403);
  assert.equal((await post({...headers,Authorization:'Bearer wrong'})).status,403);assert.equal((await post(headers)).status,200)
 }finally{await server.close()}
 for(const x of [{action:'local'},profile,{...publish,free:false,publish:false}])await w.command(x);
 assert.equal(w.status().stage,'complete');assert.equal(fake.published,0);
 const request=async origin=>{
  const url=origin+'/api/book',headers={'Content-Type':'application/json','X-Rollbook':'1',Origin:origin};
  const send=(action,h=headers,params={})=>fetch(url,{method:'POST',headers:h,body:JSON.stringify({action,...params})});
  assert.equal((await send('read')).status,401);assert.equal((await send('read',{...headers,Origin:'https://test.invalid'})).status,403);
  const auth=await send('login',headers,{code:profile.code,login:'director',password});assert.equal(auth.status,200);
  const cookie=auth.headers.get('set-cookie').split(';')[0];
  const data=await (await send('read',{...headers,cookie})).json();assert.equal(data.role,'director');assert.equal(data.book.db.length,0);assert.equal(data.school,profile.label);
  assert.equal((await fetch(origin+'/academy.sqlite')).status,404)
 };
 await request(w.status().url);await w.close();
 const w2=workflow('.',fake,dir);try{await w2.command({action:'local'});assert.equal(w2.status().stage,'complete');await request(w2.status().url)}finally{await w2.close()}
});


import vm from 'node:vm';
import {apiKit} from './kit.mjs';
import {ownerSpec,setup} from '../tools/owner.mjs';

test('New installations generate a code internally, validate six characters and reuse the same local book',async t=>{
 const {dir,fake,w}=fixture(t);
 await w.command({action:'local'});
 const form={action:'review',label:'연습학원',password:'연습중123',repeat:'연습중123'};
 for(const p of ['12345',' 12345 ','🇰🇷12','     ']){
  await w.command({...form,password:p,repeat:p});
  assert.equal(w.status().stage,'profile');assert.match(w.status().error,/6자/);
 }
 await w.command(form);assert.equal(w.status().stage,'review');
 const key=w.status().key;
 await w.command({action:'install',saved:true});assert.equal(w.status().stage,'complete');
 async function verify(url,pw){
  const r=await fetch(url+'/api/book',{method:'POST',headers:{Origin:url,'Content-Type':'application/json','X-Rollbook':'1'},body:JSON.stringify({action:'login',login:'director',password:pw})});
  assert.equal(r.status,200)
 }
 await verify(w.status().url,form.password);
 await w.close();
 const again=workflow('.',fake,dir);
 try{
  await again.command({action:'local'});
  await verify(again.status().url,form.password);
 }finally{await again.close()}
 assert.ok(key);assert.equal(fake.published,0);
});
test('Online wizard prepares a single-academy install without asking for a code',async t=>{
 const {w,fake}=fixture(t);
 for(const action of ['online','login'])await w.command({action});
 await w.command({action:'review',label:'연습원',password:'가나다123',repeat:'가나다123'});
 assert.equal(w.status().stage,'review');assert.match(w.status().code,/^[0-9]{6}$/);
 await w.command(publish);assert.equal(w.status().stage,'complete');assert.equal(fake.published,1);
});
test('Owner, teacher, reset and recovery accept six characters. Wrong academy and ambiguous databases fail closed',async t=>{
 const x=apiKit();t.after(()=>x.sql.close());
 const enter=async(login,password,expected=200,extra={})=>{
  const c=x.client(); await c('login',{login,password,...extra},expected);
  if(expected===200)await c('read');
  return c;
 };
 const owner=await enter('director',x.owner.pass);
 await enter('director',x.owner.pass,401,{code:'OTHER'});
 await enter('director','incorrect',401);
 const staff={login:'teacher',mask:1,label:'영어 선생님',password:'시작1234'};
 await owner('issue',{...staff,password:'12345'},422);await owner('issue',staff);
 const teacher=await enter(staff.login,staff.password);
 assert.equal((await teacher('read')).mask,1);await teacher('team',{},403);
 await teacher('self',{current:staff.password,password:'12345'},422);
 await teacher('self',{current:staff.password,password:'변경2345'});
 await enter('teacher','변경2345');
 const target=(await owner('team')).staff[0].id;
 await owner('reset',{target,password:'abc12'},422);
 await owner('reset',{target,password:'새암호123'});
 await teacher('read',{},401);await enter('teacher','새암호123');
 await owner('self',{current:x.owner.pass,password:'원장1234'});
 await enter('director','원장1234');
 const {key,boot}=ownerSpec({label:'연습',code:'MOCK',password:'123abc',repeat:'123abc'});
 const member=x.sql.prepare("SELECT id FROM members WHERE role='director'").get().id;
 x.sql.prepare('INSERT INTO onda_install(marker,owner,recovery) VALUES(?,?,?)').run(boot.marker,member,boot.recovery);
 const recover=x.client();
 await recover('recoverOwner',{recovery:key,password:'abc12'},422);
 await recover('recoverOwner',{recovery:key,password:'복구3456'});
 await enter('director','복구3456');await enter('director','원장1234',401);
 const other=setup('두 번째 학원','BOOK2');x.sql.exec(other.sql);
 await enter('director','복구3456',401)
});
test('Backup password form enforces minimum length, checks repeats and opens existing ONDA1 backups',async()=>{
 let submit,notice='',download,preview,html;
 const fields={};
 const button={isConnected:true};
 const archive={label:'시험학원',rows:[],created:Date.now()};
 const ctx=vm.createContext({
  TextEncoder,TextDecoder,Blob,crypto,account:{rev:0},
  show(title,markup,fn){submit=fn;html=markup},
  $:id=>fields[id]??={value:''},modal:{querySelector:()=>button,open:true,close(){}},
  URL:{createObjectURL(file){download=file;return 'blob:mock'}},document:{createElement:()=>({click(){}})},
  setTimeout(){},toast(){},error(e){notice=e},esc:s=>s,
  async rpc(action,body){if(action==='backup')return archive;assert.equal(action,'restore');preview=body.archive;return {label:preview.label,created:preview.created,rows:0,rev:0}}
 });
 vm.runInContext(readFileSync('public/independent.js','utf8'),ctx);
 const form=async(p,r=p,file=null)=>{
  ctx.archiveForm(!!file);assert.match(html,/id="arcPassword" type="password" minlength="6"/);
  fields['#arcPassword']={value:p};fields['#arcConfirm']={value:r};fields['#arcFile']={files:[file]};
  preview=null;notice='';await submit()
 };
 await form('12345');assert.match(notice,/6자/);assert.equal(download,undefined);
 await form('abcdef','abcdeg');assert.match(notice,/달라요/);assert.equal(download,undefined);
 for(const pass of ['가방1234','longer-old-backup-phrase']){
  await form(pass);assert.ok(download);
  assert.equal(new TextDecoder().decode((await download.arrayBuffer()).slice(0,5)),'ONDA1');
  await form('wrong1','',download);assert.match(notice,/다르거나/);assert.equal(preview,null);
  await form(pass,'',download);assert.equal(JSON.stringify(preview),JSON.stringify(archive))
 }
});
