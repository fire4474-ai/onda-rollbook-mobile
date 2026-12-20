import {authorize,exchange,explain,fail,random,revoke,sendBackup,dayOf,b64,bytes64,hash} from './drive-api.ts';
import type {Link,Start,Vault} from './drive-api.ts';
type Seal={salt:string;key:string};
type Active={link:Link;vault:Vault;seal:Seal;verified:number;error:string;attempt:number;tries:number};
type State={active?:Active;pending?:{until:number;session:string;start:Start;link?:Link}};
type Row={school:string;payload:string;lease:number;ticket:string};
type Snapshot=()=>Promise<unknown>;
const enc=new TextEncoder();
const day=86400000,minute=60000;
export const schema='CREATE TABLE IF NOT EXISTS onda_drive (school TEXT PRIMARY KEY, payload TEXT NOT NULL, lease INTEGER NOT NULL, ticket TEXT NOT NULL)';
const date=()=>Date.now();
const isDue=(a:Active,now:number)=>dayOf(now-10*minute)>dayOf(a.verified)||!!a.error;
async function storeKey(secret:string,school:string){
 if(!secret||secret.length<32)fail('설치 정보가 없어 자동 백업을 설정할 수 없어요.');
 const raw=await hash(enc.encode('ONDA/Drive/v1\n'+school+'\n'+secret));
 return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])
}
async function open(key:CryptoKey,value:string):Promise<State>{
 if(!value)return {};
 const a=bytes64(value);
 try{return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},key,a.slice(12))))}
 catch{return fail('연결 정보를 읽을 수 없어요. 설치 키 변경 여부를 확인해 주세요.')}
}
async function seal(key:CryptoKey,state:State){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const buf=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(state)));
 const bytes=new Uint8Array(12+buf.byteLength);bytes.set(iv);bytes.set(new Uint8Array(buf),12);
 return b64(bytes)
}
// Compatible with ONDA1. The original passphrase stays on the owner's device.
// The derived key is unique to this configuration. A new 96-bit IV is used per file.
async function encrypted(s:Seal,make:Snapshot){
 const plain=enc.encode(JSON.stringify(await make()));
 if(plain.byteLength>11998000)fail('복원 가능한 크기를 넘었어요. 출석부 기록은 그대로 보존됩니다.');
 const key=await crypto.subtle.importKey('raw',bytes64(s.key),'AES-GCM',false,['encrypt']);
 const iv=crypto.getRandomValues(new Uint8Array(12)),prefix=enc.encode('ONDA1');
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:prefix},key,plain);
 const out=new Uint8Array(33+cipher.byteLength);
 out.set(prefix);out.set(bytes64(s.salt),5);out.set(iv,21);out.set(new Uint8Array(cipher),33);
 return out
}
async function readRow(db:D1Database,school:string){
 return db.prepare('SELECT * FROM onda_drive WHERE school=?').bind(school).first<Row>()
}
function summary(state:State,session:string,busy=false){
 const a=state.active,p=state.pending;
 const ready=p&&p.session===session&&p.until>date()?p.link:undefined;
 return {enabled:!!a,email:a?.link.email||'',folder:a?.vault.folder||'',last:a?.verified||0,
  warning:a?.error||(!busy&&a&&(!a.verified||date()-a.verified>26*3600000)?'최근 자동 백업을 확인해 주세요.':''),
  count:a?.vault.files.length||0,busy,review:ready?.email||'',reviewId:ready?p?.start.state:undefined}
}
async function run(a:Active,make:Snapshot,save:()=>Promise<void>){
 const now=date();
 a.tries=dayOf(a.attempt)===dayOf(now)?a.tries+1:1;
 a.attempt=now;
 try{
  await sendBackup(a.link,a.vault,now,()=>encrypted(a.seal,make),save,()=>{a.verified=now;a.error=''});
  a.error=''
 }catch(e){a.error=explain(e)}
 await save()
}
async function change(db:D1Database,school:string,secret:string,work:(s:State,save:()=>Promise<void>)=>Promise<unknown>){
 const key=await storeKey(secret,school),ticket=random();
 await db.prepare("INSERT OR IGNORE INTO onda_drive(school,payload,lease,ticket) VALUES(?,'',0,'')").bind(school).run();
 const claim=await db.prepare('UPDATE onda_drive SET ticket=?,lease=? WHERE school=? AND lease<=?').bind(ticket,date()+3*minute,school,date()).run();
 if(!claim.meta.changes)return fail('백업 작업이 진행 중이에요. 잠시 후 확인하세요.');
 try{
  const r=await readRow(db,school);
  if(!r||r.ticket!==ticket)return fail('다시 시도하세요.');
  const s=await open(key,r.payload);
  const save=async()=>{
   const payload=await seal(key,s);
   const result=await db.prepare('UPDATE onda_drive SET payload=?,lease=? WHERE school=? AND ticket=?').bind(payload,date()+3*minute,school,ticket).run();
   if(!result.meta.changes)fail('다른 작업이 진행 중이에요.')
  };
  if(s.pending&&s.pending.until<=date()){delete s.pending;await save()}
  return await work(s,save)
 }finally{await db.prepare("UPDATE onda_drive SET lease=0,ticket='' WHERE school=? AND ticket=?").bind(school,ticket).run()}
}
export async function driveRequest(db:D1Database,school:string,secret:string,session:string,origin:string,b:Record<string,unknown>,make:Snapshot){
 const action=b.action;
 if(action==='driveStatus'){
  const r=await readRow(db,school);
  return summary(r?await open(await storeKey(secret,school),r.payload):{},session,!!r&&r.lease>date())
 }
 return change(db,school,secret,async(s,save)=>{
  const p=s.pending;
  if(action==='driveBegin'){
   const client=String(b.client||''),secret=String(b.secret||'');
   if(!/^[\w-]{4,200}\.apps\.googleusercontent\.com$/.test(client)||!/^[\w-]{8,250}$/.test(secret)||b.free!==true)
    return fail('학원 전용 구글 연결 파일과 무료 설정을 확인하세요.');
   if(!origin.startsWith('https://')&&!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))return fail('학원 출석부 주소를 확인하세요.');
   const start={client,secret,state:'onda-'+random(),verifier:random(),redirect:origin+'/'};
   s.pending={start,session,until:date()+15*minute};await save();
   return {url:await authorize(start)}
  }
  if(action==='driveFinish'){
   if(!p||p.session!==session||p.link||p.start.state!==b.state||typeof b.code!=='string'||!b.code||b.code.length>4096)
    return fail('연결 요청이 만료됐어요. 같은 브라우저에서 다시 진행하세요.');
   delete s.pending;await save();
   const link=await exchange(p.start,b.code);
   if(s.active&&(s.active.link.owner!==link.owner||s.active.link.client!==link.client))
    return fail('현재 연결된 구글 계정과 프로젝트를 사용하세요. 변경하려면 먼저 연결을 해제하세요.');
   s.pending={...p,link,until:date()+15*minute};await save()
  }else if(action==='driveEnable'){
   if(!p?.link||p.session!==session||p.start.state!==b.reviewId||b.consent!==true)return fail('연결할 계정을 다시 확인해 주세요.');
   if(s.active)s.active.link=p.link;
   else{
    const salt=String(b.salt||''),key=String(b.key||'');
    if(!/^[A-Za-z0-9+/]{22}==$/.test(salt)||!/^[A-Za-z0-9+/]{43}=$/.test(key))return fail('파일 비밀번호를 다시 설정해 주세요.');
    s.active={link:p.link,seal:{salt,key},vault:{tag:random(),folder:'',files:[]},verified:0,attempt:0,tries:0,error:''}
   }
   delete s.pending;await save();await run(s.active,make,save)
  }else if(action==='driveRetry'){
   if(!s.active)return fail('먼저 계정을 연결하세요.');
   if(!s.active.error&&s.active.verified&&dayOf(s.active.verified)===dayOf(date()))return summary(s,session);
   if(date()-s.active.attempt<minute)return fail('마지막 시도에서 1분 뒤에 다시 시도하세요.');
   await run(s.active,make,save)
  }else if(action==='driveCancel'){
   if(p?.session===session){delete s.pending;await save()}
  }else if(action==='driveDisconnect'&&b.confirm===true){
   const link=s.active?.link;delete s.active;delete s.pending;await save();
   let revoked=false;
   if(link)try{revoked=await revoke(link)}catch{}
   return {...summary(s,session),revoked}
  }else return fail('백업 요청을 다시 확인해 주세요.');
  return summary(s,session)
 })
}
export async function driveTick(db:D1Database,secret:string,make:(school:string)=>Promise<unknown>){
 if(!secret)return false;
 const {results}=await db.prepare("SELECT * FROM onda_drive WHERE payload<>''").all<Row>();
 let retry=false;
 for(const row of results){
  try{
   const view=await open(await storeKey(secret,row.school),row.payload);
   // At most three background attempts on a Korean calendar day.
   const allowed=(a:Active)=>a.tries<3||dayOf(a.attempt)!==dayOf(date());
   const due=(a?:Active)=>a&&allowed(a)&&isDue(a,date())&&(!a.attempt||date()-a.attempt>=14*minute||dayOf(date())!==dayOf(a.attempt));
   if(!due(view.active)&&!(view.pending&&view.pending.until<=date())){
    if(view.active&&allowed(view.active)&&isDue(view.active,date()))retry=true;
    continue
   }
   await change(db,row.school,secret,async(s,save)=>{
    if(s.active&&due(s.active))await run(s.active,()=>make(row.school),save);
    if(s.active?.error&&allowed(s.active))retry=true
   })
  }catch{ /* An unreadable configuration must not create an endless network retry. */ }
 }
 return retry
}
