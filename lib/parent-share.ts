import {holidayBaseline} from './holiday-baseline.ts';
import {officialHolidayYear} from './official-holidays.ts';

type ShareDay=[number,number,number];
type ScheduleRow={skipped?:Set<string>;id:number;sub:number;w:number;start:string;end?:string|null;once?:boolean;withdrawn?:boolean};
type ShareClosure={start:string;end:string;sub?:number};
type ScheduleBooking={id:number;date:string};
type Snapshot={year:number;days:ShareDay[];holidayPending:boolean};
const dayMs=86400000;
const setup=new WeakMap<D1Database,Promise<unknown>>();
const TOKEN=/^[A-Za-z0-9_-]{43}$/;
export const publicCalendarHeaders={
 'Cache-Control':'private, no-store, max-age=0','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow, noarchive'
};
function table(db:D1Database){
 let pending=setup.get(db);
 if(!pending){
  pending=Promise.resolve().then(()=>db.prepare('CREATE TABLE IF NOT EXISTS parent_calendar_shares (digest TEXT PRIMARY KEY, id TEXT NOT NULL UNIQUE, school TEXT NOT NULL, subject_key TEXT NOT NULL, year INTEGER NOT NULL, label TEXT NOT NULL, snapshot TEXT NOT NULL, expires INTEGER NOT NULL, UNIQUE(school,subject_key,year))').bind().run()).catch(e=>{setup.delete(db);throw e});
  setup.set(db,pending)
 }
 return pending
}
async function hash(s:string){
 const data=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));
 return Array.from(new Uint8Array(data),n=>n.toString(16).padStart(2,'0')).join('')
}
export function annualSnapshot(year:number,rows:ScheduleRow[],bookings:ScheduleBooking[],closures:ShareClosure[],holidays:{date:string}[],openDays:string[],holidayPending=false):Snapshot{
 const active=rows.filter(r=>!r.withdrawn),ids=new Set(active.map(r=>r.id)),yearText=String(year);
 const opened=new Set(openDays),holiday=new Set(holidays.map(x=>x.date).filter(d=>!opened.has(d)));
 const makeup=new Set(bookings.filter(x=>ids.has(x.id)&&x.date.startsWith(yearText+'-')).map(x=>x.date));
 const days:ShareDay[]=[];
 const end=Date.UTC(year+1,0,1);
 for(let t=Date.UTC(year,0,1);t<end;t+=dayMs){
  const dt=new Date(t),d=dt.toISOString().slice(0,10),w=dt.getUTCDay();
  const matches=active.filter(r=>r.start<=d&&(!r.end||d<r.end)&&r.w===w);
  const closed=matches.filter(r=>holiday.has(d)||closures.some(c=>c.start<=d&&d<=c.end&&(c.sub===undefined||r.sub===c.sub)));
  const flags=(matches.some(r=>!closed.includes(r)&&!r.skipped?.has(d))?1:0)|(closed.length?2:0)|(makeup.has(d)?4:0);
  if(flags)days.push([dt.getUTCMonth()+1,dt.getUTCDate(),flags])
 }
 return {year,days,holidayPending}
}
export async function shareHolidays(db:D1Database,year:number,secret?:string){
 if(year<2028)return {holidays:(holidayBaseline[year]||[]).map(([d,label])=>({date:year+'-'+d,label})),pending:!holidayBaseline[year]};
 const result=await officialHolidayYear(db,year,secret);
 return {holidays:result.holidays,pending:result.status!=='ready'||('stale' in result&&result.stale===true)}
}
export async function issueParentShare(db:D1Database,school:string,key:string,label:string,snapshot:Snapshot){
 const raw=crypto.getRandomValues(new Uint8Array(32));
 const token=btoa(String.fromCharCode(...raw)).replace(/=+$/,'').replaceAll('+','-').replaceAll('/','_');
 const digest=await hash(token),id=crypto.randomUUID();
 const stamp=Date.now(),expires=Math.max(Date.UTC(snapshot.year+1,0,1)-9*3600000+30*dayMs,stamp+30*dayMs);
 await table(db);
 await db.prepare('DELETE FROM parent_calendar_shares WHERE school=? AND expires<=?').bind(school,stamp).run();
 await db.prepare('INSERT INTO parent_calendar_shares(digest,id,school,subject_key,year,label,snapshot,expires) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(school,subject_key,year) DO UPDATE SET digest=excluded.digest,id=excluded.id,label=excluded.label,snapshot=excluded.snapshot,expires=excluded.expires')
  .bind(digest,id,school,key,snapshot.year,label,JSON.stringify(snapshot),expires).run();
 return {id,token,expires}
}
export async function inspectParentShares(db:D1Database,school:string){
 // A read-only dashboard check must not initialise the sharing table.
 if(!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='parent_calendar_shares'").bind().first())return [];
 const q=await db.prepare('SELECT id,year,label,expires,subject_key,snapshot FROM parent_calendar_shares WHERE school=? AND expires>? ORDER BY year DESC,label')
  .bind(school,Date.now()).all<{id:string;year:number;label:string;expires:number;subject_key:string;snapshot:string}>();
 return q.results
}
export async function listParentShares(db:D1Database,school:string){
 await table(db);
 return (await db.prepare('SELECT id,year,label,expires FROM parent_calendar_shares WHERE school=? AND expires>? ORDER BY year DESC,label').bind(school,Date.now()).all()).results
}
export async function revokeParentShare(db:D1Database,school:string,id:string){
 await table(db);
 await db.prepare('DELETE FROM parent_calendar_shares WHERE school=? AND id=?').bind(school,id).run()
}
// An issued calendar is a snapshot. Moving the book boundary alone would
// otherwise leave older dates in a still-valid shared calendar.
export function trimCalendar(snapshot:Snapshot,from:string){
 const boundary=+from.slice(5,7)*100 + +from.slice(8);
 const year=+from.slice(0,4);
 if(snapshot.year<=year)snapshot.days=snapshot.days.filter(([m,d])=>snapshot.year===year&&m*100+d>=boundary);
 return snapshot
}
export async function expireCalendarDays(db:D1Database,school:string,from:string){
 if(!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='parent_calendar_shares'").bind().first())return;
 const year=+from.slice(0,4);
 await db.prepare('DELETE FROM parent_calendar_shares WHERE school=? AND (year<? OR expires<=?)').bind(school,year,Date.now()).run();
 const shares=await db.prepare('SELECT id,snapshot FROM parent_calendar_shares WHERE school=? AND year=?').bind(school,year).all<{id:string;snapshot:string}>();
 const changes:D1PreparedStatement[]=[];
 for(const share of shares.results){
  const next=JSON.stringify(trimCalendar(JSON.parse(share.snapshot),from));
  if(next!==share.snapshot)changes.push(db.prepare('UPDATE parent_calendar_shares SET snapshot=? WHERE school=? AND id=? AND snapshot=?').bind(next,school,share.id,share.snapshot))
 }
 if(changes.length)await db.batch(changes)
}
export async function readParentShare(db:D1Database,token:string){
 if(!TOKEN.test(token))return null;
 await table(db);
 const row=await db.prepare('SELECT c.snapshot FROM parent_calendar_shares c JOIN schools s ON s.id=c.school WHERE c.digest=? AND c.expires>? AND s.active=1')
  .bind(await hash(token),Date.now()).first<{snapshot:string}>();
 return row?JSON.parse(row.snapshot) as Snapshot:null
}
