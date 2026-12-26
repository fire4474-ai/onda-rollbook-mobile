import { loadParts, persist, type Head as Stored } from './parts.ts';
import type {Book} from './register.ts';
import {expireCalendarDays} from './parent-share.ts';

type Row=Book['db'][number];
type Rule=NonNullable<Row['alerts']>[number];
const dayMs=86400000;
const dateText=(stamp:number)=>new Date(stamp).toISOString().slice(0,10);
const shift=(date:string,n:number)=>dateText(Date.parse(date)+n*dayMs);
const weekday=(day:string)=>new Date(day).getUTCDay();
const firstOn=(day:string,w:number)=>shift(day,(7+w-weekday(day))%7);
const later=(a:string,b:string)=>a>b?a:b;

// Keep the anniversary day. A Feb 29 anniversary in a non-leap year
// uses the last day of February. Only the server clock drives expiry.
export function retentionStart(stamp=Date.now()){
 const today=new Date(stamp+9*3600000);
 const y=today.getUTCFullYear()-2,m=today.getUTCMonth();
 return dateText(Date.UTC(y,m,Math.min(today.getUTCDate(),new Date(Date.UTC(y,m+1,0)).getUTCDate())))
}

function trimDates(map:Record<string,unknown>|undefined,from:string,exceptions?:Set<string>){
 if(map)for(const d of Object.keys(map))if(d.slice(0,10)<from&&!exceptions?.has(d))delete map[d]
}

// A video can use a different weekday from its carrier row and continue
// independently of the classroom enrollment. Test the actual lesson date.
function nextVideoBase(r:Row,a:Rule,from:string){
 const move=a.move||0,w=(r.w+move+7)%7;
 if(w===6||a.start==null)return;
 const min=later(later(shift(r.start,move),from),a.from||'');
 let d=a.date||firstOn(min,w);
 if(d<min||weekday(d)!==w)return;
 if(a.skip?.length){
  const skip=new Set(a.skip);
  while(skip.has(d)){if(a.date)return;d=shift(d,7)}
 }
 const base=shift(d,-move);
 if((!a.independent&&r.end&&base>=r.end)||(a.until&&d>=a.until))return;
 return base
}

// Move the timetable baseline, carrying the last regular time forward.
// An individual time exception on the boundary must not become the new default.
function rebase(r:Row,start:string){
 if(start<=r.start)return;
 const current=Object.keys(r.times).filter(d=>d<=start).sort().at(-1);
 if(!current)throw new Error('Missing recurring class time');
 r.times[start]=r.times[current];
 trimDates(r.times,start);
 r.start=start
}

function keepRow(r:Row,from:string,pinned?:Set<string>){
 // A retained makeup is keyed to its original absence. Keep just that
 // dependency until the makeup itself ages out, even on a withdrawn row.
 trimDates(r.marks,from,pinned);
 trimDates(r.special,from);
 for(const map of [r.videoMarks,r.notes,r.memoLog,r.handled])trimDates(map,from);
 if(r.alerts)r.alerts=r.alerts.filter(a=>{
  if(a.date&&a.date<from||a.until&&a.until<=from)return false;
  if(a.skip)a.skip=a.skip.filter(d=>d>=from);
  return true
 });
 // Never drop or recalculate a recent enrollment just because a change
 // or cancellation left it with no remaining scheduled occurrences.
 if(r.start>=from)return true;
 const anchors=[...(pinned||[])];
 if(r.withdrawn){
  anchors.push(...Object.keys(r.marks));
 }else if(r.camp){
  r.camp.dates=r.camp.dates.filter(d=>d>=from||pinned?.has(d));
  if(!r.camp.dates.length)return false;
  anchors.push(r.camp.dates[0]);
  r.w=weekday(r.camp.dates[0]);
 }else{
  const first=firstOn(later(from,r.start),r.w);
  const regular=!r.once&&(!r.end||first<r.end);
  if(regular)anchors.push(first);
  if(r.alerts)r.alerts=r.alerts.filter(a=>{
   if(a.kind!=='video')return regular;
   const base=nextVideoBase(r,a,from);
   if(!base)return false;
   if(!a.date&&a.move&&a.move<0&&shift(r.start,a.move)<from&&(!a.from||a.from<from))a.from=from;
   anchors.push(base);
   return true
  });
  // Even if a lesson was later cancelled, keep unexpired recorded attendance.
  if(!anchors.length&&(Object.keys(r.videoMarks||{}).length||Object.keys(r.marks).length))anchors.push(first);
 }
 if(!anchors.length)return false;
 rebase(r,anchors.sort()[0]);
 return true
}

// This mutates only a private copy obtained from the school's current revision.
function trimSessions(b:Pick<Book,'db'|'bookings'>,from:string){
 const live=b.bookings.filter(k=>k.date>=from);
 const linked=new Set(live.map(k=>k.id+'/'+k.from));
 const rows=new Map(b.db.map(r=>[r.id,r]));
 for(const k of b.bookings){
  if(k.date>=from||!k.split?.done||k.from<from&&!linked.has(k.id+'/'+k.from))continue;
  const r=rows.get(k.id);
  if(!r)throw Error('Missing split makeup class');
  const credits=r.makeupCredit??={};
  const c=credits[k.from]??={total:k.split.total,minutes:0};
  c.minutes+=k.length
 }
 for(const r of b.db)if(r.makeupCredit){
  for(const d of Object.keys(r.makeupCredit))if(d<from&&!linked.has(r.id+'/'+d))delete r.makeupCredit[d];
  if(!Object.keys(r.makeupCredit).length)delete r.makeupCredit
 }
 return live
}
export function trimBook(b:Book,from:string){
 const pinned=new Map<number,Set<string>>();
 b.bookings=trimSessions(b,from);
 for(const k of b.bookings){
  if(k.from>=from)continue;
  if(!pinned.has(k.id))pinned.set(k.id,new Set());
  pinned.get(k.id)!.add(k.from)
 }
 b.db=b.db.filter(r=>keepRow(r,from,pinned.get(r.id)));
 const ids=new Set(b.db.map(r=>r.id));
 if(b.bookings.some(k=>!ids.has(k.id)))throw new Error('Retained makeup lost its class');
 if(b.pastCourses){
  b.pastCourses=b.pastCourses.filter(a=>a.day>=from);
  for(const a of b.pastCourses){
   a.bookings=trimSessions({db:a.rows,bookings:a.bookings},from);
   for(const r of a.rows){
    const pinned=new Set(a.bookings.filter(k=>k.id===r.id).map(k=>k.from));
    trimDates(r.marks,from,pinned);
    for(const m of [r.notes,r.memoLog,r.videoMarks,r.handled,r.special])trimDates(m,from);
    if(r.alerts)r.alerts=r.alerts.filter(x=>(!x.date||x.date>=from)&&(!x.until||x.until>from))
   }
  }
 }
 if(b.originals)for(const a of b.originals){
  if(a.asOf<from)for(const e of a.entries)if(!b.db.some(x=>x.id===e.id&&x.sub===a.sub&&!x.withdrawn&&(!x.end||x.end>=from))){
   e.name='보관 기간 만료';delete e.tag
  }
 }
 if(b.roomPlans){
  const prior=new Map<number,string>();
  for(const x of b.roomPlans)if(!x.draft&&!x.once&&x.from<from&&x.from>(prior.get(x.sub)||''))prior.set(x.sub,x.from);
  b.roomPlans=b.roomPlans.filter(x=>x.from>=from||!x.once&&!x.draft&&prior.get(x.sub)===x.from);
  for(const x of b.roomPlans){
   for(const d of x.days)d.seats=d.seats.filter(([id])=>ids.has(id));
   x.moves=x.moves.filter(m=>ids.has(m.id))
  }
 }
 if(b.separateStudents){
  const identities=new Set(b.db.map(r=>r.studentKey));
  b.separateStudents=b.separateStudents.filter(([x,y])=>identities.has(x)&&identities.has(y));
  if(!b.separateStudents.length)delete b.separateStudents
 }
 if(b.enrollmentEvents)b.enrollmentEvents=b.enrollmentEvents.filter(e=>e.day>=from);
 if(b.lessonUpdates)b.lessonUpdates=b.lessonUpdates.filter(e=>ids.has(e.id)&&e.date>=from);
 if(b.holidayOpenDays)b.holidayOpenDays=b.holidayOpenDays.filter(d=>d>=from);
 if(b.closures)b.closures=b.closures.filter(c=>c.end>=from);
 if(b.camps){
  const assigned=new Set(b.db.map(r=>r.camp?.key));
  const midnight=Date.parse(from)-9*3600000;
  b.camps=b.camps.filter(c=>{
   if(!assigned.has(c.id)&&(c.to<from||c.ended&&c.ended<=from))return false;
   if(c.from<from&&c.to>=from&&(!c.ended||c.ended>from))c.from=from;
   c.changes=c.changes.filter(e=>e.ts>=midnight);
   return true
  })
 }
 return b
}

export async function retainSchool(db:D1Database,s:Stored,from:string){
 if(s.retained_from>=from)return true;
 const snapshot=await loadParts(db,s);
 if(!snapshot)return false;
 const data=trimBook(snapshot.data,from);
 await expireCalendarDays(db,s.id,from);
 return !!await persist(db,s,snapshot,data,{now:Date.now(),cutoff:from})
}

// Run on the server even for schools with no activity. No caller can provide
// a school, a cutoff, or data. Keep each Worker invocation bounded.
export async function cleanDueSchools(db:D1Database){
 const from=retentionStart();
 await db.prepare('DELETE FROM schedule_reviews WHERE updated<?').bind(Date.parse(from+'T00:00:00+09:00')).run();
 const due=await db.prepare('SELECT id FROM schools WHERE retained_from<? ORDER BY retained_from,id LIMIT 8').bind(from).all<{id:string}>();
 for(const {id} of due.results){
  const school=await db.prepare('SELECT id,rev,book,retained_from,packed_bytes,last_edit FROM schools WHERE id=? AND retained_from<?').bind(id,from).first<Stored>();
  if(school)try{await retainSchool(db,school,from)}catch{console.error('Rollbook retention incomplete; will retry')}
 }
}

export async function retentionStatus(db:D1Database){
 const from=retentionStart();
 const pending=await db.prepare('SELECT 1 FROM schools WHERE retained_from<? LIMIT 1').bind(from).first();
 return {from,ready:!pending}
}
