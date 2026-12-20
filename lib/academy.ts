import {tagSchema,cardSchema,cardVersion,cardPath} from './school-link.ts';
import {retentionStart,cleanDueSchools,retentionStatus} from './retention.ts';
import {schema as driveSchema} from './drive.ts';
import {handleBook,dailyDrive} from './register.ts';
import {readParentShare,trimCalendar,publicCalendarHeaders} from './parent-share.ts';
declare const ONDA_SCHEMA:string;
declare const ONDA_REVIEW_SQL:string;
declare const ONDA_MESSAGE_SQL:string;
type Bootstrap={label:string,code:string,login:string,hash:string,marker:string,recovery:string};
type Secrets={ONDA_BOOT?:string; KASI_HOLIDAY_SERVICE_KEY?:string};

// All SQL is internal to the application. A batch and the revision check
// share a single synchronous transaction in the school's own SQLite file.
export function sqliteAdapter(storage:DurableObjectStorage):D1Database{
 const sql=storage.sql;
 function prepare(text:string){
  function stmt(args:(string|number|null)[]){
   return {bind:(...values:(string|number|null)[])=>stmt(values),
    first(){return sql.exec(text,...args).toArray()[0]??null},
    all(){const results=sql.exec(text,...args).toArray();return {results,meta:{size_after:sql.databaseSize}}},
    run(){sql.exec(text,...args).toArray();
     const changes=sql.exec('SELECT changes() AS n').one().n;
     return {meta:{changes,size_after:sql.databaseSize}}
    }
   }
  }
  return stmt([])
 }
 return {prepare,batch:(ops:{run:()=>unknown}[])=>storage.transactionSync(()=>ops.map(x=>x.run()))} as unknown as D1Database
}
function setup(storage:DurableObjectStorage,env:Secrets){
 const sql=storage.sql;
 if(sql.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='onda_install'").toArray().length)return;
 // No public sign-up or first-visitor ownership. Only an operator-supplied
 // deployment secret can initialize a fresh instance. Never re-seed on restart.
 const t:Bootstrap=JSON.parse(env.ONDA_BOOT||'{}');
 if(!/^[A-Z0-9]{3,8}$/.test(t.code)||!/^[-a-z0-9_가-힣]{3,24}$/.test(t.login)||
  typeof t.label!=='string'||!t.label.trim()||t.label.length>40||
  !/^v1\$[a-f0-9-]{36}\$[a-zA-Z0-9+/]{43}=$/.test(t.hash)||!/^[a-f0-9]{32}$/.test(t.marker)||!/^[a-f0-9]{64}$/.test(t.recovery))throw Error('Installer configuration missing');
 const school=t.code.toLowerCase(),id=crypto.randomUUID(),uid='local:'+id,now=Date.now();
 const book={db:[],bookings:[],settings:[],needsSetup:true};
 storage.transactionSync(()=>{
  sql.exec(ONDA_SCHEMA);
  sql.exec('INSERT INTO schools(id,label,book,updated,retained_from) VALUES(?,?,?,?,?)',school,t.label.trim(),JSON.stringify(book),now,retentionStart());
  sql.exec("INSERT INTO members(id,email,uid,school,role,mask,label,stamp,created) VALUES(?,?,?,?,'director',15,'원장님',?,?)",id,uid,uid,school,crypto.randomUUID(),now);
  sql.exec("INSERT INTO logins(member,handle,digest) VALUES(?,?,?)",id,t.code+'/'+t.login,t.hash);
  sql.exec("INSERT INTO onda_install(marker,owner,recovery) VALUES(?,?,?)",t.marker,id,t.recovery)
 })
}
export function nextAlarm(now=Date.now()){
 const d=86400000;
 // Korean midnight + 10 minutes.
 return (Math.floor((now+9*3600000-600000)/d)+1)*d-9*3600000+600000
}
export class SchoolLedger{
 state:DurableObjectState;env:Secrets;db:D1Database;
 constructor(state:DurableObjectState,env:Secrets){
  this.state=state;this.env=env;this.db=sqliteAdapter(state.storage);
  state.blockConcurrencyWhile(async()=>{
   setup(state.storage,env);
   state.storage.sql.exec(driveSchema);
   state.storage.sql.exec(cardSchema);
   state.storage.sql.exec(tagSchema);
   state.storage.sql.exec(ONDA_REVIEW_SQL);
   state.storage.sql.exec(ONDA_MESSAGE_SQL);
   state.storage.sql.exec("CREATE TABLE IF NOT EXISTS onda_book_written (school TEXT PRIMARY KEY);");
   if(await state.storage.getAlarm()===null)await state.storage.setAlarm(nextAlarm())
  })
 }
 async alarm(){
  const storage=this.state.storage;
  try{
   await cleanDueSchools(this.db);
   if(!(await retentionStatus(this.db)).ready)throw Error('Maintenance pending');
   storage.sql.exec('DELETE FROM sessions WHERE expires<=?',Date.now());
   // Book maintenance has its own deadline, even if Drive is unavailable.
   await storage.setAlarm(nextAlarm());
   if(await dailyDrive(this.db,this.env.ONDA_BOOT||'')){
    await storage.setAlarm(Math.min(nextAlarm(),Date.now()+15*60000))
   }
  }catch{
   await storage.setAlarm(Date.now()+15*60000)
  }
 }
 async fetch(req:Request){
  const path=new URL(req.url).pathname;
  // Worker-only lookup. Never serialize an entire schools row.
  if(req.method==='GET'&&(path==='/internal/link'||path===cardPath)){
   const image=path===cardPath;
   const col=image?'c.jpeg':"c.school IS NOT NULL AS ready,COALESCE(r.tag,'') AS tag";
   const rows=this.state.storage.sql.exec('SELECT s.label,'+col+
    ' FROM schools s LEFT JOIN school_link_card c ON c.school=s.id AND c.label=s.label AND c.version=? LEFT JOIN school_link_tag r ON r.school=s.id WHERE s.active=1 LIMIT 2',cardVersion).toArray();
   if(rows.length!==1)return new Response(null,{status:404});
   const row=rows[0];
   if(!image)return Response.json({label:row.label,ready:!!row.ready,tag:row.tag});
   if(typeof row.jpeg!=='string')return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
   const data=atob(row.jpeg),bytes=new Uint8Array(data.length);
   for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i);
   return new Response(bytes,{headers:{'Content-Type':'image/jpeg','Content-Length':String(bytes.length),
    'Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'}})
  }
  if(path==='/api/status'&&req.method==='GET'){
   const marker=this.state.storage.sql.exec('SELECT marker FROM onda_install').one().marker;
   const check=await retentionStatus(this.db);
   return Response.json({version:'3.3',marker,ready:check.ready,from:check.from,alarm:(await this.state.storage.getAlarm())!==null},{headers:publicCalendarHeaders})
  }
  if(path==='/api/book'&&req.method==='POST')return handleBook(req,this.db,this.env.KASI_HOLIDAY_SERVICE_KEY,this.env.ONDA_BOOT,true);
  if(path==='/api/parent-calendar'&&req.method==='POST'){
   try{
    if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>180)throw Error();
    const text=await req.text();if(text.length>180)throw Error();
    const token=JSON.parse(text)?.token;
    const item=typeof token==='string'?await readParentShare(this.db,token):null;
    const from=retentionStart();
    if(item&&item.year>=+from.slice(0,4))return Response.json(trimCalendar(item,from),{headers:publicCalendarHeaders})
   }catch{return Response.json(null,{status:503,headers:publicCalendarHeaders})}
  }
  return Response.json(null,{status:404,headers:publicCalendarHeaders})
 }
}
