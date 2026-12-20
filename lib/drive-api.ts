// Only Google's OAuth and Drive APIs are contacted. Never accept a server URL
// supplied by the browser, a settings file, Drive metadata or a redirect.
export type Client={client:string;secret:string};
export type Link=Client & {refresh:string;email:string;owner:string};
export type FileRecord={id:string;day:string;sha:string;size:number};
export type Vault={folder:string;tag:string;files:FileRecord[];pending?:FileRecord};
export class DriveFailure extends Error{}
export const fail=(message:string):never=>{throw new DriveFailure(message)};
export const explain=(e:unknown)=>e instanceof DriveFailure?e.message:'연결을 확인할 수 없어요. 잠시 후 다시 시도해 주세요.';
const scope='https://www.googleapis.com/auth/drive.file', api='https://www.googleapis.com/drive/v3/';
const enc=new TextEncoder();
export const b64=(a:Uint8Array)=>btoa(Array.from(a,x=>String.fromCharCode(x)).join(''));
export const bytes64=(s:string)=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
const url64=(a:Uint8Array)=>b64(a).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
export const random=()=>url64(crypto.getRandomValues(new Uint8Array(32)));
export const hash=async(x:Uint8Array)=>new Uint8Array(await crypto.subtle.digest('SHA-256',x));
const sha=async(x:Uint8Array)=>Array.from(await hash(x),v=>v.toString(16).padStart(2,'0')).join('');
export type Start=Client & {verifier:string;state:string;redirect:string};
export async function authorize(c:Start){
 const q=new URLSearchParams({client_id:c.client,redirect_uri:c.redirect,response_type:'code',scope,
  access_type:'offline',prompt:'select_account consent',state:c.state,code_challenge_method:'S256',
  code_challenge:url64(await hash(enc.encode(c.verifier)))});
 return 'https://accounts.google.com/o/oauth2/v2/auth?'+q
}
async function request(url:string,init:RequestInit){
 const res=await fetch(url,{...init,redirect:'manual',signal:AbortSignal.timeout(20000)});
 if(res.status>=300&&res.status<400)fail('구글 응답이 완료되지 않았어요. 다시 시도해 주세요.');
 return res
}
async function check(r:Response){
 if(r.ok)return r;
 const reason=await r.text();
 if(r.status===401||reason.includes('invalid_grant'))fail('구글 연결이 만료됐어요. 같은 계정으로 다시 연결해 주세요.');
 if(r.status===400&&reason.includes('invalid_client'))fail('구글 연결 파일을 확인해 주세요.');
 if(r.status===403&&/storageQuotaExceeded|insufficientStorage/.test(reason))fail('드라이브에 남은 용량이 부족해요. 공간을 확보한 후 다시 시도하세요.');
 if(r.status===429||/rateLimitExceeded|quotaExceeded|userRateLimitExceeded/.test(reason))fail('구글 사용 한도에 도달했어요. 유료 전환 없이 나중에 다시 시도하세요.');
 if(r.status===403)fail('Google Drive API 사용 설정과 계정의 파일 권한을 확인해 주세요.');
 if(r.status===404)fail('전용 폴더나 파일을 찾지 못했어요. 드라이브 휴지통을 확인하세요.');
 return fail('구글에서 작업을 완료하지 못했어요. 잠시 후 다시 시도해 주세요.')
}
async function token(c:Client,args:Record<string,string>){
 const body=new URLSearchParams({client_id:c.client,client_secret:c.secret,...args});
 const r=await check(await request('https://oauth2.googleapis.com/token',{method:'POST',body}));
 const t=await r.json<{access_token:string;refresh_token?:string;scope?:string}>();
 if(!t.access_token||(t.scope&&t.scope.trim()!==scope))fail('출석부 전용 구글 프로젝트와 파일 권한을 확인해 주세요.');
 return t
}
async function drive(path:string,key:string,init:RequestInit={}){
 const headers=new Headers(init.headers);
 headers.set('Authorization','Bearer '+key);
 return request(api+path,{...init,headers})
}
export async function exchange(c:Start,code:string):Promise<Link>{
 const t=await token(c,{code,code_verifier:c.verifier,redirect_uri:c.redirect,grant_type:'authorization_code'});
 if(!t.refresh_token)return fail('자동 백업 권한을 받지 못했어요. 계정을 다시 연결하세요.');
 const r=await check(await drive('about?fields=user(emailAddress,permissionId)',t.access_token));
 const {user}=await r.json<{user:{emailAddress:string;permissionId:string}}>();
 if(!user?.permissionId||!user.emailAddress)fail('드라이브 소유자를 확인할 수 없어요.');
 return {client:c.client,secret:c.secret,refresh:t.refresh_token,owner:user.permissionId,email:user.emailAddress}
}
export async function revoke(link:Link){
 const r=await request('https://oauth2.googleapis.com/revoke',{method:'POST',body:new URLSearchParams({token:link.refresh})});
 return r.ok
}
const folderMime='application/vnd.google-apps.folder';
const fileMime='application/octet-stream';
const fileName=(day:string)=>'온다출석부_자동_'+day+'.onda';
const fields='id,name,ownedByMe,shared,trashed,mimeType,appProperties,parents,size,sha256Checksum';
type Metadata={id:string;name:string;ownedByMe:boolean;shared?:boolean;trashed?:boolean;mimeType:string;
 appProperties?:Record<string,string>;parents?:string[];size?:string;sha256Checksum?:string};
const safeId=(x:string)=>/^[\w-]{6,200}$/.test(x);
function matches(f:Metadata,v:Vault,row:FileRecord){
 return f.id===row.id&&f.ownedByMe===true&&f.shared===false&&!f.trashed&&f.mimeType===fileMime&&
  f.parents?.length===1&&f.parents[0]===v.folder&&f.name===fileName(row.day)&&
  f.appProperties?.ondaAuto===v.tag&&f.appProperties?.day===row.day&&
  Number(f.size)===row.size&&f.sha256Checksum===row.sha
}
async function allocate(key:string){
 const r=await check(await drive('files/generateIds?count=1&space=drive&type=files',key));
 const id=(await r.json<{ids:string[]}>()).ids[0];
 if(!id||!safeId(id))fail('새 파일 번호를 확인할 수 없어요.');
 return id
}
async function inspect(key:string,id:string){
 if(!safeId(id))fail('파일 번호를 확인해 주세요.');
 const r=await drive('files/'+id+'?fields='+fields,key);
 if(r.status===404)return null;
 await check(r);
 return {info:await r.json<Metadata>(),etag:r.headers.get('etag')}
}
async function ensureFolder(v:Vault,key:string,save:()=>Promise<void>){
 if(!v.folder){v.folder=await allocate(key);await save()}
 const item=await inspect(key,v.folder);
 const f=item?.info??await (await check(await drive('files?fields='+fields,key,{method:'POST',
  headers:{'Content-Type':'application/json'},body:JSON.stringify({id:v.folder,name:'온다 출석부 자동 백업 · '+v.tag.slice(0,6),
  mimeType:folderMime,appProperties:{ondaFolder:v.tag}})}))).json<Metadata>();
 if(f.id!==v.folder||!f.ownedByMe||f.shared!==false||f.trashed||f.mimeType!==folderMime||f.appProperties?.ondaFolder!==v.tag)
  fail('백업 폴더가 공유되었거나 이동·삭제됐어요. 원장님만 사용할 수 있도록 복구해 주세요.')
}
async function upload(key:string,v:Vault,row:FileRecord,body:Uint8Array){
 const meta={id:row.id,name:fileName(row.day),mimeType:fileMime,parents:[v.folder],appProperties:{ondaAuto:v.tag,day:row.day}};
 const dest='https://www.googleapis.com/upload/drive/v3/files';
 const started=await check(await request(dest+'?uploadType=resumable&fields=id',{method:'POST',headers:{
  Authorization:'Bearer '+key,'Content-Type':'application/json; charset=UTF-8',
  'X-Upload-Content-Type':fileMime,'X-Upload-Content-Length':String(body.byteLength)},body:JSON.stringify(meta)}));
 const location=new URL(started.headers.get('location')||'');
 if(location.origin!=='https://www.googleapis.com'||location.pathname!=='/upload/drive/v3/files'||!location.searchParams.get('upload_id')||location.username||location.password)
  fail('구글 업로드 주소를 확인할 수 없어요.');
 const result=await check(await request(location.href,{method:'PUT',headers:{Authorization:'Bearer '+key,'Content-Type':fileMime},body}));
 if((await result.json<{id:string}>()).id!==row.id)fail('업로드한 파일 번호가 다릅니다.')
}
export function dayOf(ms:number){return new Date(ms+9*3600000).toISOString().slice(0,10)}
// A positive list of generated IDs is authoritative. Never search by name,
// enumerate arbitrary user files, remove a folder, or empty the user's trash.
export async function sendBackup(link:Link,v:Vault,now:number,make:()=>Promise<Uint8Array>,save:()=>Promise<void>,uploaded:()=>void){
 const today=dayOf(now),cut=dayOf(now-29*86400000);
 const t=await token(link,{grant_type:'refresh_token',refresh_token:link.refresh});
 if(t.refresh_token&&t.refresh_token!==link.refresh){link.refresh=t.refresh_token;await save()}
 const key=t.access_token;
 await ensureFolder(v,key,save);
 if(v.pending){
  const prior=await inspect(key,v.pending.id);
  if(prior){
   // An external edit must not indefinitely block future dates. Never
   // promote an unverified upload into the automatic deletion ledger.
   if(matches(prior.info,v,v.pending))v.files.push(v.pending);
   else if(v.pending.day===today)fail('이전 백업을 검증하지 못했어요. 기존 파일을 보존합니다.')
  }
  delete v.pending;await save()
 }
 let row=v.files.find(x=>x.day===today);
 if(!row){
  const body=await make();
  row={day:today,id:await allocate(key),sha:await sha(body),size:body.byteLength};
  v.pending=row;await save();
  await upload(key,v,row,body)
 }
 const verified=await inspect(key,row.id);
 if(!verified||!matches(verified.info,v,row))fail('백업 파일 크기나 내용이 일치하지 않아요. 이전 파일은 그대로 두었어요.');
 if(v.pending){v.files.push(row);delete v.pending}
 uploaded();await save();
 let skip=false,remaining=8;
 for(const old of [...v.files].filter(x=>x.day<cut)){
  if(--remaining<0){skip=true;break}
  const prior=await inspect(key,old.id);
  if(prior){
   if(!matches(prior.info,v,old)){skip=true;continue}
   // Conditional delete of this app's verified immutable snapshot only.
   await save();
   const d=await drive('files/'+old.id,key,{method:'DELETE',headers:prior.etag?{'If-Match':prior.etag}:{}});
   if(d.status!==404)await check(d)
  }
  v.files=v.files.filter(x=>x.id!==old.id);await save()
 }
 if(skip)fail('오늘 백업은 저장됐어요. 변경되었거나 정리가 남은 이전 파일을 확인해 주세요.')
}
