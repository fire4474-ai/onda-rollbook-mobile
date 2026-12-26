import type {Book} from './register.ts';
type Row=Book['db'][number];
type Kind='names'|'makeup'|'capacity'|'overdue'|'closed'|'unknown';
type Part={rowId?:number;sub:number;name?:string;time?:number;length?:number;what:string};
type Detail={date:string;parts:Part[];minutes?:number;count?:number;limit?:number;from?:string};
type Case={kind:Kind;people:Set<string>;patterns:Set<string>;subjects:Set<number>;examples:Detail[];dates:Set<string>;distinct:boolean};
export type Reviewer={id:string;school:string;role:string;mask:number;label:string;stamp:string;uid:string};
type Policy={isClosed:(b:Book,s:number,d:string)=>boolean;at:(r:Row,d:string)=>number;sameLearner:(a:Row,b:Row)=>boolean};
type Segment={row:Row;time:number;end:number;from?:string};
const addDays=(d:string,n:number)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
const weekday=(d:string)=>new Date(d).getUTCDay();
const normalize=(r:Row)=>r.name.normalize('NFC').trim().replace(/\s+/g,'');
const identity=(r:Row)=>JSON.stringify([r.sub,normalize(r),r.tag||'',r.studentKey||r.family||r.id]);
const shown=(r:Row)=>r.name+(r.tag?' ('+r.tag+')':'');
const absent=(r:Row,d:string)=>['x','o','n'].includes(r.marks[d]);
const blocked=(b:Book,r:Row)=>b.removedSubjects?.includes(r.sub)||!b.settings[r.sub];
const hash=async(value:unknown)=>{
 const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)));
 return Array.from(new Uint8Array(buf),x=>x.toString(16).padStart(2,'0')).join('')
};
const part=(r:Row,what:string,time?:number,length?:number):Part=>({...(what==='정규'?{rowId:r.id}:{}),sub:r.sub,name:shown(r),what,time,length});
const lesson=(s:Segment)=>part(s.row,s.from?'보강':s.row.camp?'특강':s.row.once?'1회':'정규',s.time,s.end-s.time);
function append<T>(map:Map<string,T[]>,key:string,value:T){
 const prev=map.get(key);if(prev)prev.push(value);else map.set(key,[value])
}

// New conflicts use dates from today onwards. Inspect each day in the next
// 90 days and representative future weeks around every schedule boundary.
// Historical absences and closure records are checked separately.
export function detectReviews(b:Book,today:string,cutoff:string,policy:Policy){
 const separate=new Set((b.separateStudents||[]).map(([a,c])=>a+'/'+c));
 const groups=new Map<string,Case>(),byId=new Map(b.db.map(r=>[r.id,r]));
 const regular=Array.from({length:7},()=>[] as Row[]),camps=new Map<string,Row[]>(),booked=new Map<string,Segment[]>();
 const dates=new Set<string>(),end=addDays(today,90),lastWeek=addDays(today,83);
 for(let i=0;i<90;i++)dates.add(addDays(today,i));
 const exception=(d:string)=>{if(d>=today){dates.add(d);if(d>=lastWeek)dates.add(addDays(d,7))}};
 const boundary=(d:string)=>{if(d>=end)for(let i=0;i<7;i++)dates.add(addDays(d,i))};
 const days=b.settings.map(()=>new Map<string,boolean>());
 const closed=(sub:number,d:string)=>{
  const seen=days[sub];
  if(!seen.has(d))seen.set(d,policy.isClosed(b,sub,d));
  return seen.get(d)!
 };
 for(const c of b.closures||[]){boundary(c.start);boundary(addDays(c.end,1))}
 for(const d of b.holidayOpenDays||[])exception(d);
 function add(kind:Kind,key:unknown,rows:Row[],detail:Detail,pattern:unknown,unlinked=false){
  const k=JSON.stringify([kind,key]);
  let value=groups.get(k);
  if(!value){value={kind,people:new Set(),subjects:new Set(),patterns:new Set(),examples:[],dates:new Set(),distinct:true};groups.set(k,value)}
  for(const r of rows){value.people.add(identity(r));value.subjects.add(r.sub)}
  for(const p of detail.parts)value.subjects.add(p.sub);
  value.distinct&&=unlinked;
  value.patterns.add(JSON.stringify(pattern));value.dates.add(detail.date);
  if(value.examples.length<120)value.examples.push(detail)
 }
 function holiday(r:Row,d:string,what:string,time?:number,length?:number,from?:string){
  if(d<cutoff||!closed(r.sub,d))return;
  add('closed',identity(r),[r],{date:d,parts:[part(r,what,time,length)],from},[d,r.id,what,time,length,from])
 }
 for(const r of b.db){
  if(blocked(b,r))continue;
  const seen=new Set<string>();
  for(const [d,v] of Object.entries(r.marks)){
   if(v==='o'||v==='x'||v==='n')exception(d);
   seen.add(d);if(closed(r.sub,d))holiday(r,d,v==='p'?'출석':v==='o'?'보강 완료 표시':v==='n'?'보강 없음 표시':'결석',policy.at(r,d),r.duration)
  }
  for(const [d,v] of Object.entries(r.videoMarks||{}))holiday(r,d,v==='p'?'개별 일정 출석':'개별 일정 결석');
  if(r.withdrawn)continue;
  // A repeating timetable on a holiday isn't evidence of an actual class.
  for(const [d,t] of Object.entries(r.special)){
   exception(d);if(!seen.has(d))holiday(r,d,'개별 수업',t,r.duration);
   seen.add(d)
  }
  if(r.once&&!seen.has(r.start))holiday(r,r.start,'1회 수업',policy.at(r,r.start),r.duration);
  if(r.camp){
   for(const d of r.camp.dates){
    if(d>=today){append(camps,d,r);exception(d)}
    if(!seen.has(d))holiday(r,d,'특강',policy.at(r,d),r.duration)
   }
   continue
  }
  if(r.end&&r.end<=today||r.once&&r.start<today)continue;
  const first=r.start<today?today:r.start;
  const next=addDays(first,(r.w+7-weekday(first))%7);
  if(r.end&&next>=r.end)continue;
  if(r.provisional||r.unknown||policy.at(r,next)<0){
   add('unknown',identity(r),[r],{date:next,parts:[part(r,'시간 미확정')]},[r.id,r.w,r.start,r.end,r.provisional,r.unknown])
  }
  regular[r.w].push(r);
  boundary(r.start);if(r.end)boundary(r.end);
  for(const d of Object.keys(r.times))boundary(d)
 }
 for(const k of b.bookings){
  const r=byId.get(k.id);
  if(!r||blocked(b,r)||k.sub!==r.sub)continue;
  holiday(r,k.date,'보강 예약',k.start,k.length,k.from);
  if(k.date<today){
   if(!k.split?.done&&k.date>=cutoff&&r.marks[k.from]==='x')add('overdue',identity(r),[r],
    {date:k.date,parts:[part(r,'보강',k.start,k.length)],from:k.from},[k.id,k.date,k.from,k.start,k.length]);
   continue
  }
  exception(k.date);append(booked,k.date,{row:r,time:k.start,end:k.start+k.length,from:k.from})
 }
 for(const d of [...dates].sort()){
  if(d>'2200-12-31')continue;
  const w=weekday(d),overrides=camps.get(d)||[];
  const names=new Map<string,Segment[]>(),rooms=new Map<string,Segment[]>();
  const paused=new Map<number,boolean>();
  const resting=(sub:number)=>{if(!paused.has(sub))paused.set(sub,closed(sub,d));return paused.get(sub)};
  function insert(s:Segment){
   if(resting(s.row.sub))return;
   append(names,normalize(s.row),s);
   if(b.settings[s.row.sub].limit)append(rooms,String(s.row.sub),s)
  }
  for(const r of [...regular[w],...overrides]){
   if(resting(r.sub)||absent(r,d)||!r.camp&&(r.start>d||r.end&&r.end<=d||r.once&&r.start!==d))continue;
   const temp=r.once||r.camp?undefined:overrides.find(x=>x.sub===r.sub&&x.camp?.mode!=='keep'&&policy.sameLearner(x,r))?.camp;
   if(temp?.mode==='skip'||(r.provisional||r.unknown)&&r.special[d]===undefined&&temp?.time===undefined)continue;
   const t=temp?.time??policy.at(r,d);
   if(t>=0)insert({row:r,time:t,end:t+r.duration})
  }
  for(const s of booked.get(d)||[])insert(s);
  for(const [name,items] of names){
   if(items.length<2)continue;
   items.sort((a,b)=>a.time-b.time||a.row.id-b.row.id);
   for(let i=0;i<items.length;i++){
    const x=items[i];
    for(let j=i+1;j<items.length&&items[j].time<x.end;j++){
     const y=items[j],a=x.row,c=y.row;
     if(x.from&&y.from||!x.from&&!y.from&&a.sub===c.sub)continue;
     // Only the confirmed pair is exempt. Other students with this name still need review.
     if(separate.size&&a.studentKey&&c.studentKey&&separate.has([a.studentKey,c.studentKey].sort().join('/')))continue;
     const makeup=x.from||y.from;
     if(makeup&&!policy.sameLearner(a,c)&&a.sub===c.sub)continue;
     const exact=makeup||a.camp||c.camp||a.once||c.once||a.special[d]!==undefined||c.special[d]!==undefined;
     const detail={date:d,parts:[lesson(x),lesson(y)],minutes:Math.min(x.end,y.end)-y.time};
     add(makeup?'makeup':'names',name,[a,c],detail,[exact?d:w,a.id,c.id,x.time,x.end,y.time,y.end,x.from,y.from],
      !makeup&&(!a.studentKey||a.studentKey!==c.studentKey))
    }
   }
  }
  for(const [room,list] of rooms){
   const sub=Number(room),limit=b.settings[sub].limit;
   if(list.length<=limit)continue;
   const points=list.flatMap(x=>[[x.time,1],[x.end,-1]]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
   let n=0,peak=0,when=0;
   for(const [t,v] of points){n+=v;if(n>peak){peak=n;when=t}}
   if(peak<=limit)continue;
   const crowd=list.filter(s=>s.time<=when&&when<s.end);
   const exact=crowd.some(s=>s.from||s.row.once||s.row.camp||s.row.special[d]!==undefined);
   add('capacity',sub,[],{date:d,count:peak,limit,parts:[{sub,what:'정원 초과',time:when}]},
    [exact?d:w,limit,when,crowd.map(s=>[s.row.id,s.time,s.end,s.from]).sort()])
  }
 }
 return [...groups.values()]
}

type Opinion={by:string;label:string;choice:string;note:string;at:number};
type State={signature:string;decision:string;responses:Opinion[]};
type Saved={topic:string;version:number;state:string;updated:number};
type Loaded={book:Book;actor:Reviewer};
type Deny=(code:number,message:string)=>never;
const choices=['different','time','adjust','talk'];
const decisions=['resolve','distinct','discuss','reopen'];
const visible=(p:Reviewer,sub:number)=>!!(p.mask&(1<<sub));
const closedDecision=(x:string)=>x==='resolve'||x==='distinct';
const priority={overdue:0,names:1,makeup:2,capacity:3,closed:4,unknown:5};
export async function reviewRequest(db:D1Database,user:Reviewer,body:Record<string,unknown>,today:string,cutoff:string,
 load:(rev:number)=>Promise<Loaded|undefined>,policy:Policy,reject:Deny){
 const write=body.action==='reviewSave',director=user.role==='director';
 const forbidden=()=>reject(403,'담당 과목과 확인 권한을 확인해 주세요.');
 const stale=()=>reject(409,'일정이나 의견이 바뀌었어요. 창을 닫고 최신 내용을 확인한 뒤 다시 선택해 주세요.');
 if(body.stamp!==user.stamp||!director&&user.role!=='teacher')return forbidden();
 const operation=String(body.operation||'');
 if(write&&!(director?decisions:choices).includes(operation))return forbidden();
 if(write&&(typeof body.note!=='string'||body.note.length>160||typeof body.topic!=='string'||typeof body.signature!=='string'))return reject(422,'의견은 160자 이내로 적어 주세요.');
 const head=await db.prepare('SELECT rev,(SELECT MAX(updated) FROM schedule_reviews WHERE school=?) AS latest FROM schools WHERE id=? AND active=1')
  .bind(user.school,user.school).first<{rev:number;latest:number|null}>();
 if(!head)return forbidden();
 if(write&&head.rev!==body.rev)return stale();
 const token=[today,head.rev,head.latest||0,user.stamp].join('/');
 if(!write&&body.seen===token)return {same:true,token,rev:head.rev};
 const source=await load(head.rev);
 if(!source)return stale();
 const {book,actor}=source;
 const groups=detectReviews(book,today,cutoff,policy).filter(g=>[...g.subjects].some(s=>visible(actor,s)));
 const existing=new Map<string,Saved>();
 if(groups.length){
  const result=await db.prepare('SELECT topic,version,state,updated FROM schedule_reviews WHERE school=?').bind(actor.school).all<Saved>();
  for(const v of result.results)existing.set(v.topic,v)
 }
 const list=[];
 for(const group of groups){
  const {kind,subjects,patterns,people,distinct}=group;
  const topic=await hash([actor.school,kind,[...people].sort(),[...subjects].sort()]);
  if(write&&body.topic!==topic)continue;
  const signature=await hash([...patterns].sort());
  const saved=existing.get(topic);
  const prior:State|undefined=saved&&JSON.parse(saved.state);
  const version=saved?.version||0;
  const state:State=prior&&(prior.signature===signature||prior.decision==='distinct'&&distinct)?prior:{signature,decision:'',responses:[]};
  const done=closedDecision(state.decision);
  if(write){
   if(!director&&done)return stale();
   if(body.signature!==signature||body.version!==version||done!==(operation==='reopen'))return stale();
   if(operation==='distinct'&&!distinct)return forbidden();
   const opinion={by:actor.id,label:actor.label,choice:operation,note:(body.note as string).trim(),at:Date.now()};
   if(director)state.decision=operation==='reopen'?'':operation;
   state.signature=signature;
   state.responses=state.responses.filter(x=>x.by!==actor.id);
   if(operation!=='reopen')state.responses.push(opinion);
   // The schedule and the caller's assignment must still match. A late reply
   // must never overwrite another person's response or reopen a resolved item.
   const result=await db.prepare(`INSERT INTO schedule_reviews(school,topic,version,updated,state)
    SELECT ?,?,?,MAX(?,COALESCE((SELECT MAX(updated)+1 FROM schedule_reviews WHERE school=?),0)),?
    WHERE EXISTS(SELECT 1 FROM schools s JOIN members m ON m.school=s.id
     WHERE s.id=? AND s.active=1 AND s.rev=? AND m.id=? AND m.stamp=? AND m.role=?)
    AND COALESCE((SELECT version FROM schedule_reviews WHERE school=? AND topic=?),0)=?
    ON CONFLICT(school,topic) DO UPDATE SET version=excluded.version,updated=excluded.updated,state=excluded.state`)
    .bind(actor.school,topic,version+1,Date.now(),actor.school,JSON.stringify(state),actor.school,head.rev,actor.id,actor.stamp,actor.role,actor.school,topic,version).run();
   if(!result.meta.changes)return stale();
   return {ok:true}
  }
  if(done&&!director)continue;
  const details=group.examples.map(item=>{
   const parts=item.parts.filter(p=>visible(actor,p.sub)).map(p=>{
     if(director)return p;
     const copy={...p};delete copy.rowId;return copy
   });
   if(!parts.length)return null;
   if(parts.length!==item.parts.length)return {date:item.date,parts};
   return {...item,parts}
  }).filter(x=>x!==null).sort((a,b)=>a.date.localeCompare(b.date));
  if(!details.length)continue;
  const responses=state.responses.filter(x=>director||x.by===actor.id)
   .map(({by,label,choice,note,at})=>({mine:by===actor.id,label,choice,note,at}));
  const status=state.decision||(responses.length?'reviewed':'waiting');
  list.push({kind,topic,signature,version,done,status,distinct:director&&distinct,
   details:details.slice(0,12),more:details.length>12,days:director?group.dates.size:new Set(details.map(x=>x.date)).size,responses})
 }
 if(write)return forbidden();
 list.sort((x,y)=>priority[x.kind]-priority[y.kind]||x.details[0].date.localeCompare(y.details[0].date));
 return {token,rev:head.rev,list}
}
