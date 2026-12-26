// Wrangler is launched only on the operator's PC. A separate profile is used
// for this OAuth session. No password or API token is requested by the wizard.
import {spawn} from 'node:child_process';
import {dirname,join,resolve} from 'node:path';
import {tmpdir,homedir} from 'node:os';
import {copyFileSync,existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import {verifiedUrl} from './install-core.mjs';

function npmEntry(){
 const nodeDir=dirname(process.execPath);
 const dirs=[join(nodeDir,'node_modules'),resolve(nodeDir,'../lib/node_modules'),resolve(nodeDir,'../share/nodejs')];
 for(const dir of dirs){
  const cli=join(dir,'npm/bin/npm-cli.js');
  if(existsSync(cli))return cli
 }
 throw Error('Node.js 24와 npm을 확인해 주세요.')
}
export function childSettings(home){
 const env={};
 for(const [k,v] of Object.entries(process.env)){
  if(/^(PATH|PATHEXT|WINDIR|SYSTEMROOT|COMSPEC|SYSTEMDRIVE|LANG|LC_ALL|TEMP|TMP|TMPDIR|PROGRAMFILES|PROGRAMFILES\(X86\)|DISPLAY|WAYLAND_DISPLAY|XDG_RUNTIME_DIR|DBUS_SESSION_BUS_ADDRESS|USER|LOGNAME|HTTPS?_PROXY|NO_PROXY|NODE_EXTRA_CA_CERTS|NODE_USE_ENV_PROXY)$/i.test(k))env[k]=v
 }
 return {...env,HOME:home,USERPROFILE:home,APPDATA:home,LOCALAPPDATA:home,XDG_CONFIG_HOME:home,XDG_CACHE_HOME:home,CI:'true',WRANGLER_SEND_METRICS:'false',CLOUDFLARE_CF_FETCH_ENABLED:'false',CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV:'false',WRANGLER_LOG_PATH:join(home,'logs'),NO_COLOR:'1'}
}
function execute(cwd,env,args,timeout=180000){
 return new Promise((ok,no)=>{
  const p=spawn(process.execPath,args,{cwd,env,windowsHide:true,stdio:['ignore','pipe','ignore'],timeout});
  let body='';
  p.stdout.setEncoding('utf8');
  p.stdout.on('data',s=>{if(body.length<2e6)body+=s});
  p.once('error',()=>no(Error('start')));
  p.once('close',c=>c===0?ok(body):no(Error('wrangler')))
 })
}
const assetNames=new Set(['school-calendar-ivory.jpg','drive-backup.js','drive-backup.css','first-run.js','first-run.css','classrooms.css','classrooms.js','memo-navigation.js','today-board.css','today-board.js','makeup-search.js','teacher-messages.js','weekly-view.js','week-mail.css','calendar-check.js','calendar-check.css','book-navigation.js','book-print.js','book-print.css','lesson-audit.js','lesson-audit.css','month-calendar.js','month-calendar.css','reviews.js','reviews.css','independent.js','alerts.js','app.js','camps.css','camps.js','courses.css','courses.js','favicon.svg','index.html','kr-holidays.js','lesson-counts.js','lesson-updates.js','memo-actions.js','memo.js','parent-calendar.css','parent-calendar.html','parent-calendar.js','rollbook-icon-180.png','rollbook-icon-192.png','rollbook-icon-512.png','rollbook-icon-mask.png','rollbook-install.js','rollbook-sw.js','rollbook.webmanifest','schedule.js','staff.js','style.css','sync.js','timetable.js','video-timetable.css','video-timetable.js','views.js']);
// Only explicitly named assets and the compiled Worker may be uploaded.
export function stageAssets(root,dir){
 for(const folder of ['dist','public'])mkdirSync(join(dir,folder));
 for(const name of ['dist/worker.mjs',...[...assetNames].map(n=>'public/'+n),'package.json','package-lock.json']){
  const src=join(root,name);
  if(!lstatSync(src).isFile())throw Error('package');
  copyFileSync(src,join(dir,name))
 }
}
export function configFor(t){
 return {name:t.name,account_id:t.account,main:'dist/worker.mjs',compatibility_date:'2026-05-01',workers_dev:true,preview_urls:false,
  assets:{directory:'./public',binding:'ASSETS',html_handling:'none',run_worker_first:['/','/index.html','/parent-calendar','/parent-calendar.html','/rollbook.webmanifest','/onda-rollbook-share-v1.jpg','/api/*']},
  durable_objects:{bindings:[{name:'LEDGER',class_name:'SchoolLedger'}]},
  migrations:[{tag:'v1',new_sqlite_classes:['SchoolLedger']}],observability:{enabled:false}};
}
export function adapter(root){
 let dir,env,logged=false;
 const write=(t,id)=>writeFileSync(join(dir,'wrangler.json'),JSON.stringify(configFor(t,id),null,2)+'\n',{mode:0o600});
 const wr=(args,t)=>execute(dir,t?{...env,CLOUDFLARE_ACCOUNT_ID:t.account}:env,['node_modules/wrangler/bin/wrangler.js',...args]);
 const identity=()=>wr(['whoami','--json']);
 const erase=()=>{if(dir){rmSync(dir,{recursive:true,force:true,maxRetries:3});dir=null}};
 return {
  async prepare(){
   if(dir)erase();
   dir=mkdtempSync(join(tmpdir(),'onda-installer-'));
   const home=join(dir,'session');
   mkdirSync(join(home,'.wrangler'),{recursive:true,mode:0o700});
   env=childSettings(home);
   stageAssets(root,dir);
   const cache=process.platform==='win32'?join(process.env.LOCALAPPDATA||home,'npm-cache'):join(homedir(),'.npm');
   await execute(dir,env,[npmEntry(),'ci','--ignore-scripts','--no-audit','--no-fund','--include=dev','--prefer-offline','--cache',cache,'--registry=https://registry.npmjs.org','--fetch-retries=1','--fetch-timeout=30000'],300000);
  },
  async login(){
   await wr(['login','--scopes','account:read','user:read','workers_scripts:write']);
   logged=true;
   return identity()
  },
  identity,
  async missing(t){
   if(!/^[0-9a-f]{32}$/.test(t.account)||!verifiedUrl(t.name,t.url))return false;
   const auth=JSON.parse(await wr(['auth','token','--json']));
   if(auth.type!=='oauth'||!auth.token)throw Error('oauth');
   const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+t.account+'/workers/scripts/'+t.name+'/settings',{headers:{Authorization:'Bearer '+auth.token},redirect:'error',signal:AbortSignal.timeout(15000)});
   if(r.status!==404)return false;
   const reply=await r.json();
   return reply.success===false&&reply.errors?.some(x=>x.code===10007)===true
  },
  async address(account){
   if(!/^[0-9a-f]{32}$/.test(account))throw Error('account');
   const auth=JSON.parse(await wr(['auth','token','--json']));
   if(auth.type!=='oauth'||!auth.token)throw Error('oauth');
   const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+account+'/workers/subdomain',{headers:{Authorization:'Bearer '+auth.token},redirect:'error',signal:AbortSignal.timeout(15000)});
   const result=await r.json();
   if(result?.errors?.some(e=>e.code===10007)||r.ok&&!result?.result?.subdomain)return '';
   const sub=result?.result?.subdomain;
   if(!r.ok||!result.success||!sub||!/^[a-z0-9-]{1,63}$/.test(sub))throw Error('address');
   return sub
  },
  async check(t,boot){
   write(t);
   const p=join(dir,'boot.json');
   writeFileSync(p,JSON.stringify({ONDA_BOOT:JSON.stringify(boot)}),{mode:0o600,flag:'wx'});
   await wr(['deploy','--dry-run','--config','wrangler.json','--secrets-file','boot.json'],t)
  },
  async deploy(t){
   try{return await wr(['deploy','--config','wrangler.json','--secrets-file','boot.json'],t)}
   finally{rmSync(join(dir,'boot.json'),{force:true})}
  },
  async verify(url,name,marker){
   if(!url||verifiedUrl(name,url)!==url)return false;
   for(const delay of [0,2200,4400,6400]){
    await wait(delay);
    try{
     const r=await fetch(url+'/api/status',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});
     if(!r.ok)continue;
     const health=await r.json();
     if(health.version!=='3.3'||health.marker!==marker||!health.ready||!health.alarm)continue;
     const home=await fetch(url+'/',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});
     if(home.ok&&(await home.text()).includes('id="gate"'))return true
    }catch{}
   }
   return false
  },
  async close(){
   try{if(logged&&dir)await wr(['logout'])}finally{logged=false;erase()}
  },erase
 }
}
