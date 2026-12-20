import {brandedPage,cardPath,legacyCard,manifestPath,type SchoolLink} from './lib/school-link.ts';
import { handleBook,dailyDrive } from './lib/register.ts';
import { cleanDueSchools,retentionStart,retentionStatus } from './lib/retention.ts';
import { publicCalendarHeaders, readParentShare,trimCalendar } from './lib/parent-share.ts';
export {SchoolLedger} from './lib/academy.ts';
type Env={DRIVE_SECRET?:string;LEDGER?:DurableObjectNamespace; DB:D1Database; ASSETS:Fetcher; KASI_HOLIDAY_SERVICE_KEY?:string};
const security={
 'Cache-Control':'private, no-store',
 'X-Content-Type-Options':'nosniff',
 'X-Frame-Options':'DENY',
 'X-Robots-Tag':'noindex,nofollow,noarchive',
 'Referrer-Policy':'no-referrer',
 'Content-Security-Policy':"default-src 'self'; script-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
};
function unavailable(status=404){
 return Response.json(null,{status,headers:publicCalendarHeaders})
}
async function calendar(req:Request,db:D1Database){
 try{
  if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>180)return unavailable();
  const raw=await req.text();
  if(raw.length>180)return unavailable();
  const body=JSON.parse(raw);
  const cal=typeof body?.token==='string'?await readParentShare(db,body.token):null;
  const from=retentionStart();
  if(!cal||cal.year<+from.slice(0,4))return unavailable();
  return Response.json(trimCalendar(cal,from),{headers:publicCalendarHeaders})
 }catch{return unavailable(503)}
}
export default {
 async fetch(req:Request,env:Env):Promise<Response>{
  const url=new URL(req.url),path=url.pathname;
  const read=req.method==='GET'||req.method==='HEAD';
  if(path===cardPath||path===legacyCard){
   if(!read||!env.LEDGER)return unavailable();
   try{
    const ledger=env.LEDGER.get(env.LEDGER.idFromName('school-v1'),{locationHint:'apac'});
    const card=await ledger.fetch(new URL(cardPath,url).href);
    if(!card.ok)return unavailable();
    return req.method==='HEAD'?new Response(null,{headers:card.headers}):card
   }catch{return unavailable(503)}
  }
  if(path.startsWith('/api/')){
   const origin=req.headers.get('origin');
   const status=path==='/api/status'&&req.method==='GET';
   if((!status&&req.method!=='POST')||(origin&&origin!==url.origin)||req.headers.get('sec-fetch-site')==='cross-site')return unavailable(403);
   if(!status&&path!=='/api/book'&&path!=='/api/parent-calendar')return unavailable();
   if(env.LEDGER){
    // Keep the edge request small. The per-installation object does the work.
    const ledger=env.LEDGER.get(env.LEDGER.idFromName('school-v1'),{locationHint:'apac'});
    try{return await ledger.fetch(req)}catch{return Response.json({error:'저장소에 연결하지 못했어요. 잠시 뒤 다시 확인해 주세요.'},{status:503,headers:publicCalendarHeaders})}
   }
   if(!env.DB)return unavailable(503);
   if(path==='/api/book')return handleBook(req,env.DB,env.KASI_HOLIDAY_SERVICE_KEY,env.DRIVE_SECRET);
   if(path==='/api/parent-calendar')return calendar(req,env.DB);
   return unavailable()
  }
  if(!read)return unavailable(405);
  if(env.LEDGER&&(path==='/'||path==='/index.html'||path===manifestPath)){
   const manifest=path===manifestPath;
   const headers={...security,'content-type':manifest?'application/manifest+json; charset=utf-8':'text/html; charset=utf-8'};
   const asset=await env.ASSETS.fetch(new Request(new URL(manifest?manifestPath:'/index.html',url)));
   if(!asset.ok)return unavailable(503);
   if(req.method==='HEAD')return new Response(null,{headers});
   const source=await asset.text();
   try{
    const ledger=env.LEDGER.get(env.LEDGER.idFromName('school-v1'),{locationHint:'apac'});
    const result=await ledger.fetch(new URL('/internal/link',url).href);
    if(result.ok){
     const info=await result.json<SchoolLink>();
     if(manifest){
      const name=info.label+' 출석부';
      return new Response(JSON.stringify({...JSON.parse(source),name,short_name:name}),{headers})
     }
     return new Response(brandedPage(source,url.origin,info),{headers})
    }
   }catch{/* Keep sign-in and its connection error available. */}
   return new Response(source,{headers})
  }
  if(path!=='/'&&path!=='/parent-calendar'&&path!=='/index.html'&&path!=='/parent-calendar.html')return env.ASSETS.fetch(req);
  const asset=await env.ASSETS.fetch(new Request(new URL(path.startsWith('/parent-calendar')?'/parent-calendar.html':'/index.html',url)));
  if(asset.status!==200)return unavailable(503);
  return new Response(req.method==='HEAD'?null:asset.body,{headers:{...security,'content-type':'text/html; charset=utf-8'}})
 },
 async scheduled(_event:ScheduledController,env:Env){
  await cleanDueSchools(env.DB);
  const status=await retentionStatus(env.DB);
  if(!status.ready)throw Error('Maintenance pending');
  if(env.DRIVE_SECRET)await dailyDrive(env.DB,env.DRIVE_SECRET)
 }
};
