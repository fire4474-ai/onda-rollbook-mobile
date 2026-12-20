import {randomBytes,randomInt} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync,mkdirSync,renameSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {ownerSpec} from './owner.mjs';
import {localFile,runLocal} from './local.mjs';

export function verifiedUrl(name,raw){
 if(!/^onda-[a-f0-9]{20}$/.test(name)||typeof raw!=='string')return '';
 return (raw.match(/https:\/\/[a-z0-9.-]+\.workers\.dev(?=\/?(?:\s|$))/gi)||[]).find(x=>x.startsWith('https://'+name+'.')&&/^https:\/\/[a-z0-9-]+\.[a-z0-9-]{1,63}\.workers\.dev$/.test(x))||''
}
export function accountList(raw){
 const info=JSON.parse(raw);
 if(!info.loggedIn||info.authType!=='OAuth Token'||!Array.isArray(info.accounts))throw Error('oauth');
 const accounts=info.accounts.filter(a=>/^[0-9a-f]{32}$/.test(a?.id)&&typeof a.name==='string').map(a=>({id:a.id,name:a.name.slice(0,128)}));
 if(!accounts.length)throw Error('account');
 return accounts
}
export function workflow(root,cloud,base=join(homedir(),'.onda-rollbook')){
 mkdirSync(base,{recursive:true,mode:0o700});
 const journal=join(base,'cloud.json');
 let stage='home',mode='',error='',progress='',accounts=[],account='',sub='',plan,local,active,warning='',done=false;
 const suggested=()=>String(randomInt(100000,1000000));
 let code=suggested();
 const read=()=>{
  if(!existsSync(journal))return null;
  try{
   const t=JSON.parse(readFileSync(journal,'utf8'));
   if(!t.url||verifiedUrl(t.name,t.url)!==t.url||!/^[a-f0-9]{32}$/.test(t.marker)||!/^[a-f0-9]{32}$/.test(t.account)||!/^[A-Z0-9]{3,8}$/.test(t.code))throw Error();
   return t
  }catch{return {invalid:true}}
 };
 const persist=(t,first=false)=>{
  if(first)writeFileSync(journal,JSON.stringify(t),{mode:0o600,flag:'wx'});
  else{
   const tmp=journal+'.'+randomBytes(8).toString('hex');
   writeFileSync(tmp,JSON.stringify(t),{mode:0o600,flag:'wx'});renameSync(tmp,journal)
  }
 };
 const status=()=>{
  const old=read();
  const review=stage==='review'&&!progress&&plan;
  return {stage,mode,progress,error,warning,accounts,account,code,hasLocal:existsSync(localFile(base)),hasOnline:!!old,
   ...(review?{key:plan.key,label:plan.boot.label}:{}),
   ...(active?{label:active.label,code:active.code,url:active.url,name:active.name,account:active.account||account}:{}),
   accountName:accounts.find(a=>a.id===account)?.name}
 };
 const finish=async()=>{
  try{await cloud.close()}catch{warning='설치용 연결 종료를 확인하지 못했어요. Cloudflare에서 Wrangler 연결을 확인해 주세요.'}
 };
 const verify=async t=>{
  active=t;stage='pending';progress='로그인 화면과 전용 저장소를 확인하고 있어요.';
  if(!await cloud.verify(t.url,t.name,t.marker))throw Error('pending');
  if(!t.verified){t.verified=true;persist(t)}
  stage='complete';plan=null;accounts=[]
 };
 const actions={
  async home(){
   if(mode==='cloud')await finish();
   mode='';stage='home';plan=null;accounts=[];account='';active=null;code=suggested()
  },
  async local(){
   if(stage!=='home')return;
   mode='local';
   if(existsSync(localFile(base))){
    progress='이 컴퓨터에 저장한 출석부를 열고 있어요.';
    local??=await runLocal(base);active=local;stage='complete'
   }else stage='profile'
  },
  async online(){
   if(stage!=='home')return;
   mode='cloud';
   const t=read();
   if(t?.invalid)throw Error('journal');
   if(t?.verified){active=t;stage='complete';return}
   if(t)return verify(t);
   stage='connect'
  },
  async login(){
   if(stage!=='connect')return;
   progress='Cloudflare 연결에 필요한 프로그램을 준비하고 있어요. 처음에는 몇 분 걸릴 수 있어요.';
   try{await cloud.prepare()}catch{await finish();throw Error('prepare')}
   progress='새 탭에서 Cloudflare에 로그인하고 허용(Allow)을 눌러 주세요. 끝나면 이 화면으로 돌아오세요.';
   try{accounts=accountList(await cloud.login())}catch{await finish();throw Error('login')}
   account=accounts.length===1?accounts[0].id:'';
   stage='account';
   if(account)await actions.address({account})
  },
  async address(input){
   if(stage!=='account'||!accounts.some(x=>x.id===input.account))throw Error('account');
   account=input.account;
   progress='학원 전용 주소를 만들 준비가 됐는지 확인하고 있어요.';
   try{sub=await cloud.address(account)}catch{throw Error('address')}
   if(sub)stage='profile'
  },
  async review(input){
   if(stage!=='profile')return;
   plan=ownerSpec({...input,code:input.code??code});code=plan.boot.code;stage='review'
  },
  async edit(){
   if(stage!=='review')return;
   plan=null;stage='profile'
  },
  async install(input){
   if(stage!=='review'||!plan)return;
   if(input.saved!==true)throw Error('saved');
   const {boot}=plan;
   if(mode==='local'){
    progress='이 컴퓨터에 새 출석부를 만들고 있어요.';
    local=await runLocal(base,boot);active=local;plan=null;stage='complete';return
   }
   if(mode!=='cloud'||input.free!==true||input.publish!==true)throw Error('consent');
   if(read())throw Error('journal');
   const name='onda-'+randomBytes(10).toString('hex');
   const t={name,account,code,label:boot.label,marker:boot.marker,url:'https://'+name+'.'+sub+'.workers.dev',verified:false};
   if(!verifiedUrl(t.name,t.url))throw Error('address');
   try{
    progress='선택한 계정과 설치 파일을 한 번 더 확인하고 있어요.';
    if(!accountList(await cloud.identity()).some(x=>x.id===account)||await cloud.address(account)!==sub)throw Error('account');
    await cloud.check(t,boot);
    persist(t,true);
    active=t;stage='pending';plan=null;
    progress='원장님 계정에 전용 출석부를 설치하고 있어요.';
    try{await cloud.deploy(t)}catch{/* An interrupted response can still mean a successful deploy. */}
    await verify(t)
   }catch{
    if(stage!=='pending'){stage='connect';plan=null;accounts=[];account='';throw Error('check')}
    throw Error('pending')
   }finally{await finish()}
  },
  async verify(){if(stage==='pending'&&active)await verify(active)},
  async retry(){
   if(stage!=='pending'||!active)return;
   progress='다시 로그인해서 출석부가 이미 설치됐는지 확인해요.';
   const t=read();
   if(!t||t.invalid||t.verified||t.marker!==active.marker)throw Error('journal');
   let retry=false;
   try{
    await cloud.prepare();
    const own=accountList(await cloud.login());
    if(!own.some(a=>a.id===t.account))throw Error('account');
    const address=await cloud.address(t.account);
    if(t.url!=='https://'+t.name+'.'+address+'.workers.dev'||!(await cloud.missing(t))||read()?.marker!==t.marker||read()?.verified)throw Error('present');
    // No remote change. Keep the old local receipt for diagnostics.
    renameSync(journal,join(base,'unconfirmed-'+t.name+'.json'));
    accounts=own;account=t.account;sub=address;active=null;stage='profile';retry=true
   }finally{if(!retry)await finish()}
  }
 };
 const messages={present:'기존 출석부가 없다고 확인할 수 없어 새로 설치하지 않았어요. 설치 목록에서 주소를 확인하세요.',label:'학원 이름을 40자 이내로 적어 주세요.',code:'학원 정보를 준비하지 못했어요. 처음부터 다시 시작해 주세요.',password:'비밀번호를 6자 이상으로 두 번 똑같이 적어 주세요.',saved:'복구 코드를 먼저 보관해 주세요.',consent:'무료 요금제와 로그인 화면 공개를 모두 확인해 주세요.',account:'설치할 학원의 계정을 골라 주세요.',prepare:'연결 프로그램을 준비하지 못했어요. 인터넷 연결과 Node.js 24 설치를 확인해 주세요.',login:'로그인 시간이 지났거나 허용을 확인하지 못했어요. 다시 연결해 주세요.',address:'학원 주소를 확인하지 못했어요. 이메일 인증과 Workers & Pages 설정을 확인해 주세요.',journal:'기존 설치 정보가 있어 새로 설치하지 않았어요. Cloudflare의 Workers & Pages에서 기존 주소를 확인해 주세요.',check:'설치 전 확인을 마치지 못했어요. 인터넷 연결과 계정 권한을 확인하고 다시 연결하세요.',pending:'아직 설치 완료를 확인하지 못했어요. 잠시 뒤 다시 확인하세요. 중복 설치를 막기 위해 같은 주소만 확인해요.'};
 async function command(input){
  if(done||progress||!Object.hasOwn(actions,input?.action))return;
  progress='준비하고 있어요.';error='';
  try{await actions[input.action](input)}
  catch(e){error=(Object.hasOwn(messages,e.message)?messages[e.message]:null)||'출석부를 열지 못했어요. 다른 설치 창이 열려 있다면 닫고 다시 실행해 주세요.'}
  finally{progress=''}
 }
 return {status,command,busy:()=>!!progress,localActive:()=>!!local,close:async()=>{if(done)return;done=true;plan=null;await local?.close();await finish()}}
}
