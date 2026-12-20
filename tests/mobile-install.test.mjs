import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';

import {randomUUID} from 'node:crypto';
import '../docs/install-code.js';
import {ownerSpec} from '../tools/owner.mjs';
import {generate,today,kst,patch} from './kit.mjs';
const {makeBootstrap,confirmedRepo}=globalThis.ondaInstall;
test('mobile installer validates inputs and only activates the exact GitHub Pages origin',async()=>{
 await assert.rejects(makeBootstrap(' ', 'abcdefgh','abcdefgh'));
 await assert.rejects(makeBootstrap('가상 학원','abcdefgh','different'));
 for(const password of ['abcde',' abcde ','한글다섯자','a'.repeat(129)]){
  await assert.rejects(makeBootstrap('가상 학원',password,password));
  assert.throws(()=>ownerSpec({label:'가상 학원',code:'ABC123',password,repeat:password}));
 }
 const doc=readFileSync('docs/index.html','utf8');
 for(const id of ['password','again'])assert.match(doc,new RegExp('<input id="'+id+'"[^>]*minlength="6"'));
 for(const password of ['abcDEF','1234567','여섯자암호예']){
  assert.equal((await makeBootstrap('가상 학원',password,password)).boot.login,'director');
  assert.equal(ownerSpec({label:'가상 학원',code:'ABC123',password,repeat:password}).boot.login,'director');
 }
 assert.equal(confirmedRepo(new URL('https://test-owner.github.io/onda-rollbook-mobile/')),'https://github.com/test-owner/onda-rollbook-mobile');
 for(const url of ['https://github.io.example.com/myrepo','http://example.github.io/myrepo','https://example.github.io/','file:///tmp/install.html'])assert.equal(confirmedRepo(new URL(url)),null);
 const config=JSON.parse(readFileSync('wrangler.json'));
 assert.equal(config.account_id,undefined);
 assert.deepEqual(config.migrations,[{tag:'v1',new_sqlite_classes:['SchoolLedger']}]);
 assert.equal(config.observability.enabled,false);
 assert.equal(config.vars,undefined);
 assert.deepEqual(config.durable_objects.bindings,[{class_name:'SchoolLedger',name:'LEDGER'}]);
});
function instance(boot,Miniflare){
 return new Miniflare({modules:true,cf:false,script:'Date.now=()=>'+kst(today)+';\n'+readFileSync('dist/worker.mjs','utf8'),compatibilityDate:'2026-05-01',bindings:{ONDA_BOOT:JSON.stringify(boot)},durableObjects:{LEDGER:{className:'SchoolLedger',useSQLite:true}}});
}
function client(mf){
 let cookie='',stamp;
 return async(action,extra={},status=200)=>{
 const res=await mf.dispatchFetch('https://local.test/api/book',{method:'POST',headers:{'x-rollbook':'1','content-type':'application/json',cookie},body:JSON.stringify({action,stamp,...extra})});
 if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0];
 const body=await res.json();assert.equal(res.status,status,action+': '+body.error);if(body.stamp)stamp=body.stamp;return body;
 };
}
test('real local Workers SQLite: phone-created credentials, new-school isolation, attendance, backup and restore',async()=>{
 const p=randomUUID().slice(0,6),q=randomUUID();
 const a=await makeBootstrap('가상 학원 A',p,p),b=await makeBootstrap('가상 학원 B',q,q);
 assert.notEqual(a.boot.hash,b.boot.hash);assert.notEqual(a.boot.marker,b.boot.marker);
 assert(!JSON.stringify(a.boot).includes(p));assert(!JSON.stringify(a.boot).includes(a.recovery.replaceAll('-','')));
 const {Miniflare}=await import('miniflare');
 const ma=instance(a.boot,Miniflare),mb=instance(b.boot,Miniflare);
 try{
  const c=client(ma),d=client(mb),bad=client(mb);
  await bad('read',{},401);
  await c('login',{code:a.boot.code,login:'director',password:p});
  await d('login',{code:b.boot.code,login:'director',password:q});
  assert.equal((await c('read')).book.db.length,0);assert.equal((await d('read')).book.db.length,0);
  const first=await c('read');assert.equal(first.needsSetup,true);const sample=structuredClone(first.book);
  sample.settings=['가상 과목 A','가상 과목 B'].map(name=>({name,limit:0,duration:60,open:780,close:1140}));generate(sample,2);
  await c('restore',{archive:{label:'가상 학원 A',format:'onda-classroom-1',created:Date.now(),data:sample},rev:first.rev,confirm:true});
  const full=await c('read');assert(full.book.db.length>0);
  const before=full.book.db.find(r=>r.sub===0&&!full.book.bookings.some(b=>b.id===r.id));
  await c('save',patch(before,{...before,marks:{...before.marks,[today]:'p'}},full.rev));
  const saved=await c('read');
  assert.equal(saved.book.db.find(r=>r.id===before.id).marks[today],'p');
  assert.equal((await d('read')).book.db.length,0);
  const backup=await c('backup');assert(backup.data.db.length>0);
  assert(!('members' in backup));assert(!('logins' in backup));
  const empty=await d('read');
  await d('restore',{archive:backup,rev:empty.rev,confirm:true});
  const restored=await d('read');
  assert.deepEqual(restored.book.db,saved.book.db);
  assert.deepEqual(restored.book.bookings,saved.book.bookings);
  const newPass=randomUUID(),reset=client(ma);
  await reset('recoverOwner',{recovery:a.recovery,password:newPass});
  await reset('login',{code:a.boot.code,login:'director',password:newPass});
  assert.equal((await reset('read')).book.db.find(r=>r.id===before.id).marks[today],'p');
 }finally{await Promise.all([ma.dispose(),mb.dispose()]);}
});
