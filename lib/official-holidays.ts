type Holiday={date:string;label:string};
type CacheRow={year:number;payload:string;updated:number;next_check:number;state:string};
type Fetcher=typeof fetch;
const hour=3600000;
const endpoint='https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService/getRestDeInfo';
const retryAfter=6*hour, refreshAfter=24*hour;
const tables=new WeakMap<D1Database,Promise<unknown>>();
const entities:Record<string,string>={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};
const decode=(s:string)=>s.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi,(whole:string,key:string)=>{
 if(entities[key])return entities[key];
 const n=key.startsWith('#x')?parseInt(key.slice(2),16):Number(key.slice(1));
 return key.startsWith('#')&&n>0&&n<=0x10ffff?String.fromCodePoint(n):whole
});
const tag=(s:string,name:string)=>s.match(new RegExp('<'+name+'>([\\s\\S]*?)</'+name+'>','i'))?.[1]?.trim()||'';

export function parseHolidayMonth(xml:string,year:number,month:number):Holiday[]{
 if(xml.length>200000||!/^<\?xml|^\s*<response[\s>]/i.test(xml.trimStart())||!/<response[\s>]/i.test(xml)||/<!DOCTYPE/i.test(xml))throw Error('invalid response');
 if(!['00','0','0000'].includes(tag(xml,'resultCode')))throw Error('upstream error');
 const total=tag(xml,'totalCount');
 if(!/^\d{1,3}$/.test(total))throw Error('missing row count');
 const items=[...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)];
 if(items.length!==Number(total))throw Error('incomplete month');
 const prefix=String(year)+String(month).padStart(2,'0');
 return items.flatMap(([,item])=>{
  if(tag(item,'isHoliday')!=='Y')return [];
  const raw=tag(item,'locdate'),label=decode(tag(item,'dateName')).trim();
  if(!/^\d{8}$/.test(raw)||!raw.startsWith(prefix)||!label||label.length>60||/[<>\x00-\x1f]/.test(label))throw Error('unexpected holiday');
  const date=[raw.slice(0,4),raw.slice(4,6),raw.slice(6)].join('-');
  const valid=new Date(date+'T00:00:00Z');
  if(!Number.isFinite(+valid)||valid.toISOString().slice(0,10)!==date)throw Error('invalid date');
  // Recurring Sundays are not named public holidays for this schedule.
  return /^(일요일|토요일|주말)$/.test(label)?[]:[{date,label}]
 })
}
export async function fetchOfficialYear(year:number,key:string,request:Fetcher=fetch):Promise<Holiday[]|null>{
 const results:Holiday[][]=[];
 for(let base=1;base<=12;base+=4){
  results.push(...await Promise.all(Array.from({length:4},(_,i)=>base+i).map(async month=>{
   const url=new URL(endpoint);
   url.search=new URLSearchParams({ServiceKey:key,solYear:String(year),solMonth:String(month).padStart(2,'0'),numOfRows:'100',pageNo:'1'}).toString();
   // Never follow a redirect carrying a service key. Workers accept manual
   // redirect handling and the non-2xx check below rejects every redirect.
   const result=await request(url,{signal:AbortSignal.timeout(3000),redirect:'manual',headers:{accept:'application/xml,text/xml'}});
   if(!result.ok)throw Error('upstream unavailable');
   return parseHolidayMonth(await result.text(),year,month)
  })))
 }
 const names=new Map<string,Set<string>>();
 for(const {date,label} of results.flat()){
  if(!names.has(date))names.set(date,new Set());
  names.get(date)!.add(label)
 }
 // Don't turn a partial or not-yet-published future year into a closure calendar.
 const fixed=['01-01','03-01','05-05','06-06','08-15','10-03','10-09','12-25'];
 const labels=[...names.values()].flatMap(x=>[...x]);
 if(!fixed.every(d=>names.has(year+'-'+d))||!labels.some(x=>/설날|설연휴|설 연휴/.test(x))||!labels.some(x=>/추석/.test(x)))return null;
 return [...names].sort(([a],[b])=>a.localeCompare(b)).map(([date,ds])=>({date,label:[...ds].join(' · ').slice(0,120)}))
}
function prepareCache(db:D1Database){
 let promise=tables.get(db);
 if(!promise){
  // Both independent SQLite adapters return synchronously. Defer setup so
  // asynchronous adapters and synchronous failures share the same retry path.
  promise=Promise.resolve().then(()=>
   db.prepare("CREATE TABLE IF NOT EXISTS official_holiday_cache (year INTEGER PRIMARY KEY, payload TEXT NOT NULL DEFAULT '[]', updated INTEGER NOT NULL DEFAULT 0, next_check INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL DEFAULT 'waiting')").run()
  ).catch(err=>{tables.delete(db);throw err});
  tables.set(db,promise)
 }
 return promise
}
function result(row:CacheRow){
 return {status:row.updated?'ready':row.state,holidays:JSON.parse(row.payload) as Holiday[],checkedAt:row.updated||null,stale:!!row.updated&&row.state!=='ok'}
}
export async function officialHolidayYear(db:D1Database,year:number,secret?:string,{request=fetch,now=Date.now}: {request?:Fetcher;now?:()=>number}={}){
 const stamp=now(), current=new Date(stamp+9*hour).getUTCFullYear(),raw=secret?.trim();
 if(!raw)return {status:'not_configured',holidays:[]};
 if(year>current+1)return {status:'waiting',holidays:[]};
 let key=raw;
 if(raw.includes('%'))try{key=decodeURIComponent(raw)}catch{return {status:'unavailable',holidays:[]}}
 await prepareCache(db);
 const read=()=>db.prepare('SELECT * FROM official_holiday_cache WHERE year=?').bind(year).first<CacheRow>();
 let row=await read();
 if(row&&row.next_check>stamp)return result(row);
 // Claim the refresh for the entire deployment, not once per teacher or cloud region.
 await db.prepare('INSERT OR IGNORE INTO official_holiday_cache(year) VALUES(?)').bind(year).run();
 const lock=await db.prepare("UPDATE official_holiday_cache SET next_check=? WHERE year=? AND next_check<=?").bind(stamp+45000,year,stamp).run();
 if(!lock.meta.changes){row=await read();return row?result(row):{status:'waiting',holidays:[]}}
 try{
  const holidays=await fetchOfficialYear(year,key,request);
  if(holidays){
   await db.prepare("UPDATE official_holiday_cache SET payload=?,updated=?,next_check=?,state='ok' WHERE year=?").bind(JSON.stringify(holidays),now(),now()+refreshAfter,year).run()
  }else{
   await db.prepare("UPDATE official_holiday_cache SET next_check=?,state='waiting' WHERE year=?").bind(now()+retryAfter,year).run()
  }
 }catch{
  // Keep the last complete response and never log a request URL containing the service key.
  await db.prepare("UPDATE official_holiday_cache SET next_check=?,state='unavailable' WHERE year=?").bind(now()+retryAfter,year).run()
 }
 row=await read();
 return row?result(row):{status:'unavailable',holidays:[]}
}

// Use only complete calendars already obtained by the normal calendar UI.
// A schedule edit must never contact an external API or persist calendar data in a book.
export async function cachedHolidayDays(db:D1Database){
 const present=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='official_holiday_cache'").first();
 if(!present)return new Set<string>();
 const years=await db.prepare('SELECT payload FROM official_holiday_cache WHERE year>=2028 AND updated>0').all<{payload:string}>();
 return new Set(years.results.flatMap(row=>(JSON.parse(row.payload) as Holiday[]).map(h=>h.date)))
}
