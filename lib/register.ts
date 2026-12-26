import {validCard,cardVersion} from './school-link.ts';
import {driveRequest,driveTick} from './drive.ts';
import {DriveFailure} from './drive-api.ts';
import {messageRequest} from './messages.ts';
import {reviewRequest} from './reviews.ts';
import { loadParts, fullBook, laneFor, persist, usage, SectionTooLarge } from "./parts.ts";
import type { Head, Edit } from "./parts.ts";
import {z} from "zod";
import {officialHolidayYear,cachedHolidayDays} from "./official-holidays.ts";
import {holidayBaseline} from "./holiday-baseline.ts";
import {annualSnapshot,issueParentShare,listParentShares,inspectParentShares,revokeParentShare,shareHolidays,trimCalendar} from "./parent-share.ts";
import {retainSchool,retentionStart,trimBook} from "./retention.ts";

type Person={id:string;uid:string;email:string;school:string;role:string;mask:number;label:string;stamp:string};
type School=Head & {id:string;label:string;rev:number;book:string;updated:number;retained_from:string};
type Entry={row:Row; bookings:Booking[]};
type EnrollmentKind='new'|'add'|'drop'|'exit'|'review';
type EnrollmentEvent={day:string;name:string;tag?:string;sub:number;kind:EnrollmentKind;studentKey?:string;firstOn?:string};
export type Book={needsSetup?:true;features?:z.infer<typeof featuresSchema>;separateStudents?:[string,string][];originals?:z.infer<typeof originalGrid>[];pastCourses?:z.infer<typeof pastCourse>[];roomPlans?:ClassroomPlan[];removedSubjects?:number[];camps?:Camp[];db:Row[];settings:Room[];bookings:Booking[];lessonUpdates?:LessonUpdate[];enrollmentEvents?:EnrollmentEvent[];closures?:Closure[];holidayOpenDays?:string[]};
const uuid=()=>crypto.randomUUID();
const rooms=['영어 랩실','수학','리드인','기타'] as const;
function empty():Book{return {db:[],settings:rooms.map(name=>({name,limit:0,duration:name===rooms[0]?50:60,open:780,close:1140})),bookings:[]}}
const integer=(lo:number,hi:number)=>z.number().int().min(lo).max(hi);
const id=integer(1,2147483647),minute=integer(0,1439),duration=integer(1,720),subject=integer(0,30);
const subjectMask=integer(1,0x7fffffff);
const catalogChange=z.discriminatedUnion('kind',[
 z.object({kind:z.literal('add'),name:z.string().max(80)}).strict(),
 z.object({kind:z.literal('rename'),sub:subject,name:z.string().max(80)}).strict(),
 z.object({kind:z.literal('remove'),sub:subject}).strict(),
 z.object({kind:z.literal('restore'),sub:subject}).strict()
]);
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{const t=Date.parse(s);return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s&&s>='1900-01-01'&&s<'2201-01-01'});
const line=z.string().trim().min(1).max(60);
const closure=z.object({start:date,end:date,label:line,sub:subject.optional()}).strict().refine(r=>r.end>=r.start);
const closures=z.array(closure).max(1000);
const holidayOpenDays=z.array(date).max(1000).refine(ds=>new Set(ds).size===ds.length);
type Closure=z.infer<typeof closure>;
const coord=z.object({c:integer(0,9),y:integer(0,1000),h:integer(1,10)}).strict();
const key=z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
const rule=z.object({id:key,kind:z.enum(['check','video','task']),start:minute.nullish(),offset:integer(-720,720),text:z.string().max(500),sound:z.boolean(),date:date.nullish(),from:date.optional(),until:date.optional(),skip:z.array(date).max(200).optional(),noNotify:z.literal(true).optional(),move:integer(-6,6).optional(),independent:z.literal(true).optional()}).strict();
const campDays=z.array(integer(0,6)).min(1).max(7).refine(a=>new Set(a).size===a.length);
const campDuration=integer(1,1440);
const campSlot=z.object({days:campDays,start:minute,length:campDuration,limit:integer(0,500)}).strict();
const campInfo=z.object({
 title:line,teacher:z.string().trim().max(30),sub:subject,from:date,to:date,
 slots:z.array(campSlot).min(1).max(20),makeup:z.enum(['none','period','open'])
}).strict();
type Camp=z.infer<typeof campInfo>&{id:string;ended?:string;changes:{ts:number;by:string;message:string;directorOnly?:true}[]};
const campEntry=z.object({
 key:z.string().uuid(),slot:integer(0,19),dates:z.array(date).min(1).max(366),
 mode:z.enum(['keep','skip','move']),time:minute.optional(),guest:z.literal(true).optional()
}).strict();
const campMember=z.union([
 z.object({id}).strict(),
 z.object({name:line.max(20),tag:line.max(16).optional()}).strict()
]);
const campCommand=z.discriminatedUnion('kind',[
 z.object({kind:z.literal('create'),info:campInfo}).strict(),
 z.object({kind:z.literal('correct'),key:z.string().uuid(),title:line,teacher:z.string().trim().max(30),sub:subject}).strict(),
 z.object({kind:z.literal('limit'),key:z.string().uuid(),slot:integer(0,19),limit:integer(0,500)}).strict(),
 z.object({kind:z.literal('assign'),key:z.string().uuid(),slot:integer(0,19),from:date,to:date,days:campDays,
  members:z.array(campMember).min(1).max(200),mode:z.enum(['keep','skip','move']),time:minute.optional()}).strict(),
 z.object({kind:z.literal('leave'),key:z.string().uuid(),id,from:date}).strict(),
 z.object({kind:z.literal('end'),key:z.string().uuid(),from:date}).strict(),
 z.object({kind:z.literal('delete'),key:z.string().uuid()}).strict()
]);
const row=z.object({
 camp:campEntry.optional(),
 id,name:line,tag:z.string().trim().min(1).max(16).optional(),sub:subject,w:integer(0,6),duration:campDuration,once:z.boolean().optional(),start:date,end:date.nullish(),
 times:z.record(date,minute),special:z.record(date,minute),marks:z.record(date,z.enum(['p','x','o','n'])),
 // Minutes carried from an expired advance session, without the expired date.
 makeupCredit:z.record(date,z.object({total:campDuration,minutes:campDuration}).strict()).optional(),
 videoMarks:z.record(date,z.enum(['p','x'])).optional(),
 countDay:integer(1,31).optional(),studentKey:z.string().uuid().optional(),family:z.string().max(160).optional(),tint:integer(0,5).optional(),
 alerts:z.array(rule).max(200).optional(),handled:z.record(z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}_[a-zA-Z0-9_-]+$/),z.union([integer(0,1450),z.literal("done")])).optional(),
 notes:z.record(date,z.string().trim().min(1).max(350)).optional(),
 memoLog:z.record(date,z.object({raw:z.string().max(350),ts:integer(0,Number.MAX_SAFE_INTEGER)}).strict()).optional(),
 source:coord.extend({cells:z.array(coord).min(1).max(12)}).optional(),
 withdrawn:z.literal(true).optional(),estimated:z.boolean().optional(),provisional:z.boolean().optional(),unknown:z.boolean().optional()
}).strict();
const booking=z.object({id,from:date,date,start:minute,name:line,sub:subject,length:campDuration,
 split:z.object({total:campDuration,done:z.boolean()}).strict().optional()}).strict();
const room=z.object({name:line.max(20),limit:integer(0,500),duration,open:minute,close:integer(1,1440)}).strict();
type Row=z.infer<typeof row>;type Booking=z.infer<typeof booking>;type Room=z.infer<typeof room>;
const entry=z.object({row,bookings:z.array(booking)}).strict()
 .refine(e=>!!e.row.camp||e.row.duration<=720&&e.bookings.every(k=>k.length<=720));
const change=z.object({id,before:entry.nullable(),after:entry.nullable()}).strict();
const roomChange=z.object({sub:subject,before:room,after:room}).strict();
const roomChoiceList=z.array(z.object({w:integer(0,6),room:key.nullable(),version:z.string().uuid().optional()}).strict()).max(7);
const delta=z.object({rows:z.array(change).max(4000),rooms:z.array(roomChange).max(31),closures:z.object({before:closures,after:closures}).strict().optional(),holidayOpenDays:z.object({before:holidayOpenDays,after:holidayOpenDays}).strict().optional(),initial:z.boolean().optional(),roomChoices:roomChoiceList.optional(),enroll:z.object({group:z.string().max(160),link:id.nullable(),roomChoices:roomChoiceList.optional()}).strict().optional()}).strict();
const ident=z.string().uuid();

// An assignment references the stable lesson, never a student name or an account.
const classroom=z.object({key,name:line.max(30),tone:integer(0,7),limit:integer(0,500)}).strict();
const classroomDay=z.object({w:integer(0,6),rooms:z.array(classroom).max(100),seats:z.array(z.tuple([id,key,key])).max(10000)}).strict();
const classroomMove=z.object({id,token:key,w:integer(0,6),time:minute,was:minute,length:duration}).strict();
const classroomPlan=z.object({
 sub:subject,from:date,once:z.boolean(),days:z.array(classroomDay).length(7),
 moves:z.array(classroomMove).max(2000),draft:z.boolean(),version:ident.optional(),base:ident.optional()
}).strict().refine(p=>{
 if(!p.draft&&(p.moves.length||p.base))return false;
 if(new Set(p.days.map(x=>x.w)).size!==7||new Set(p.moves.map(m=>m.id)).size!==p.moves.length)return false;
 const seen=new Set<number>();
 return p.days.every(d=>{
  const keys=new Set(d.rooms.map(x=>x.key));
  if(keys.size!==d.rooms.length||new Set(d.rooms.map(x=>x.name.normalize('NFC'))).size!==d.rooms.length)return false;
  for(const [n,k] of d.seats){if(!keys.has(k)||seen.has(n))return false;seen.add(n)}
  return true
 })
});
type ClassroomPlan=z.infer<typeof classroomPlan>;
const classroomChanges=z.discriminatedUnion('mode',[
 z.object({mode:z.literal('pin'),sub:subject}).strict(),
 z.object({mode:z.literal('discard'),sub:subject}).strict(),
 z.object({mode:z.enum(['draft','publish']),plan:classroomPlan}).strict()
]);
const classroomHistory=z.array(classroomPlan).max(3000).refine(plans=>new Set(plans.map(x=>x.sub+'/'+(x.draft?'draft':x.from+'/'+x.once))).size===plans.length);

// These read-only sections never enter a teacher's attendance payload or patch.
const originalGrid=z.object({
 sub:subject,title:line,asOf:date,imported:z.boolean(),
 entries:z.array(z.object({id,w:integer(0,6),name:line,tag:line.optional(),time:minute,length:campDuration,
  cells:z.array(coord).max(12).optional(),ended:z.boolean().optional(),pending:z.boolean().optional(),
  column:integer(0,100),label:line.optional()}).strict()).min(1).max(10000)
}).strict();
const originalsSchema=z.array(originalGrid).max(31).refine(x=>new Set(x.map(a=>a.sub)).size===x.length);
const pastCourse=z.object({
 key:ident,sub:subject,title:line,day:date,kept:z.boolean(),
 rows:z.array(row).min(1).max(10000),bookings:z.array(booking)
}).strict().refine(a=>a.rows.every(r=>r.sub===a.sub&&!r.camp)&&a.bookings.every(k=>k.sub===a.sub));
const pastSchema=z.array(pastCourse).max(10000).refine(x=>new Set(x.map(a=>a.key)).size===x.length);
function captureOriginal(b:Book,sub:number,asOf=kstDay()){
 if(b.originals?.some(x=>x.sub===sub)||!b.settings[sub])return;
 const rows=b.db.filter(x=>x.sub===sub&&!x.camp&&!x.once&&!x.withdrawn);
 const imported=rows.some(r=>r.source);
 const layout=b.roomPlans?.filter(p=>p.sub===sub&&!p.once&&!p.draft&&p.from<=asOf).sort((a,b)=>b.from.localeCompare(a.from))[0];
 const entries=rows.filter(r=>imported?!!r.source:onDay(r,nextWeekday(asOf,r.w))).map(r=>{
  const d=layout?.days.find(x=>x.w===r.w);
  const seat=d?.seats.find(([n,,tok])=>n===r.id&&tok===roomToken(r));
  const index=seat?d!.rooms.findIndex(a=>a.key===seat[1]):-1;
  const cells=r.source?.cells||(r.source?[{h:r.source.h,y:r.source.y,c:r.source.c}]:undefined);
  return {id:r.id,w:r.w,name:r.name,tag:r.tag,ended:!!r.end,pending:r.provisional,
   time:Math.max(0,at({...r,special:{}},nextWeekday(r.start>asOf?r.start:asOf,r.w))),length:r.duration,
   cells:cells?.map(c=>({h:c.h,y:c.y,c:c.c})),column:index+1,label:index>=0?d!.rooms[index].name:undefined}
 });
 if(entries.length)(b.originals??=[]).push(originalGrid.parse({sub,title:b.settings[sub].name,asOf,imported,entries}))
}
function protectLater(r:Row,d:string){
 if(Object.keys(r.times).some(x=>x>d&&x>kstDay()))reject(422,'이후에 예약된 등원 시간이 있어요. 예약을 확인한 뒤 해당 날짜부터 변경해 주세요.')
}
function preserveBeforePatch(b:Book,before:Row,after:Row|null){
 if(before.once||before.camp||before.withdrawn)return;
 const old=before.times;
 if(after){
  if(before.end!==after.end&&after.end)protectLater(before,after.end);
  const lost=Object.keys(old).filter(d=>d>kstDay()&&after.times[d]===undefined);
  if(lost.some(d=>Object.keys({...old,...after.times}).some(a=>a<d&&old[a]!==after.times[a])||
   b.roomPlans?.some(p=>!p.draft&&!p.once&&p.sub===before.sub&&nextWeekday(p.from,before.w)===d)))
    reject(422,'예약된 시간은 지울 수 없어요. 새로고침 후 해당 날짜에서 변경해 주세요.');
  if(before.name===after.name&&before.tag===after.tag&&before.duration===after.duration&&before.w===after.w&&before.end===after.end&&eq(before.times,after.times)&&eq(before.source,after.source))return
 }
 captureOriginal(b,before.sub)
}


const common={stamp:ident};
const studentChange=z.discriminatedUnion('kind',[
 z.object({kind:z.literal('correctSubject'),sub:subject}).strict(),
 z.object({kind:z.literal('removeEnrollment')}).strict(),
 z.object({kind:z.literal('rename'),name:line.max(20),tag:z.string().trim().max(16).optional()}).strict(),
 z.object({kind:z.literal('erasePast'),key:ident,confirm:z.literal(true)}).strict(),
 z.object({kind:z.literal('withdraw'),keep:z.boolean()}).strict(),
 z.object({kind:z.literal('link'),other:id}).strict(),
 z.object({kind:z.literal('separate'),other:id}).strict(),
 z.object({kind:z.literal('unseparate'),other:id}).strict(),
 z.object({kind:z.literal('finish'),from:date,session:date.optional(),waive:z.literal(true).optional()}).strict(),
 z.object({kind:z.literal('endWeekday'),from:date}).strict(),
 z.object({kind:z.literal('countDay'),day:integer(1,31)}).strict()
]);
const memoSchedule=z.discriminatedUnion('kind',[
 z.object({kind:z.literal('week'),from:date,days:z.array(integer(0,6)).min(1).max(7),time:minute.optional(),allTime:z.literal(true).optional(),roomChoices:roomChoiceList.optional()}).strict(),
 z.object({kind:z.literal('video'),from:date,to:date,time:minute,repeat:z.boolean(),ruleId:key.optional()}).strict()
]);
const editVideoChange=z.discriminatedUnion('kind',[
 z.object({kind:z.literal('time'),time:minute}).strict(),
 z.object({kind:z.literal('cancel')}).strict()
]);
const featuresSchema=z.object({video:z.boolean(),camp:z.boolean(),mail:z.boolean()}).strict();
const startCourse=z.object({
 name:z.string().max(80),minutes:integer(1,720),rooms:z.array(z.string().max(80)).min(1).max(100)
}).strict();
const requestBody=z.discriminatedUnion("action",[
 z.object({action:z.literal("initialize"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),courses:z.array(startCourse).min(1).max(31),features:featuresSchema}).strict(),
 z.object({action:z.literal("features"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),features:featuresSchema}).strict(),
 z.object({action:z.literal("read"),rev:integer(0,Number.MAX_SAFE_INTEGER).optional(),stamp:ident.optional(),partial:z.boolean().optional()}).strict(),
 z.object({action:z.literal("classrooms"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),change:classroomChanges}).strict(),
 z.object({action:z.literal("catalog"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),change:catalogChange}).strict(),
 z.object({action:z.literal("camp"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),confirm:z.boolean(),change:campCommand}).strict(),
 z.object({action:z.literal("save"),...common,delta,clientRev:integer(0,Number.MAX_SAFE_INTEGER).optional()}).strict(),
 z.object({action:z.literal("student"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),id,change:studentChange}).strict(),
 z.object({action:z.literal("memoSchedule"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),id,confirm:z.boolean(),change:memoSchedule}).strict(),
 z.object({action:z.literal("assignVideo"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),id,day:date,time:minute,repeat:z.boolean()}).strict(),
 z.object({action:z.literal("editVideo"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),id,ruleId:key,day:date,repeat:z.boolean(),change:editVideoChange}).strict(),
 z.object({action:z.literal("team"),...common}).strict(),
 z.object({action:z.literal("assign"),...common,target:ident,prior:ident,mask:subjectMask}).strict(),
 z.object({action:z.literal("remove"),...common,target:ident,prior:ident}).strict(),
]);
class Notice extends Error{status:number;constructor(status:number,text:string){super(text);this.status=status}}
function reject(status:number,text:string):never{throw new Notice(status,text)}
function deny():never{return reject(403,"이 계정에는 권한이 없어요. 원장님께 아이디와 담당 과목을 확인해 주세요.")}
function conflict():never{return reject(409,"같은 기록이 다른 기기에서 바뀌었어요. 최신 내용을 확인하고 다시 선택해 주세요.")}
function invalid():never{return reject(422,"입력한 기록을 확인해 주세요. 변경 내용은 저장되지 않았어요.")}
const owns=(p:Person)=>p.role==="director";

const allowed=(p:Person,s:number)=>!!(p.mask&(1<<s));
// Subject indices are stable. Retiring a subject never renumbers a class
// or reuses a teacher's permission bit for a different subject.
function activeMask(b:Book){
 return b.settings.reduce((mask,_,i)=>b.removedSubjects?.includes(i)?mask:mask|(1<<i),0)
}
function scopePerson(p:Person,b:Book){
 const active=activeMask(b);
 return {...p,mask:owns(p)?active:p.mask&active}
}
async function requireActiveMask(db:D1Database,school:string,mask:number){
 const result=await db.prepare('SELECT book FROM schools WHERE id=? AND active=1').bind(school).first<{book:string}>();
 if(!result)deny();
 if((activeMask(JSON.parse(result.book))&mask)!==mask)reject(422,'사용 중인 과목만 선택해 주세요. 과목 목록을 다시 확인해 주세요.');
 return mask
}
const subjectTitle=(name:string,i:number)=>i===0&&name==='영어 랩실'?'영어':name;
async function manageCatalog(db:D1Database,b:Book,p:Person,c:z.infer<typeof catalogChange>){
 if(!owns(p))deny();
 const names=b.settings.map((room,i)=>subjectTitle(room.name,i)),removed=new Set(b.removedSubjects||[]);
 const index=c.kind==='add'?names.length:c.sub;
 if(c.kind!=='add'&&(!b.settings[index]||removed.has(index)!==(c.kind==='restore')))conflict();
 if(c.kind==='remove'){
  if(names.length-removed.size<=1)reject(422,'과목은 한 개 이상 남겨 주세요.');
  if(b.db.some(x=>x.sub===index)||b.bookings.some(x=>x.sub===index)||b.camps?.some(x=>x.sub===index)||b.closures?.some(x=>x.sub===index))
   reject(422,'이 과목에 연결된 수업, 특강, 보강 또는 휴원일이 있어요. 기록을 보호하기 위해 삭제할 수 없어요.');
  const linked=await db.prepare("SELECT id FROM members WHERE school=? AND role='teacher' AND (mask & ?)<>0 LIMIT 1").bind(p.school,1<<index).first();
  if(linked)reject(422,'담당 선생님이 있어요. 학원 관리에서 선생님의 담당 과목을 먼저 변경해 주세요.');
  removed.add(index)
 }else if(c.kind==='restore'){
  removed.delete(index)
 }else{
  const name=c.name.normalize('NFKC').trim().replace(/\s+/g,' ');
  if(!/^[가-힣A-Za-z0-9][가-힣A-Za-z0-9 ·+()._/-]{0,19}$/.test(name))
   reject(422,'과목명은 한글, 영문, 숫자로 시작하는 20자 이내로 입력해 주세요.');
  const key=(s:string)=>s.replace(/\s/g,'').toLowerCase();
  if(['전체','전체과목','영어랩실'].includes(key(name)))reject(422,'다른 과목명을 입력해 주세요. 영어 랩실은 ‘영어’로 표시해요.');
  const dup=names.findIndex((s,i)=>i!==index&&key(s)===key(name));
  if(dup>=0)reject(422,removed.has(dup)?'삭제한 과목에 같은 이름이 있어요. 목록에서 복원해 주세요.':'같은 이름의 과목이 있어요.');
  if(c.kind==='add'){
   if(names.length>=31)reject(422,'과목은 삭제한 과목을 포함해 31개까지 관리할 수 있어요. 삭제한 과목을 복원해 이름을 변경해 주세요.');
   b.settings.push({name,limit:0,duration:60,open:780,close:1140})
  }else b.settings[index].name=!b.features&&index===0&&name==='영어'?rooms[0]:name
 }
 if(removed.size)b.removedSubjects=[...removed];else delete b.removedSubjects
}
const editableClosure=(p:Person,c:Closure)=>owns(p)?c.sub===undefined:c.sub!==undefined&&allowed(p,c.sub);
const eq=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const addMember="INSERT INTO members(id,email,uid,school,role,mask,label,stamp,created) VALUES(?,?,?,?,?,?,?,?,?)";
async function team(db:D1Database,p:Person){
 if(!owns(p))deny();
 const staff=await db.prepare("SELECT m.id,m.label,COALESCE(l.handle,m.email) AS email,m.mask,m.stamp,COALESCE(l.seen,m.uid IS NOT NULL) AS joined,l.handle FROM members m LEFT JOIN logins l ON l.member=m.id WHERE m.school=? AND m.role='teacher' ORDER BY created").bind(p.school).all();
 return {staff:staff.results}
}
function view(p:Person,s:School,same:boolean,b:Book=empty(),size?:number){
 const meta={stamp:p.stamp,school:s.label,role:p.role,host:false,mask:p.mask,label:p.label,email:p.email,rev:s.rev,updated:s.updated,retainedFrom:s.retained_from};
 if(same)return {...meta,same:true};

 p=scopePerson(p,b);
 meta.mask=p.mask;
 const defaults=empty().settings;
 let enrollmentEvents;
 if(owns(p)){
  const active=new Map<string,Set<number>>();
  for(const r of b.db)if(r.studentKey&&enrolled(r,kstDay())){
   if(!active.has(r.studentKey))active.set(r.studentKey,new Set());
   active.get(r.studentKey)!.add(r.sub)
  }
  enrollmentEvents=(b.enrollmentEvents||[]).map(({studentKey,...event})=>({...event,current:studentKey?[...(active.get(studentKey)||[])].sort():event.kind==='exit'?[]:null}))
 }
 const welcome=teacherWelcome(b,p,kstDay());
 const welcomeTasks=owns(p)?undefined:welcome,directorWelcome=owns(p)?welcome:undefined;
 const lessonUpdates=b.lessonUpdates?.filter(e=>allowed(p,e.sub));
 return {...meta,needsSetup:!!b.needsSetup,features:b.features,separateStudents:owns(p)?b.separateStudents:undefined,originals:owns(p)?b.originals:undefined,pastCourses:owns(p)?b.pastCourses:undefined,roomPlans:b.roomPlans?.filter(x=>allowed(p,x.sub)&&(!x.draft||owns(p))),removedSubjects:owns(p)?b.removedSubjects:undefined,camps:b.camps?.filter(c=>allowed(p,c.sub)).map(c=>owns(p)?c:{...c,changes:c.changes.filter(item=>!item.directorOnly)}),enrollmentEvents,welcomeTasks,directorWelcome,lessonUpdates,used:owns(p)?usage(size||s.packed_bytes):undefined,book:{closures:(b.closures||[]).filter(c=>c.sub===undefined||allowed(p,c.sub)),holidayOpenDays:b.holidayOpenDays||[],db:b.db.filter(r=>allowed(p,r.sub)),bookings:b.bookings.filter(k=>allowed(p,k.sub)),settings:b.settings.map((r,i)=>owns(p)||allowed(p,i)?r:{...defaults[3],name:""})}}
}
const onDay=(r:Row,d:string)=>r.camp?r.camp.dates.includes(d):r.start<=d&&(!r.end||r.end>d)&&new Date(d).getUTCDay()===r.w;
function at(r:Row,d:string){const t=Object.keys(r.times).filter(x=>x<=d).sort().at(-1);return r.special[d]??(t?r.times[t]:-1)}
function sameLearner(a:Row,b:Row){
 if(a.id===b.id)return true;
 if(a.studentKey&&b.studentKey)return a.studentKey===b.studentKey;
 if(a.tag||b.tag)return a.name===b.name&&!!a.tag&&a.tag===b.tag;
 return a.name===b.name
}
// Keep the cost of a normal roll call proportional to edited dates, even
// when years of completed special lessons are retained for attendance history.
function affectedAttendanceDays(patch:z.infer<typeof delta>){
 if(patch.initial||patch.rooms.length||patch.closures||patch.holidayOpenDays)return;
 const days=new Set<string>();
 for(const {before,after} of patch.rows){
  if(!before||!after)return;
  const {marks:oldMarks,notes:notes1,memoLog:log1,handled:h1,videoMarks:v1,...a}=before.row;
  const {marks,notes:notes2,memoLog:log2,handled:h2,videoMarks:v2,...b}=after.row;
  if(!eq(a,b))return;
  for(const d of [...Object.keys(oldMarks),...Object.keys(marks)])if(oldMarks[d]!==marks[d])days.add(d);
  if(!eq(before.bookings,after.bookings))for(const k of [...before.bookings,...after.bookings])days.add(k.date)
 }
 return days
}
// Special lessons are independent attendance rows. Regular schedules always remain
// intact. A temporary change applies only on an actual, open, assigned date.
function campOverride(b:Book,r:Row,d:string){
 if(r.once||!b.camps?.length)return;
 return b.db.find(x=>x.camp&&x.camp.mode!=='keep'&&x.sub===r.sub&&
   sameLearner(x,r)&&x.camp.dates.includes(d)&&!isClosed(b,r.sub,d))?.camp
}
function campDayList(info:z.infer<typeof campInfo>,slot:number){
 const result:string[]=[];
 for(let d=info.from;d<=info.to;d=offsetDay(d,1))if(info.slots[slot].days.includes(weekday(d)))result.push(d);
 return result
}
// A seat that was freed by a temporary skip or move may have been filled
// meanwhile. Check the restored regular class before releasing the assignment.
function campRestorations(prior:Book,next:Book){
 const released=new Map<string,Row[]>(),today=kstDay();
 const remaining=new Map(next.db.filter(x=>x.camp).map(x=>[x.id,new Set(x.camp!.dates)]));
 for(const r of prior.db){
  if(!r.camp||r.camp.mode==='keep')continue;
  for(const d of r.camp.dates){
   if(d<today||remaining.get(r.id)?.has(d)||isClosed(prior,r.sub,d))continue;
   if(!released.has(d))released.set(d,[]);
   released.get(d)!.push(r)
  }
 }
 return released
}
function validateCamps(b:Book,p:Person,checkDays?:Set<string>,restored?:Map<string,Row[]>){
 if(!b.camps?.length&&!restored?.size)return;
 const byDay=new Map<string,Row[]>(),lookup=new Map(b.db.map(r=>[r.id,r]));
 const camps=new Map((b.camps||[]).map(c=>[c.id,c])),base:Row[]=[],videos:{r:Row,a:VideoRule}[]=[];
 for(const r of b.db){
  if(r.withdrawn)continue;
  if(!r.camp){
   base.push(r);
   for(const a of lessonRules(r))if(a.kind==='video'&&a.start!=null)videos.push({r,a});
   continue
  }
  for(const d of r.camp.dates){
   if(checkDays&&!checkDays.has(d)||isClosed(b,r.sub,d))continue;
   if(!byDay.has(d))byDay.set(d,[]);
   byDay.get(d)!.push(r)
  }
 }
 for(const d of restored?.keys()||[])if(!byDay.has(d))byDay.set(d,[]);
 for(const [d,active] of byDay){
  type Block={r:Row;start:number;end:number;kind:string;changed:boolean};
  const blocks:Block[]=[],counts=new Map<string,number>();
  for(const r of active){
   const tag=r.camp!,slot=camps.get(tag.key)?.slots[tag.slot];
   if(!slot)invalid();
   const key=tag.key+'/'+tag.slot,n=(counts.get(key)||0)+1;
   counts.set(key,n);
   if(slot.limit&&n>slot.limit)reject(422,d+' 특강 정원 '+slot.limit+'명을 넘어요. 인원이나 정원을 확인해 주세요.');
   if(active.some(x=>x!==r&&x.camp!.key===tag.key&&x.camp!.slot===tag.slot&&sameLearner(x,r)))
    reject(422,d+' 같은 학생이 이미 이 시간에 배정되어 있어요.');
   blocks.push({r,start:slot.start,end:slot.start+slot.length,kind:'특강',changed:true})
  }
  for(const r of base){
   if(!onDay(r,d)||isClosed(b,r.sub,d))continue;
   const overrides=r.once?[]:active.filter(x=>x.sub===r.sub&&x.camp!.mode!=='keep'&&sameLearner(r,x));
   if(overrides.length>1)reject(422,d+' 정규수업 조정이 중복돼요. 한 시간대에서만 조정해 주세요.');
   const t=overrides[0]?.camp;
   if(t?.mode==='skip'){
    if(r.marks[d])reject(422,d+' 정규수업에 이미 출결이 있어 쉬는 날로 바꿀 수 없어요.');
    continue
   }
   if(['x','o','n'].includes(r.marks[d]))continue;
   const start=t?.time??at(r,d);
   if(t&&start+r.duration>1440)reject(422,d+' 정규수업 종료 시간을 확인해 주세요.');
   const returned=!r.once&&restored?.get(d)?.some(x=>x.sub===r.sub&&sameLearner(r,x));
   blocks.push({r,start,end:start+r.duration,kind:returned?'복귀할 정규수업':'수업',changed:!!t||!!returned})
  }
  for(const k of b.bookings)if(k.date===d&&lookup.has(k.id))
   blocks.push({r:lookup.get(k.id)!,start:k.start,end:k.start+k.length,kind:'보강',changed:false});
  for(const x of blocks){
   if(!x.changed)continue;
   const cap=b.settings[x.r.sub].limit;
   const who=(allowed(p,x.r.sub)?x.r.name+(x.r.tag?' ('+x.r.tag+')':'')+' · ':'')+(x.kind==='복귀할 정규수업'?'원래 시간으로 돌아갈 정규수업이 ':'');
   const events:number[][]=[];
   for(const o of blocks){
    if(o===x)continue;
    if(o.r.provisional&&o.r.special[d]===undefined&&(sameLearner(o.r,x.r)||cap&&o.r.sub===x.r.sub))
     reject(422,d+' 시간이 정해지지 않은 수업이 있어요. 먼저 시간을 확인해 주세요.');
    if(o.end<=x.start||x.end<=o.start)continue;
    if(sameLearner(o.r,x.r))reject(422,d+' '+who+(o.kind==='수업'?'기존 수업':o.kind)+'과 시간이 겹쳐요. 날짜나 정규수업 조정을 확인해 주세요.');
    if(cap&&o.r.sub===x.r.sub&&(o.kind==='보강'||!['x','o','n'].includes(o.r.marks[d])))
     events.push([Math.max(x.start,o.start),1],[Math.min(x.end,o.end),-1])
   }
   for(const {r,a} of videos)if(a.start!>=x.start&&a.start!<x.end&&sameLearner(r,x.r)&&!isClosed(b,r.sub,d)&&videoOn(r,a,d)){
    // A video in the same registration normally shares the classroom row.
    if(x.kind==='복귀할 정규수업'&&sameRegistration(r,x.r))continue;
    reject(422,d+' '+who+'개별 일정 시작 시간과 겹쳐요. 다른 시간을 골라 주세요.')
   }
   if(cap&&!['x','o','n'].includes(x.r.marks[d])){
    let count=1;
    for(const [,n]of events.sort((a,b)=>a[0]-b[0]||a[1]-b[1])){
     count+=n;
     if(count>cap)reject(422,d+' 교실 정원 '+cap+'명을 넘어요. 특강과 정규수업 인원을 확인해 주세요.')
    }
   }
  }
 }
}
function changeCamp(b:Book,p:Person,c:z.infer<typeof campCommand>){
 const today=kstDay();
 const info:Camp|undefined=c.kind==='create'?{...c.info,id:uuid(),changes:[]}:b.camps?.find(x=>x.id===c.key);
 if(!info||!allowed(p,info.sub)||!['teacher','director'].includes(p.role))deny();
 const rows=b.db.filter(x=>x.camp?.key===info.id);
 const lastActive=info.ended?offsetDay(info.ended,-1):info.to;
 let message='',count=0,first='',last='';
 if(c.kind==='create'){
  if(info.to<info.from||info.to>offsetDay(info.from,365))reject(422,'특강 기간은 시작일부터 최대 366일까지로 정해 주세요.');
  for(const [i,s] of info.slots.entries()){
   if(s.start+s.length>1440)reject(422,(i+1)+'번째 시간대는 당일 밤 12시까지 마칠 수 있어요.');
   const days=campDayList(info,i).filter(d=>!isClosed(b,info.sub,d));
   if(!days.length)reject(422,(i+1)+'번째 시간대에 수업일이 없어요. 요일과 휴원일을 확인해 주세요.');
   if(info.slots.slice(0,i).some(o=>o.start===s.start&&days.some(d=>o.days.includes(weekday(d)))))
    reject(422,'같은 요일에 시작 시간이 중복돼요.');
   count+=days.length
  }
  (b.camps??=[]).push(info);
  message='시간표 생성 · 총 '+count+'회'
 }else if(c.kind==='correct'){
  if(!owns(p))deny();
  if(!allowed(p,c.sub))reject(422,'사용 중인 과목을 선택해 주세요.');
  if(info.sub!==c.sub){
   if(rows.some(r=>r.camp!.mode!=='keep'))
    reject(422,'정규수업을 쉬거나 시간을 조정한 배정이 있어요. 해당 배정을 먼저 확인해 주세요.');
   for(const [i,slot] of info.slots.entries()){
    if(!campDayList(info,i).some(d=>!isClosed(b,c.sub,d)))reject(422,(i+1)+'번째 시간대에 수업일이 없어요. 새 과목의 휴원일을 확인해 주세요.');
   }
   if(rows.some(r=>r.camp!.dates.some(d=>isClosed(b,r.sub,d)!==isClosed(b,c.sub,d))))
    reject(422,'두 과목의 휴원일이 달라 학생의 특강 날짜가 달라져요. 휴원일이나 배정을 먼저 확인해 주세요.');
   transferSubject(b,rows,c.sub);
   info.sub=c.sub;
   // The previous history can contain names no longer assigned to this class.
   for(const entry of info.changes)entry.directorOnly=true
  }
  info.title=c.title;info.teacher=c.teacher;
  message='특강 이름·과목·담당 정보 수정'
 }else if(c.kind==='assign'){
  const slot=info.slots[c.slot];
  if(!slot||lastActive<today||c.from<info.from||c.to>lastActive||c.to<c.from||
    c.days.some(w=>!slot.days.includes(w))||(c.mode==='move')!==(c.time!==undefined))invalid();
  const dates=campDayList(info,c.slot).filter(d=>c.from<=d&&d<=c.to&&c.days.includes(weekday(d)));
  const open=dates.filter(d=>!isClosed(b,info.sub,d));
  if(!open.length)reject(422,'선택한 기간에 수업일이 없어요. 요일과 휴원일을 확인해 주세요.');
  first=open[0];last=open.at(-1)!;count=open.length;
  let next=Math.max(0,...b.db.map(x=>x.id))+1;
  const names:string[]=[];
  for(const member of c.members){
   let name:string,tag:string|undefined,studentKey:string|undefined,guest:true|undefined;
   if('id' in member){
    const source=b.db.find(x=>x.id===member.id);
    if(!source||!allowed(p,source.sub)||source.withdrawn||(!source.camp&&!enrolled(source,today)))deny();
    name=source.name;tag=source.tag;studentKey=source.studentKey;guest=source.camp?.guest
   }else{
    name=member.name;tag=member.tag;guest=true;
    if(b.db.some(x=>allowed(p,x.sub)&&!x.withdrawn&&(x.camp||enrolled(x,today))&&x.name===name&&(!tag||(x.tag||'')===tag)))
     reject(422,'같은 이름이 있어요. 명단에서 선택하거나 동명이인 구분을 추가해 주세요.');
    studentKey=uuid()
   }
   const start=dates[0];
   const r:Row={id:next++,name,tag,studentKey,sub:info.sub,once:true,w:weekday(start),start,end:offsetDay(dates.at(-1)!,1),
    times:{[start]:slot.start},marks:{},special:{},duration:slot.length,
    camp:{key:info.id,slot:c.slot,dates,mode:c.mode,time:c.time,guest}};
   if(c.mode!=='keep'){
    const targets=b.db.filter(x=>!x.withdrawn&&!x.once&&x.sub===info.sub&&sameLearner(x,r)&&open.some(d=>onDay(x,d)));
    if(new Set(targets.map(x=>x.studentKey||studentGroup(x))).size>1)
     reject(422,name+' 학생의 정규수업이 여러 등록에 걸쳐 있어요. 동명이인 구분을 확인해 주세요.');
    if(!targets.length)reject(422,name+' 학생은 해당 날짜에 조정할 정규수업이 없어요. ‘그대로 유지’를 선택해 주세요.');
    if(targets.some(x=>open.some(d=>onDay(x,d)&&(x.marks[d]||x.special[d]!==undefined))))
     reject(422,name+' 학생의 출결 또는 개별 시간 변경이 이미 있어요. 정규수업을 유지하거나 기간을 바꿔 주세요.')
   }
   b.db.push(row.parse(r));
   names.push(name)
  }
  message=names.slice(0,3).join(', ')+(names.length>3?' 외 '+(names.length-3)+'명':'')+' 배정 · '+first.slice(5)+'부터 '+count+'회'+(c.mode==='skip'?' · 정규수업 휴강':c.mode==='move'?' · 정규 시간 조정':'')
 }else if(c.kind==='limit'){
  if(!info.slots[c.slot]||lastActive<today)invalid();
  info.slots[c.slot].limit=c.limit;
  message=c.limit?'정원 '+c.limit+'명으로 변경':'정원 제한 해제'
 }else{
  const affected=c.kind==='leave'?rows.filter(x=>x.id===c.id):rows;
  if(c.kind==='leave'&&!affected.length)conflict();
  const remove=new Set<number>();
  if(c.kind!=='delete'&&(c.from<info.from||c.from>lastActive))invalid();
  for(const r of affected){
   const keep=r.camp!.dates.filter(d=>c.kind!=='delete'&&d<c.from);
   if(Object.keys(r.marks).some(d=>!keep.includes(d))||b.bookings.some(k=>k.id===r.id&&!keep.includes(k.from)))
    reject(422,'출결이나 보강 기록이 있어요. 기록이 있는 날짜 다음 날부터 종료해 주세요.');
   if(c.kind==='end'&&info.makeup==='period'&&b.bookings.some(k=>k.id===r.id&&k.date>=c.from&&r.marks[k.from]==='x'))
    reject(422,'종료일 이후의 특강 보강 예약을 먼저 확인해 주세요.');
   count+=r.camp!.dates.length-keep.length;
   if(!keep.length)remove.add(r.id);
   else{r.camp!.dates=keep;r.end=offsetDay(keep.at(-1)!,1)}
  }
  b.db=b.db.filter(r=>!remove.has(r.id));
  if(c.kind==='delete'){
   b.camps=b.camps!.filter(x=>x.id!==info.id);
   message='시간표 삭제'
  }else if(c.kind==='end'){
   info.ended=c.from;message=c.from.slice(5)+'부터 특강 종료'
  }else{
   if(!count)reject(422,'선택한 날짜 이후에 배정된 수업이 없어요.');
   message=affected[0].name+' · '+c.from.slice(5)+'부터 배정 해제'
  }
 }
 info.changes.unshift({ts:Date.now(),by:owns(p)?'원장님':'선생님',message});
 info.changes.length=Math.min(info.changes.length,20);
 return {key:info.id,message,count,first,last}
}

// Completion follows the actual booked day, including a lesson taken in
// advance. Without a booking the original absence is the earliest date.
function checkCompletion(from:string,k:Booking|undefined,today:string){
 if((k?.date??from)>today)reject(422,k?'예약한 보강일 당일부터 완료할 수 있어요.':'결석일 전에는 먼저 보강 날짜와 시간을 예약해 주세요.')
}
// Legacy bookings keep their old format. A split is an explicit group of
// distinct dated sessions, all tied to a single original absence.
function bookingGroups(items:Booking[]){
 const map=new Map<string,Booking[]>();
 for(const k of items){
  const group=map.get(k.from)||[];
  group.push(k);map.set(k.from,group)
 }
 return map
}
function verifySessions(r:Row,items:Booking[],before?:Entry|null,school?:Book){
 const current=bookingGroups(items),prior=bookingGroups(before?.bookings||[]);
 const fail=()=>reject(422,'보강 연결이나 시간이 맞지 않아요. 남은 시간과 이미 처리한 날짜를 확인해 주세요.');
 if(school&&!eq(before?.row.makeupCredit,r.makeupCredit))fail();
 for(const d of new Set([...current.keys(),...prior.keys(),...Object.keys(r.makeupCredit||{})])){
  const group=current.get(d)||[],old=prior.get(d)||[],base=r.makeupCredit?.[d];
  const prev=old[0]?.split, split=group[0]?.split;
  if(prev){
   // A saved session may be reopened in place, never silently overwritten.
   for(const part of old)if(part.split?.done&&!group.some(k=>k.split&&k.date===part.date&&k.start===part.start&&k.length===part.length))fail();
   if(group.length&&(!split||prev.total!==split.total))fail();
   if(!group.length&&r.marks[d]==='o')fail()
  }
  if(!split&&!base){
   if(group.length>1)fail();
   continue
  }
  const total=split?.total??base!.total;
  if(!['x','o'].includes(r.marks[d])||(!r.camp&&total>720)||base&&base.total!==total)fail();
  if(school&&!prev&&!base&&total!==(old[0]?.length??before?.row.duration??r.duration))fail();
  let allocated=base?.minutes||0,done=allocated;
  const dates=new Set<string>();
  for(const k of group){
   if(!k.split||k.split.total!==total||dates.has(k.date)||k.start+k.length>1440)fail();
   dates.add(k.date);allocated+=k.length;
   if(k.split?.done){
    done+=k.length;
    if(school&&!old.some(p=>p.split?.done&&p.date===k.date&&p.start===k.start&&p.length===k.length)){
     checkCompletion(d,k,kstDay());
     if(isClosed(school,r.sub,k.date))reject(422,'휴원일에는 보강을 완료할 수 없어요.')
    }
   }
  }
  if(allocated>total||(done===total)!==(r.marks[d]==='o'))fail()
 }
}
function checkCompletedEdits(before:Entry|null,after:Entry,today:string){
 const r=after.row;
 const past=new Map(before?.bookings.map(k=>[k.from,k]));
 const current=new Map(after.bookings.map(k=>[k.from,k]));
 for(const d of Object.keys(r.marks)){
  if(r.marks[d]==='n'&&before?.row.marks[d]!=='n'&&before?.row.marks[d]!=='x')reject(422,'결석으로 기록된 수업만 보강 없음으로 처리할 수 있어요.');
  if(r.marks[d]!=='o')continue;
  const prior=past.get(d),next=current.get(d);
  if(next?.split)continue; // Each dated session was checked separately.
  // Preserve untouched historical records, including imported data.
  if(before?.row.marks[d]==='o'&&prior?.date===next?.date)continue;
  checkCompletion(d,next,today);
  if(prior&&prior.date>today&&!next)checkCompletion(d,prior,today)
 }
}
function checkBooking(b:Book,k:Booking){
 const start=k.start,end=start+k.length,s=b.settings[k.sub];
 if(start<s.open||end>s.close)reject(422,"교실의 보강 가능 시간을 확인해 주세요.");
 const events:number[][]=[];
 const lookup=new Map(b.db.map(r=>[r.id,r])),student=lookup.get(k.id);
 if(!student)invalid();
 if(isClosed(b,k.sub,k.date))reject(422,'휴원일에는 보강을 예약할 수 없어요. 다른 날짜를 골라 주세요.');
 if(b.db.some(r=>!r.withdrawn&&sameLearner(student,r)&&lessonRules(r).some(a=>
  a.start!=null&&a.start>=start&&a.start<end&&videoOn(r,a,k.date))))
  reject(422,'이 학생의 개별 일정과 보강 시간이 겹쳐요. 다른 시간을 골라 주세요.');
 function add(other:Row|undefined,sub:number,t:number,n:number){
  if(t>=end||t+n<=start)return;
  if(other&&sameLearner(student!,other))reject(422,"이 학생의 다른 일정과 시간이 겹쳐요. 다른 시간을 골라 주세요.");
  if(sub===k.sub)events.push([Math.max(start,t),1],[Math.min(end,t+n),-1])
 }
 for(const r of b.db){
  if(r.withdrawn||!onDay(r,k.date)||['x','o','n'].includes(r.marks[k.date]))continue;
  if(r.provisional){
   if(sameLearner(student,r)||(s.limit&&(r.sub===k.sub||r.unknown)))reject(422,"미확정 수업이 있어요. 원장님께 시간 확인을 요청하세요.");
   continue
  }
  const special=campOverride(b,r,k.date);
  if(special?.mode!=='skip'&&!(r.camp&&isClosed(b,r.sub,k.date)))add(r,r.sub,special?.time??at(r,k.date),r.duration)
 }
 for(const o of b.bookings)if(k!==o&&o.date===k.date)add(lookup.get(o.id),o.sub,o.start,o.length);
 let count=0;for(const [,n]of events.sort((a,b)=>a[0]-b[0]||a[1]-b[1])){count+=n;if(s.limit&&count>=s.limit)reject(422,"방금 정원이 찼어요. 다른 시간을 골라 주세요.")}
}
const absentOn=(r:Row,d:string)=>['x','o','n'].includes(r.marks[d]);
// Existing bookings do not appear in the set of newly created reservations.
// Check moved lessons even in a room with no attendance limit.
function checkExistingMakeups(b:Book,r:Row,old:Row|undefined,rows:Map<number,Entry>){
 function time(x:Row,d:string){
  if(x.withdrawn||!onDay(x,d)||absentOn(x,d))return;
  const override=campOverride(b,x,d);
  if(override?.mode!=='skip')return override?.time??at(x,d)
 }
 for(const k of b.bookings){
  const owner=rows.get(k.id)?.row;
  if(!owner||!sameLearner(r,owner))continue;
  const t=time(r,k.date);
  if(t===undefined||t>=k.start+k.length||k.start>=t+r.duration)continue;
  if(old&&old.duration===r.duration&&time(old,k.date)===t)continue;
  reject(422,k.date+' 보강과 시간이 겹쳐요. 정규 수업이나 보강 시간을 바꿔 주세요.')
 }
}
// A weekly seat check only needs dates where occupancy can change, plus the
// first regular week following each date-specific exception.
function checkRoom(b:Book,r:Row,from:string,studentConflicts=false,oneDay=false){
 const limit=b.settings[r.sub].limit;
 if(!limit&&!studentConflicts&&!oneDay)return;
 const dates=new Set<string>([from]);
 const candidates=b.db.filter(x=>!x.camp&&!x.withdrawn&&x.w===r.w&&(!x.end||x.end>from)&&
  (limit&&x.sub===r.sub||studentConflicts&&sameLearner(x,r)||x===r));
 const addDate=(d:string,exception=false)=>{
  if(d<from||weekday(d)!==r.w||r.end&&d>=r.end)return;
  dates.add(d);if(exception)dates.add(offsetDay(d,7))
 };
 if(!oneDay){
  for(const x of b.db)if(x.camp&&x.sub===r.sub)for(const d of x.camp.dates)addDate(d,true);
  for(const x of candidates){
   addDate(x.start);
   for(const d of Object.keys(x.times))addDate(d);
   for(const d of [...Object.keys(x.special),...Object.keys(x.marks)])addDate(d,true)
  }
 }
 const bookings=new Map<string,Booking[]>();
 for(const k of b.bookings)if((oneDay?k.date===from:k.date>=from)&&weekday(k.date)===r.w){
  if(!oneDay)addDate(k.date);
  const items=bookings.get(k.date)||[];items.push(k);bookings.set(k.date,items)
 }
 for(const d of [...dates].sort()){
  if(!onDay(r,d)||['x','o','n'].includes(r.marks[d])||studentConflicts&&!oneDay&&r.special[d]!==undefined)continue;
  const override=campOverride(b,r,d);
  if(override?.mode==="skip")continue;
  const t=override?.time??at(r,d),end=t+r.duration,events:number[][]=[];
  function add(x:Row|undefined,sub:number,start:number,length:number){
   if(start>=end||start+length<=t)return;
   if(studentConflicts&&x&&sameLearner(x,r))reject(422,d+' 이 학생의 다른 수업이나 보강이 겹쳐요.');
   if(limit&&sub===r.sub)events.push([Math.max(t,start),1],[Math.min(end,start+length),-1])
  }
  for(const x of candidates){
   if(x.id===r.id||!onDay(x,d)||['x','o','n'].includes(x.marks[d]))continue;
   if(x.provisional)reject(422,d+' 시간이 정해지지 않은 수업이 있어요.');
   const o=campOverride(b,x,d);
   if(o?.mode!=="skip")add(x,x.sub,o?.time??at(x,d),x.duration)
  }
  for(const k of bookings.get(d)||[]){
   const owner=b.db.find(x=>x.id===k.id);
   if(oneDay&&owner&&sameLearner(owner,r)&&k.start<end&&t<k.start+k.length)
    reject(422,d+' 보강과 시간이 겹쳐요. 예약 시간을 먼저 확인해 주세요.');
   add(owner,k.sub,k.start,k.length)
  }
  let seats=0;
  for(const [,v] of events.sort((a,b)=>a[0]-b[0]||a[1]-b[1])){
   seats+=v;
   if(limit&&seats>=limit)reject(422,d+' 이 시간은 정원이 찼어요. 다른 시간을 골라 주세요.')
  }
 }
}
function protectVideoAttendance(b:Book,r:Row){
 for(const x of registration(b,r)){
  for(const d of Object.keys(x.videoMarks||{})){
   if(onDay(r,d)&&lessonRules(x).some(a=>videoOn(x,a,d)))
    reject(422,d+' 개별 일정 출결이 이미 있어요. 해당 날짜의 출결을 확인하거나 다음 수업일부터 적용해 주세요.')
  }
 }
}
function fixed(r:Row){
 const {marks,videoMarks,handled,memoLog,notes,special,...rest}=r;
 return rest
}
function teacherEnrollment(b:Book,p:Person,patch:z.infer<typeof delta>){
 if(!patch.enroll||owns(p))return patch;
 if(p.role!=='teacher'||patch.initial||patch.rooms.length||patch.closures||patch.holidayOpenDays)deny();
 const {group,link}=patch.enroll;
 if(!patch.rows.length||patch.rows.length>7)invalid();
 const weekdays=new Set<number>(),ids=new Set<number>();
 for(const {id,before,after} of patch.rows){
  if(before||!after||after.bookings.length)deny();
  const r=after.row,oneDay=new Date(Date.parse(r.start)+86400000).toISOString().slice(0,10);
  if(!allowed(p,r.sub)||r.camp||r.source||r.alerts||r.handled||r.memoLog||r.notes||r.videoMarks||r.studentKey||r.withdrawn||r.provisional||r.estimated||r.unknown||r.tint!==undefined||Object.keys(r.marks).length||Object.keys(r.special).length)deny();
  if(r.id!==id||ids.has(id)||r.family!==group||r.name.length>20||weekdays.has(r.w)||new Date(r.start).getUTCDay()!==r.w||
   Object.keys(r.times).length!==1||r.times[r.start]===undefined||(r.once?r.end!==oneDay:!!r.end))invalid();
  weekdays.add(r.w);ids.add(id)
 }
 // The teacher's roster omits other subjects, so only the server allocates permanent IDs.
 const used=new Set(b.db.map(r=>r.id)),nextGroup='group-'+uuid();
 let id=1;
 const rows=patch.rows.map(({after})=>{
  while(used.has(id))id++;
  const row={...after!.row,id,family:nextGroup};used.add(id++);
  return {id:row.id,before:null,after:{row,bookings:[]}}
 });
 return {...patch,rows,enroll:{...patch.enroll,group:nextGroup,link}}
}
const cachedDays=new WeakMap<Room[],Set<string>>();
// Evaluate the final book, including edits committed by a concurrent writer.
// A weekly timetable can only change at a boundary or a dated exception.
// Sample the first occurrence after each boundary, and the following week
// for exceptions. No arbitrary end date or day-by-day scan of a long break.
function checkRoomPolicy(b:Book,prior:Book|null,updates:z.infer<typeof delta>['rooms'],today:string){
 const clock=(t:number)=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
 for(const [sub,s] of b.settings.entries()){
  const old=updates.find(x=>x.sub===sub)?.before;
  const lower=!!old&&s.limit>0&&(!old.limit||s.limit<old.limit);
  const later=!!old&&s.open>old.open,earlier=!!old&&s.close<old.close;
  if(!lower&&!later&&!earlier&&!prior)continue;
  const dates=new Set<string>(),reservations=new Map<string,Booking[]>();
  for(const k of b.bookings){
   if(k.sub!==sub||k.date<today)continue;
   const end=k.start+k.length;
   const reopened=prior&&isClosed(prior,sub,k.date)&&!isClosed(b,sub,k.date);
   if(((later||reopened)&&k.start<s.open)||((earlier||reopened)&&end>s.close))
    reject(422,k.date+' '+clock(k.start)+'~'+clock(end)+' 보강이 '+s.name+'의 허용 시간('+clock(s.open)+'~'+clock(s.close)+') 밖이에요. 보강 예약이나 가능 시간을 확인해 주세요.');
   dates.add(k.date);
   if(!reservations.has(k.date))reservations.set(k.date,[]);
   reservations.get(k.date)!.push(k)
  }
  if(!s.limit||(!lower&&!prior))continue;
  const weekly=Array.from({length:7},()=>[] as Row[]),camps=new Map<string,Row[]>();
  const exception=(d:string)=>{if(d>=today){dates.add(d);dates.add(offsetDay(d,7))}};
  const week=(d:string)=>{if(d>=today)for(let i=0;i<7;i++)dates.add(offsetDay(d,i))};
  week(today);
  for(const r of b.db){
   if(r.sub!==sub||r.withdrawn)continue;
   if(r.camp){
    for(const d of r.camp.dates)if(d>=today){
     exception(d);
     if(!camps.has(d))camps.set(d,[]);
     camps.get(d)!.push(r)
    }
    continue
   }
   if(r.end&&r.end<=today)continue;
   weekly[r.w].push(r);
   for(const d of [r.start,...Object.keys(r.times)])if(d>=today)dates.add(nextWeekday(d,r.w));
   if(r.end)dates.add(nextWeekday(r.end,r.w));
   for(const d of Object.keys(r.special))exception(d);
   for(const d of Object.keys(r.marks))if(d>=today&&absentOn(r,d))exception(d)
  }
  for(const c of [...(b.closures||[]),...(prior?.closures||[])]){
   if(c.end<today||c.sub!==undefined&&c.sub!==sub)continue;
   week(c.start);week(offsetDay(c.end,1))
  }
  for(const [year,days] of Object.entries(holidayBaseline))for(const [md] of days)exception(year+'-'+md);
  for(const d of cachedDays.get(b.settings)||[])exception(d);
  for(const d of [...dates].sort()){
   if(d>'2200-12-31'||isClosed(b,sub,d)||!lower&&(!prior||!isClosed(prior,sub,d)))continue;
   const events:number[][]=[],active=camps.get(d)||[];
   const add=(t:number,n:number)=>events.push([t,1],[t+n,-1]);
   let pending=0;
   for(const r of weekly[weekday(d)]){
    if(!onDay(r,d)||absentOn(r,d))continue;
    const override=!r.once&&active.length?campOverride(b,r,d):undefined;
    if(override?.mode==='skip')continue;
    if(r.provisional&&r.special[d]===undefined&&override?.time===undefined){pending++;continue}
    add(override?.time??at(r,d),r.duration)
   }
   for(const r of active)if(!absentOn(r,d))add(at(r,d),r.duration);
   for(const k of reservations.get(d)||[])add(k.start,k.length);
   let count=0,peak=0,when=0;
   for(const [t,n] of events.sort((x,y)=>x[0]-y[0]||x[1]-y[1])){
    count+=n;
    if(count>peak){peak=count;when=t}
   }
   if(peak>s.limit)reject(422,d+' '+clock(when)+' '+s.name+'에 '+peak+'명이 겹쳐 정원 '+s.limit+'명을 넘어요. 수업·보강 일정이나 정원을 확인해 주세요.');
   if(peak+pending>s.limit)reject(422,d+' '+s.name+'에 시간이 미정인 수업이 있어요. 정원을 확인할 수 있도록 수업 시간을 먼저 정해 주세요.')
  }
 }
}

// Compare only changed fields. Historical marks stay readable and editable
// notes or unrelated settings must not be blocked by a prior closure.
function guardClosedAttendance(b:Book,before:Entry|null,after:Entry){
 const r=after.row;
 for(const key of ['marks','videoMarks'] as const){
  const old=before?.row[key]||{},next=r[key]||{};
  for(const d of new Set([...Object.keys(old),...Object.keys(next)])){
   if(old[d]===next[d])continue;
   // Completing a previously booked makeup does not release or restore
   // the regular seat. Its own session may be on a different, open day.
   const completing=key==='marks'&&old[d]==='x'&&next[d]==='o';
   const k=completing?after.bookings.find(x=>x.from===d):undefined;
   const prior=k&&before?.bookings.some(x=>eq(x,k));
   const session=prior?k.date:d;
   if(key==='marks'&&k?.split)continue; // verifySessions checks the actual date.
   if(isClosed(b,r.sub,session))reject(422,session+' · 휴원일에는 출결을 변경할 수 없어요. 휴원 설정을 확인해 주세요.');
   if(next[d]==='o'&&key==='marks'&&!prior){
    const target=after.bookings.find(x=>x.from===d);
    if(target&&isClosed(b,r.sub,target.date))reject(422,target.date+' · 휴원일에는 보강을 완료할 수 없어요.')
   }
  }
 }
}

function apply(b:Book,p:Person,patch:z.infer<typeof delta>){
 const teacherAdds=!!patch.enroll&&!owns(p);
 patch=teacherEnrollment(b,p,patch);
 const today=kstDay();
 const priorClosures=patch.closures||patch.holidayOpenDays?{...b}:null;
 if(patch.initial)deny();
 if(patch.closures){
  if([...patch.closures.before,...patch.closures.after].some(c=>!editableClosure(p,c)))deny();
  const existing=b.closures||[];
  if(!eq(existing.filter(c=>editableClosure(p,c)),patch.closures.before))conflict();
  const after=[...existing.filter(c=>!editableClosure(p,c)),...patch.closures.after];
  if(after.length>1000||new Set(after.map(c=>JSON.stringify([c.sub,c.start,c.end,c.label]))).size!==after.length)invalid();
  b.closures=after
 }
 if(patch.holidayOpenDays){
  if(!owns(p))deny();
  if(!eq(b.holidayOpenDays||[],patch.holidayOpenDays.before))conflict();
  b.holidayOpenDays=[...patch.holidayOpenDays.after].sort()
 }
 const rows=new Map<number,Entry>(b.db.map(r=>[r.id,{row:r,bookings:[]}]));
 for(const k of b.bookings)rows.get(k.id)?.bookings.push(k);
 const changed:Booking[]=[];
 if(patch.enroll&&patch.initial||patch.roomChoices!==undefined&&(patch.enroll||patch.initial||!owns(p)))deny();
 const newRegular:Row[]=[];
 const videoChanges:{row:Row,day:string,wasSeparate:boolean}[]=[];
 const alarmChanges:{r:Row,before:VideoRule[]}[]=[];
 const roomChecks:{r:Row,from:string}[]=[];
 if(new Set(patch.rooms.map(x=>x.sub)).size!==patch.rooms.length)invalid();
 for(const {sub,before,after}of patch.rooms){
  if(!owns(p)||!allowed(p,sub))deny();
  if(!eq(room.parse(b.settings[sub]),before))conflict();
  if(after.name!==before.name||after.close<=after.open)invalid();
  b.settings[sub]=after
 }
 const ids=new Set<number>();
 for(const {id,before,after}of patch.rows){
  if(ids.has(id))invalid();ids.add(id);
  const current=rows.get(id);
  if((current&&!allowed(p,current.row.sub))||(after&&!allowed(p,after.row.sub))||(before&&!allowed(p,before.row.sub)))deny();
  if(!eq(current?canonical(entry.parse(current)):null,before?canonical(before):null))conflict();
  if(!owns(p)&&!(teacherAdds&&!before&&after)&&(!before||!after||!eq(fixed(before.row),fixed(after.row))))deny();
  if(before&&after&&before.row.sub!==after.row.sub)
   reject(422,'학생 설정의 수강 과목 수정·삭제에서 과목을 변경해 주세요.');
  if(before?.row.camp||after?.row.camp){
   if(!before||!after||!before.row.camp||!eq({...before.row,marks:{}},{...after.row,marks:{}}))deny();
   const info=b.camps?.find(c=>c.id===before.row.camp!.key);
   if(!info)conflict();
   for(const [d,mark] of Object.entries(after.row.marks)){
    if(mark===before.row.marks[d])continue;
    if(isClosed(b,info.sub,d))reject(422,'휴원일에는 특강 출결을 기록할 수 없어요.');
    if(mark==='o'&&(info.makeup==='none'||info.makeup==='period'&&(kstDay()>info.to||info.ended&&kstDay()>=info.ended)))
     reject(422,'이 특강은 현재 보강 완료 처리할 수 없어요.')
   }
   for(const k of after.bookings)if(!before.bookings.some(o=>eq(o,k))&&
    (info.makeup==='none'||info.makeup==='period'&&(k.date>info.to||info.ended&&k.date>=info.ended)))
     reject(422,'특강의 보강 가능 기간을 확인해 주세요.')
  }
  if(before&&!patch.initial)preserveBeforePatch(b,before.row,after?.row??null);
  if(!after){
   if(before?.bookings.some(k=>k.split?.done)||before?.row.makeupCredit)reject(422,'나눠서 보강한 기록이 남아 있어요.');
   rows.delete(id);continue
  }
  const r=after.row;
  if(r.id!==id||at(r,r.start)<0||Object.values(r.times).some(m=>m+r.duration>1440)||Object.values(r.special).some(m=>m+r.duration>1440))invalid();
  if(Object.keys(r.marks).some(d=>!onDay(r,d)))invalid();
  if(!patch.initial&&!r.withdrawn){
   const old=before?.row;
   if(!eq(old?.alerts,r.alerts))alarmChanges.push({r,before:old?lessonRules(old):[]});
   if(old&&r.end&&(!old.end||r.end<old.end)){
    const end=r.end;
    r.end=old.end;
    endRegular(r,end)
   }
   if(old&&(!eq(old.times,r.times)||!eq(old.special,r.special)||old.duration!==r.duration)){
    const dates=[...new Set([...Object.keys(old.special),...Object.keys(r.special),...Object.keys(old.times),...Object.keys(r.times)])]
     .filter(d=>old.special[d]!==r.special[d]||old.times[d]!==r.times[d]).sort();
    for(const d of dates){
     if(old.special[d]!==r.special[d]&&onDay(r,d)&&campOverride(b,r,d))
      reject(422,d+' 특강으로 조정된 수업이에요. 특강 시간표에서 정규수업 조정을 확인해 주세요.')
    }
    roomChecks.push({r,from:old.duration!==r.duration?nextWeekday(kstDay()>r.start?kstDay():r.start,r.w):dates[0]||r.start})
   }
  }
  // A moved video is recorded on its actual date, never on the backing weekday.
  for(const [day,state] of Object.entries(r.videoMarks||{})){
   if(state!==before?.row.videoMarks?.[day])videoChanges.push({row:r,day,wasSeparate:!!before?.row.videoMarks?.[day]})
  }
  if(!patch.initial){
   guardClosedAttendance(b,before,after);
   checkCompletedEdits(before,after,today)
  }
  verifySessions(r,after.bookings,before,b);
  for(const k of after.bookings){
   if(k.id!==r.id||k.sub!==r.sub||k.name!==r.name||!['x','o'].includes(r.marks[k.from]))invalid();
   if(!before?.bookings.some(o=>eq(o,k))){
    if(!k.split&&k.length!==r.duration||r.provisional)invalid();
    // Toggling completion does not occupy another seat.
    if(!k.split||!before?.bookings.some(o=>o.split&&o.from===k.from&&o.date===k.date&&o.start===k.start&&o.length===k.length))changed.push(k)
   }
  }
  if(!before&&after&&!r.withdrawn)newRegular.push(r);
  rows.set(id,after)
 }
 const values=Array.from(rows.values());
 if((patch.enroll?.roomChoices||patch.roomChoices)?.some(c=>c.room!==null)&&newRegular.length)captureOriginal(b,newRegular[0].sub);
 b.db=values.map(e=>e.row);b.bookings=values.flatMap(e=>e.bookings);
 if(patch.enroll){
  const {group,link}=patch.enroll,added=newRegular.filter(r=>r.family===group);
  if(!added.length||added.length!==newRegular.length||patch.rows.length!==added.length||patch.rooms.length)invalid();
  const r=added[0];
  if(added.some(x=>x.name!==r.name||x.sub!==r.sub||x.tag!==r.tag||x.once!==r.once))invalid();
  const addedIds=new Set(added.map(x=>x.id));
  const kst=kstDay(),target=link===null?null:b.db.find(x=>x.id===link&&!addedIds.has(x.id)&&allowed(p,x.sub));
  if(link!==null&&(!target||target.camp||!currentRegistration(target,kst)||(!r.once&&!target.once&&target.sub===r.sub)||target.name!==r.name))conflict();
  let alreadyEnrolled=false;
  if(target){
   const current=related(b,target).filter(x=>enrolled(x,kst));
   alreadyEnrolled=current.some(x=>!addedIds.has(x.id));
   if(!r.once&&current.some(x=>x.sub===r.sub&&!addedIds.has(x.id)))reject(422,'이미 수강 중인 과목이에요. 기존 요일을 수정해 주세요.');
   const targetRows=registration(b,target);
   if(ambiguous(targetRows))reject(422,'동명이인 등록을 먼저 확인해 주세요.');
   const studentKey=target.studentKey||uuid();
   for(const row of targetRows)linkSeatIdentity(b,row,studentKey);
   for(const row of added)row.studentKey=studentKey;
   for(const row of added){if(target.tag)row.tag=target.tag;else delete row.tag;if(!row.countDay&&target.countDay)row.countDay=target.countDay}
  }else{
   const same=b.db.filter(x=>!x.camp&&!addedIds.has(x.id)&&!x.withdrawn&&(!x.end||x.end>kst)&&x.name===r.name&&(!teacherAdds||allowed(p,x.sub)));
   if(same.length&&(!r.tag||same.some(x=>x.tag===r.tag)))reject(422,'같은 이름이 이미 있어요. 다른 구분 표시를 입력하거나 기존 학생을 선택해 주세요.');
   const studentKey=uuid();for(const row of added)row.studentKey=studentKey
  }
  if(patch.enroll.roomChoices!==undefined)enrollRooms(b,added,patch.enroll.roomChoices);
  if(!r.once)logEnrollment(b,r,alreadyEnrolled?'add':'new',added.map(x=>x.start).sort()[0]);
 }
 if(patch.roomChoices!==undefined)enrollRooms(b,newRegular,patch.roomChoices);
 if(!patch.initial&&patch.roomChoices===undefined&&patch.enroll?.roomChoices===undefined)
  checkUnspecifiedRooms(b,newRegular);
 if(!patch.initial){
  for(const {r,before} of alarmChanges)guardAlarmChanges(b,r,before);
  for(const r of newRegular){
   protectVideoAttendance(b,r);
   checkRoom(b,r,r.start)
  }
  for(const {r,from} of roomChecks)checkRoom(b,r,from)
 }
 for(const {row:r,day,wasSeparate} of videoChanges){
  if(r.withdrawn||weekday(day)===6||!lessonRules(r).some(a=>videoOn(r,a,day)))
   reject(422,'이 날짜에 배정된 개별 일정이 없어요. 시간표를 다시 확인해 주세요.');
  const group=registration(b,r).filter(x=>!x.withdrawn);
  if(!wasSeparate&&group.some(x=>onDay(x,day)&&campOverride(b,x,day)?.mode!=='skip'))reject(422,'등원 수업이 있는 날은 등원 수업 줄에 출결을 기록해 주세요.');
  if(group.some(x=>x.id!==r.id&&x.videoMarks?.[day]&&lessonRules(x).some(a=>videoOn(x,a,day))))conflict()
 }
 if(!patch.initial){
  if(priorClosures)for(const k of b.bookings){
   if(k.date>=today&&rows.get(k.id)?.row.marks[k.from]==='x'&&
      !isClosed(priorClosures,k.sub,k.date)&&isClosed(b,k.sub,k.date))
    reject(422,k.date+'에 보강 예약이 있어요. 예약을 옮기거나 취소한 뒤 휴원일을 등록해 주세요.')
  }
  if(priorClosures||patch.rooms.length)checkRoomPolicy(b,priorClosures,patch.rooms,today);
  for(const k of changed)checkBooking(b,k);
  for(const {before,after} of patch.rows)if(after&&!after.row.camp&&!after.row.withdrawn){
   const r=after.row,old=before?.row;
   // Check only seats reopened by THIS change. Compare the final schedule,
   // so an absence reversal and its booking cancellation remain atomic.
   if(old)for(const d of Object.keys(old.marks)){
    if(absentOn(old,d)&&!absentOn(r,d)&&onDay(r,d)&&!isClosed(b,r.sub,d))
     checkRoom(b,r,d,false,true)
   }
   if(!old||!eq(r.special,old.special)||!eq(r.times,old.times)||r.duration!==old.duration||
      r.w!==old.w||r.start!==old.start||r.end!==old.end||r.provisional!==old.provisional){
    checkExistingMakeups(b,r,old,rows)
   }
  }
 }
 return b
}
function canonical(value:Entry){
 for(const f of ['marks','handled','notes','memoLog','videoMarks','special'] as const){
  const v=value.row[f];
  if(v)value.row[f]=Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0)) as never;
 }
 value.bookings.sort((a,b)=>a.date.localeCompare(b.date)||a.from.localeCompare(b.from));
 return value
}

function studentGroup(r:Row){
 return r.once?'single'+r.id:r.family||((r.source?'canva:':'local:')+r.sub+':'+r.name)
}
const kstDay=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10);
const currentRegistration=(r:Row,day:string)=>!r.withdrawn&&(!r.end||r.end>day);
const enrolled=(r:Row,day:string)=>!r.once&&currentRegistration(r,day);
function sameRegistration(x:Row,r:Row){
 return x.sub===r.sub&&studentGroup(x)===studentGroup(r)&&x.name===r.name&&x.studentKey===r.studentKey
}
function registration(b:Book,r:Row){
 return b.db.filter(x=>sameRegistration(x,r))
}
function related(b:Book,r:Row){
 return r.studentKey?b.db.filter(x=>!x.camp&&x.studentKey===r.studentKey):registration(b,r)
}
function ambiguous(candidates:Row[]){
 return candidates.some((r,i)=>candidates.slice(i+1).some(o=>r.w===o.w&&r.start<(o.end||'9999')&&o.start<(r.end||'9999')))
}
function logEnrollment(b:Book,r:Row,kind:EnrollmentKind,firstOn?:string){
 (b.enrollmentEvents??=[]).push({day:kstDay(),name:r.name,tag:r.tag,sub:r.sub,kind,studentKey:r.studentKey,firstOn})
}
function teacherWelcome(b:Book,p:Person,today:string){
 const latest=new Map<string,EnrollmentEvent>();
 for(const event of b.enrollmentEvents||[])if(event.studentKey&&allowed(p,event.sub)){
  latest.set(event.studentKey+'/'+event.sub,event)
 }
 const grouped=new Map<string,Row[]>(),firstLessons=new Map<string,string>();
 for(const r of b.db){
  if(!r.studentKey||!allowed(p,r.sub)||r.once||r.withdrawn||r.camp)continue;
  const key=r.studentKey+'/'+r.sub;
  if(!latest.has(key))continue;
  // Do not count a weekday that ended before its first occurrence.
  let first=nextWeekday(r.start,r.w);
  // A closure before the first class should not consume the welcome week.
  for(let n=0;n<54&&(!r.end||first<r.end)&&isClosed(b,r.sub,first);n++)first=offsetDay(first,7);
  if(r.end&&first>=r.end)continue;
  if(first<(firstLessons.get(key)||'9999'))firstLessons.set(key,first);
  if(enrolled(r,today)){
   const items=grouped.get(key)||[];items.push(r);grouped.set(key,items)
  }
 }
 return [...grouped].flatMap(([key,rows])=>{
  const event=latest.get(key);
  if(!event||(event.kind!=='new'&&event.kind!=='add'))return [];
  rows.sort((a,b)=>a.start.localeCompare(b.start)||a.id-b.id);
  const firstOn=firstLessons.get(key);
  if(!firstOn)return [];
  const until=new Date(Date.parse(firstOn)+7*86400000).toISOString().slice(0,10);
  if(until<=today)return [];
  return [{ids:rows.map(r=>r.id),sub:rows[0].sub,firstOn,until}]
 }).sort((a,b)=>a.firstOn.localeCompare(b.firstOn)||a.sub-b.sub)

}
// Corrections keep row IDs and referential links. Validation runs on the
// complete school book, and a failed correction never reaches the write.
function transferSubject(b:Book,rows:Row[],dest:number){
 const ids=new Set(rows.map(r=>r.id));
 for(const r of rows){
  for(const day of [...Object.keys(r.marks),...Object.keys(r.videoMarks||{})]){
   if(!isClosed(b,r.sub,day)&&isClosed(b,dest,day))reject(422,day+'에 출결이 있지만 새 과목은 휴원일이에요. 휴원일을 확인해 주세요.')
  }
  if(!r.camp&&!r.once&&!r.family)r.family=studentGroup(r);
  r.sub=dest
 }
 const affected=b.bookings.filter(k=>ids.has(k.id));
 for(const k of affected)k.sub=dest;
 for(const r of rows)if(!r.camp&&!r.withdrawn)checkRoom(b,r,r.start);
 for(const k of affected)if(k.date>=kstDay())checkBooking(b,k)
}
function correctEnrollment(b:Book,p:Person,row:Row,change:Extract<z.infer<typeof studentChange>,{kind:'correctSubject'|'removeEnrollment'}>){
 if(!owns(p))deny();
 const rows=registration(b,row),ids=new Set(rows.map(r=>r.id)),oldSub=row.sub;
 if(ambiguous(rows)||rows.some(r=>r.withdrawn||r.camp))reject(422,'같은 이름의 등록이나 퇴원 기록이 겹쳐요. 학생 구분을 먼저 확인해 주세요.');
 const dest=change.kind==='correctSubject'?change.sub:undefined;
 if(b.db.some(x=>x.camp&&x.camp.mode!=='keep'&&(x.sub===oldSub||x.sub===dest)&&sameLearner(x,row)&&x.camp.dates.some(d=>rows.some(r=>onDay(r,d)))))
  reject(422,'특강에서 조정 중인 정규수업이에요. 특강 시간표에서 해당 배정을 먼저 확인해 주세요.');
 const events=b.enrollmentEvents||[];
 const latest=!row.once&&row.studentKey?events.findLast(e=>e.studentKey===row.studentKey&&e.sub===oldSub):undefined;
 const enrollment=latest&&['new','add'].includes(latest.kind)?latest:undefined;
 if(dest===undefined){
  if(b.bookings.some(k=>ids.has(k.id))||rows.some(r=>[r.marks,r.videoMarks,r.notes,r.memoLog,r.handled].some(o=>Object.keys(o||{}).length)))
   reject(422,'출결·보강·메모 또는 알림 처리 기록이 있어요. 기록을 보호하기 위해 잘못 등록한 수강을 삭제할 수 없어요. 과목 변경은 가능해요.');
  b.db=b.db.filter(r=>!ids.has(r.id));
  if(enrollment)b.enrollmentEvents=events.filter(e=>e!==enrollment)
 }else{
  if(!allowed(p,dest)||dest===oldSub)reject(422,'변경할 과목을 선택해 주세요.');
  const others=b.db.filter(x=>x.sub===dest&&!x.camp&&!x.withdrawn&&!ids.has(x.id));
  if(others.some(x=>sameLearner(x,row)&&!x.once&&!row.once&&rows.some(r=>r.start<(x.end||'9999')&&x.start<(r.end||'9999'))))
   reject(422,'이 학생은 이미 해당 과목에 등록되어 있어요. 기존 수강 과목을 확인해 주세요.');
  if(others.some(x=>x.name===row.name&&(x.tag||'')===(row.tag||'')&&!sameLearner(x,row)&&currentRegistration(x,kstDay())))
   reject(422,'같은 이름의 학생이 있어요. 학생 구분 표시를 먼저 입력해 주세요.');
  transferSubject(b,rows,dest);
  if(enrollment)enrollment.sub=dest
 }
 return b
}
function manageStudent(b:Book,p:Person,id:number,change:z.infer<typeof studentChange>){
 if(change.kind==='erasePast'){
  if(!owns(p))deny();
  const item=b.pastCourses?.find(x=>x.key===change.key&&x.rows.some(r=>r.id===id));
  if(!item)conflict();
  if(item.kept&&b.db.some(r=>r.withdrawn&&item.rows.some(a=>a.id===r.id&&a.sub===r.sub&&sameRegistration(a,r))))
    reject(422,'남은 보강을 완료한 후 보관 기록을 삭제할 수 있어요.');
  b.pastCourses=b.pastCourses!.filter(x=>x.key!==item.key);
  return b
 }
 const row=b.db.find(r=>r.id===id);
 if(!row)conflict();
 if(row.camp||!allowed(p,row.sub))deny();
 if(change.kind==='finish'){
  if(!row.withdrawn||row.marks[change.from]!=='x')invalid();
  const parts=b.bookings.filter(k=>k.id===id&&k.from===change.from);
  const k=parts.find(p=>!change.session||p.date===change.session);
  const credit=row.makeupCredit?.[change.from];
  if(change.session&&!k?.split)invalid();
  if(parts.some(p=>p.split)||credit){
   if(change.waive||!change.session||!k?.split||k.split.done)reject(422,'나눠서 보강한 날짜를 확인해 주세요.');
   checkCompletion(change.from,k,kstDay());
   if(isClosed(b,row.sub,k.date))reject(422,'휴원일에는 보강을 완료할 수 없어요.');
   k.split.done=true;
   const done=parts.reduce((m,p)=>m+(p.split?.done?p.length:0),credit?.minutes||0);
   if(done<k.split.total)return JSON.stringify(b);
   if(done!==k.split.total)invalid()
  }
  if(isClosed(b,row.sub,change.waive?change.from:k?.date||change.from))reject(422,'휴원일에는 보강을 완료할 수 없어요. 휴원 설정과 예약을 확인해 주세요.');
  if(!change.waive)checkCompletion(change.from,k,kstDay());
  const saved=b.pastCourses?.slice().reverse().find(x=>x.kept&&x.sub===row.sub&&x.rows.some(a=>a.id===row.id&&a.marks[change.from]==='x'&&sameRegistration(a,row)));
  if(saved){
   saved.rows.find(a=>a.id===id)!.marks[change.from]=change.waive?'n':'o';
   saved.bookings=saved.bookings.filter(a=>a.id!==id||a.from!==change.from);
   if(k&&!change.waive)saved.bookings.push(...parts)
  }
  delete row.marks[change.from];
  if(row.makeupCredit)delete row.makeupCredit[change.from];
  delete row.special[change.from];
  b.bookings=b.bookings.filter(k=>k.id!==id||k.from!==change.from);
  if(!Object.keys(row.marks).length)b.db=b.db.filter(r=>r.id!==id);
  return b
 }
 if(row.withdrawn)invalid();
 if(['correctSubject','removeEnrollment','withdraw','rename','endWeekday'].includes(change.kind))captureOriginal(b,row.sub);
 if(change.kind==='correctSubject'||change.kind==='removeEnrollment')return correctEnrollment(b,p,row,change);
 if(change.kind==='endWeekday'){
  if(!owns(p)&&p.role!=='teacher')deny();
  if(!onDay(row,change.from))reject(422,'선택한 날짜에 등록된 수업이 없어요.');
  if(Object.keys(row.marks).some(d=>d>=change.from)||b.bookings.some(k=>k.id===id&&k.from>=change.from))
   reject(422,'이 날짜 이후에 출결이나 보강 기록이 있어요. 기록이 없는 날짜를 선택해 주세요.');
  endRegular(row,change.from);
  return b
 }
 if(change.kind==='countDay'){
  if(!owns(p))deny();
  for(const r of related(b,row))if(r.sub===row.sub)r.countDay=change.day;
  return b
 }
 if(change.kind==='link'||change.kind==='separate'||change.kind==='unseparate'){
  if(!owns(p))deny();
  const other=b.db.find(r=>r.id===change.other);
  const kst=kstDay();
  if(!other||other.camp||other.id===row.id||!enrolled(other,kst)||!enrolled(row,kst)||other.name!==row.name)invalid();
  if(!allowed(p,other.sub))deny();
  const left=related(b,row),right=related(b,other);
  if(left.includes(other)||right.includes(row))conflict();
  const pairs=b.separateStudents||[];
  const prior=pairs.findIndex(([a,c])=>a===row.studentKey&&c===other.studentKey||c===row.studentKey&&a===other.studentKey);
  if(change.kind==='unseparate'){
   if(prior<0)conflict();
   pairs.splice(prior,1);
   if(!pairs.length)delete b.separateStudents;
   return b
  }
  if(prior>=0)reject(422,'이미 동명이인으로 구분한 두 등록입니다. 학생별 수강 관리에서 구분을 먼저 해제해 주세요.');
  if(ambiguous(registration(b,row))||ambiguous(registration(b,other)))
   reject(422,'한 과목에 같은 요일의 등록이 겹칩니다. 수업 일정을 먼저 확인해 주세요.');
  if(change.kind==='separate'){
   // Only the two confirmed identities are distinct. New namesakes need a new decision.
   const a=row.studentKey||uuid(),c=other.studentKey||uuid();
   if(!row.studentKey)for(const r of left)linkSeatIdentity(b,r,a);
   if(!other.studentKey)for(const r of right)linkSeatIdentity(b,r,c);
   (b.separateStudents??=[]).push(a<c?[a,c]:[c,a]);
   return b
  }
  if(left.some(x=>enrolled(x,kst)&&right.some(y=>enrolled(y,kst)&&y.sub===x.sub)))reject(422,'두 등록에 같은 과목이 있어요. 학생을 다시 확인해 주세요.');
  const studentKey=row.studentKey||other.studentKey||uuid();
  const former=new Set([...left,...right].map(r=>r.studentKey).filter(Boolean));
  // If a third class is linked later, keep the existing distinctions and camp lessons.
  if(pairs.length&&former.size>1){
   const seen=new Set<string>(),remapped:[string,string][]=[];
   for(const [a,c] of pairs){
    const x=former.has(a)?studentKey:a,y=former.has(c)?studentKey:c;
    const pair:[string,string]=x<y?[x,y]:[y,x],token=pair.join('/');
    if(x!==y&&!seen.has(token)){seen.add(token);remapped.push(pair)}
   }
   b.separateStudents=remapped
  }
  for(const r of b.db)if(r.camp&&r.studentKey&&former.has(r.studentKey))linkSeatIdentity(b,r,studentKey);
  for(const event of b.enrollmentEvents||[])if(event.studentKey&&former.has(event.studentKey))event.studentKey=studentKey;
  // Link identities without changing the counting period for any course.
  for(const r of [...left,...right])linkSeatIdentity(b,r,studentKey);
  return b
 }

 const candidates=registration(b,row);
 const ids=new Set(candidates.map(r=>r.id));
 if(change.kind==='rename'){
  if(ambiguous(candidates))reject(422,'겹치는 동명이인 등록이 있어요. 시간표를 먼저 확인해 주세요.');
  const tag=change.tag===undefined?row.tag:change.tag||undefined;
  if((change.name!==row.name||tag!==row.tag)&&b.db.some(r=>r.sub===row.sub&&r.name===change.name&&(r.tag||undefined)===tag&&!ids.has(r.id)&&!r.withdrawn&&(!r.end||r.end>kstDay())&&(!r.studentKey||r.studentKey!==row.studentKey)))reject(422,'같은 이름과 구분 표시가 있어요. 다른 구분 표시를 입력해 주세요.');
  for(const x of b.db)if(x.camp&&x.sub===row.sub&&sameLearner(row,x))ids.add(x.id);
  for(const r of b.db.filter(x=>ids.has(x.id))){
   if(!r.once&&!r.family)r.family=studentGroup(r);
   r.name=change.name;if(tag)r.tag=tag;else delete r.tag
  }
  for(const k of b.bookings)if(ids.has(k.id))k.name=change.name;
 }else{
  if(ambiguous(candidates))reject(422,'겹치는 동명이인 등록이 있어요. 시간표를 먼저 확인해 주세요.');
  const kst=kstDay();
  if(candidates.some(r=>enrolled(r,kst))){
   const remain=related(b,row).some(r=>!ids.has(r.id)&&enrolled(r,kst));
   const uncertain=b.db.some(r=>r.name===row.name&&(r.tag||undefined)===(row.tag||undefined)&&!ids.has(r.id)&&enrolled(r,kst)&&(!row.studentKey||!r.studentKey));
   logEnrollment(b,row,remain?'drop':uncertain?'review':'exit')
  }
  if(!owns(p)&&!change.keep&&candidates.some(r=>Object.values(r.marks).includes('x')))deny();
  (b.pastCourses??=[]).push(pastCourse.parse({key:uuid(),sub:row.sub,title:b.settings[row.sub].name,day:kst,kept:change.keep,
    rows:candidates,bookings:b.bookings.filter(k=>ids.has(k.id))}));
  const retained=new Map<number,Row>();
  if(change.keep)for(const r of candidates){
   const marks=Object.fromEntries(Object.entries(r.marks).filter(([,v])=>v==='x'));
   const dates=Object.keys(marks).sort();
   if(!dates.length)continue;
   retained.set(r.id,{
    id:r.id,name:r.name,tag:r.tag,sub:r.sub,w:r.w,start:dates[0],end:null,duration:r.duration,
    times:{[dates[0]]:at(r,dates[0])},special:Object.fromEntries(dates.slice(1).map(d=>[d,at(r,d)])),marks,
    ...(r.makeupCredit?{makeupCredit:Object.fromEntries(Object.entries(r.makeupCredit).filter(([d])=>marks[d]))}:{}),
    once:r.once, family:r.family||studentGroup(r),studentKey:r.studentKey,countDay:r.countDay,withdrawn:true
   })
  }
  b.db=b.db.flatMap(r=>ids.has(r.id)?(retained.has(r.id)?[retained.get(r.id)!]:[]):[r]);
  b.bookings=b.bookings.filter(k=>!ids.has(k.id)||retained.get(k.id)?.marks[k.from]==='x')
 }
 return b
}

const offsetDay=(d:string,n:number)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
const weekday=(d:string)=>new Date(d).getUTCDay();
const nextWeekday=(d:string,w:number)=>offsetDay(d,(w+7-weekday(d))%7);
const memoVideoPositions=new Set(['0:540','0:687','2:213','2:387','2:687','2:754','4:213','4:387','4:540','4:687','6:213','6:387','6:542','6:687','6:754','8:213','8:390','8:687']);
function lessonRules(r:Row):NonNullable<Row['alerts']>{
 const source=r.source?.cells?.find(c=>memoVideoPositions.has(c.c+':'+c.y));
 return r.alerts??(source?[{id:'video',kind:'video',start:(source.h+12)*60,offset:-5,text:'개별 일정을 준비해 주세요.',sound:true}]:[])
}
function videoOn(r:Row,a:NonNullable<Row['alerts']>[number],d:string){
 const base=offsetDay(d,-(a.move||0));
 return a.kind==='video'&&a.start!=null&&weekday(d)!==6&&r.start<=base&&r.w===weekday(base)&&(a.independent||!r.end||base<r.end)&&(!a.date||a.date===d)&&(!a.from||a.from<=d)&&(!a.until||d<a.until)&&!a.skip?.includes(d)
}
// A rule can be anchored on another weekday without creating a classroom enrollment.
type VideoRule=NonNullable<Row['alerts']>[number];
function videoWindow(r:Row,a:VideoRule){
 const move=a.move??0,min=[offsetDay(r.start,move),a.from||'',a.date||''].sort().at(-1)!;
 const end=[r.end&&!a.independent?offsetDay(r.end,move):'9999',a.until||'9999',a.date?offsetDay(a.date,1):'9999'].sort()[0];
 return {min,end,w:(r.w+move+7)%7};
}
function overlappingVideo(r:Row,a:VideoRule,x:Row,y:VideoRule){
 if(y.kind!=='video'||y.start!==a.start||a.start==null)return '';
 const left=videoWindow(r,a),right=videoWindow(x,y);
 if(left.w!==right.w)return '';
 const end=left.end<right.end?left.end:right.end;
 let day=nextWeekday(left.min>right.min?left.min:right.min,left.w);
 const skipped=new Set([...(a.skip||[]),...(y.skip||[])]);
 while(day<end&&skipped.has(day))day=offsetDay(day,7);
 return day<end&&videoOn(r,a,day)&&videoOn(x,y,day)?day:''
}
// Keep the original video window on its existing row. Dates, references and historical marks stay stable.
function endRegular(r:Row,end:string){
 protectLater(r,end);
 const rules=lessonRules(r);
 if(rules.some(a=>a.kind==='video'&&!a.independent)){
  r.alerts=rules.map(a=>{
   if(a.kind!=='video'||a.independent)return a;
   if(a.date&&!videoOn(r,a,a.date))return a;
   const until=r.end&&!a.date?videoWindow(r,a).end:a.until;
   return {...a,independent:true,...(until?{until}:{})}
  })
 }
 r.end=end
}
function isClosed(b:Book,sub:number,d:string){
 return (b.closures||[]).some(c=>c.start<=d&&d<=c.end&&(c.sub===undefined||c.sub===sub))||
  (!!holidayBaseline[+d.slice(0,4)]?.some(([md])=>d.slice(5)===md)||!!cachedDays.get(b.settings)?.has(d))&&!b.holidayOpenDays?.includes(d)
}
function started(d:string,t:number){
 const today=kstDay();
 return d<today||d===today&&t<Math.floor((Date.now()+9*3600000)/60000)%1440
}
function validateVideo(b:Book,r:Row,rule:VideoRule,d:string){
 if(weekday(d)===6)reject(422,'토요일에는 개별 일정을 배정하지 않아요.');
 if(rule.start==null||started(d,rule.start))reject(422,'아직 시작하지 않은 날짜와 시간을 선택해 주세요.');
 if(rule.start+rule.offset<0||rule.start+rule.offset>=1440)reject(422,'같은 날에 알림을 받을 수 있는 시각을 선택해 주세요.');
 if(isClosed(b,r.sub,d))reject(422,'선택한 날은 휴원일이에요. 다른 날짜를 골라 주세요.');
 if(!videoOn(r,rule,d))reject(422,'배정할 수 있는 수업 날짜를 다시 확인해 주세요.');
 let collision='';
 for(const x of b.db){
  if(x.withdrawn)continue;
  for(const other of lessonRules(x)){
   if(x===r&&other===rule)continue;
   const overlap=overlappingVideo(r,rule,x,other);
   if(overlap&&(!collision||overlap<collision))collision=overlap
  }
 }
 if(collision)reject(422,collision+' 이 시간에 이미 배정된 개별 일정이 있어요. 다른 시간을 골라 주세요.');
 for(const k of b.bookings){
  if(k.start>rule.start||rule.start>=k.start+k.length||!videoOn(r,rule,k.date))continue;
  const owner=b.db.find(x=>x.id===k.id);
  if(owner&&sameLearner(owner,r))reject(422,k.date+' 이 학생의 보강과 개별 일정 시간이 겹쳐요. 다른 시간을 골라 주세요.')
 }
}
// A date-only attendance mark must not transfer to a new lesson after a cancellation.
// Preserve it on time edits and when another occurrence on that day still exists.
function reconcileVideoMarks(r:Row,previous:VideoRule[]){
 if(!r.videoMarks)return;
 for(const d of Object.keys(r.videoMarks)){
  if(d<kstDay())continue;
  const had=previous.some(a=>videoOn(r,a,d)),has=lessonRules(r).some(a=>videoOn(r,a,d));
  if(had!==has)delete r.videoMarks[d]
 }
 if(!Object.keys(r.videoMarks).length)delete r.videoMarks
}
function guardAlarmChanges(b:Book,r:Row,previous:VideoRule[]){
 const timing=(a:VideoRule)=>[a.kind,a.start,a.move||0,a.date||'',a.from,a.until,a.skip,a.independent];
 for(const a of lessonRules(r)){
  if(a.kind!=='video')continue;
  const old=previous.find(o=>o.id===a.id);
  if(old&&eq(timing(old),timing(a)))continue;
  if(old?.kind==='video')reject(422,'기존 개별 일정의 시간 변경은 개별 일정표에서 해 주세요.');
  const win=videoWindow(r,a);
  let d=a.date||nextWeekday(win.min>kstDay()?win.min:kstDay(),win.w);
  if(!a.date){
   while(a.skip?.includes(d))d=offsetDay(d,7);
   a.from=d
  }
  validateVideo(b,r,a,d)
 }
 if(previous.some(old=>old.kind==='video'&&!lessonRules(r).some(a=>a.kind==='video'&&a.id===old.id)))
  reject(422,'개별 일정을 취소하려면 개별 일정표에서 학생 이름을 눌러 주세요.');
 reconcileVideoMarks(r,previous)
}
function assignVideo(b:Book,p:Person,id:number,day:string,time:number,repeat:boolean){
 const target=b.db.find(r=>r.id===id);
 if(!target||target.camp||!allowed(p,target.sub)||!(owns(p)||p.role==='teacher'&&target.sub===0))deny();
 if(weekday(day)===6)reject(422,'토요일에는 개별 일정을 배정하지 않아요.');
 const today=kstDay();
 if(time<5)reject(422,'개별 일정 시작 시각은 오전 12시 5분 이후로 선택해 주세요.');
 if(!enrolled(target,today))reject(422,'현재 수강 중인 학생의 정규 수업을 선택해 주세요.');
 const group=registration(b,target).filter(r=>enrolled(r,today));
 if(ambiguous(group))reject(422,'같은 요일에 등록이 겹쳐요. 학생 구분을 먼저 확인해 주세요.');
 if(!group.some(r=>r.start<=day&&(!r.end||r.end>day)))reject(422,'학생의 수강 기간 안에서 날짜를 선택해 주세요.');
 const anchors=group.flatMap(r=>{
  const forward=nextWeekday(day,r.w),other=forward===day?[forward]:[offsetDay(forward,-7),forward];
  return other.filter(d=>onDay(r,d)).map(d=>({r,d,move:(Date.parse(day)-Date.parse(d))/86400000}))
 }).sort((a,b)=>{
  if(repeat){
   const endA=a.r.end?offsetDay(a.r.end,a.move):'9999',endB=b.r.end?offsetDay(b.r.end,b.move):'9999';
   if(endA!==endB)return endB.localeCompare(endA)
  }
  return Math.abs(a.move)-Math.abs(b.move)||a.r.id-b.r.id;
 });
 const choice=anchors[0];
 if(!choice)reject(422,'배정할 날짜에 연결할 정규 수업을 찾지 못했어요.');
 const {r,move}=choice;
 const rule:VideoRule={id:'v-'+uuid(),kind:'video',start:time,offset:-5,text:'개별 일정을 준비해 주세요.',sound:true,
  ...(move?{move}:{}),...(repeat?{from:day}:{date:day})};
 validateVideo(b,r,rule,day);
 const rules=lessonRules(r);
 if(rules.length>=200)reject(422,'이 학생의 알림 한도에 도달했어요. 기존 알림을 확인해 주세요.');
 r.alerts=[...rules,rule];
 reconcileVideoMarks(r,rules);
}
function editVideo(b:Book,p:Person,id:number,ruleId:string,day:string,repeat:boolean,c:z.infer<typeof editVideoChange>){
 const r=b.db.find(r=>r.id===id);
 if(!r||r.camp||!allowed(p,r.sub)||!(owns(p)||p.role==='teacher'&&r.sub===0))deny();
 if(r.withdrawn)reject(422,'이미 종료된 등록이에요.');
 const previous=lessonRules(r),rules=previous.slice(),index=rules.findIndex(a=>a.id===ruleId&&videoOn(r,a,day));
 if(index<0)reject(422,'선택한 날짜의 개별 일정이 더 이상 없어요. 시간표를 다시 확인해 주세요.');
 const source=rules[index];
 if(started(day,source.start??0))reject(422,'이미 시작한 개별 일정은 변경하거나 취소할 수 없어요.');
 const recurring=!source.date&&!r.once;
 if(repeat&&!recurring)reject(422,'한 번만 잡힌 개별 일정이에요.');
 if(c.kind==='time'){
  if(weekday(day)===6)reject(422,'토요일에는 개별 일정을 배정하지 않아요.');
  if(c.time===source.start)reject(422,'현재와 다른 시작 시간을 입력해 주세요.');
  const {date:_date,from:_from,until,skip,...base}=source;
  const updated:VideoRule={...base,id:'v-'+uuid(),start:c.time,...(repeat?{from:day,...(until?{until}:{}),...(skip?.length?{skip}:{})}:{date:day})};
  rules.push(updated);
 }
 if(!recurring)rules.splice(index,1);
 else if(repeat){
  if(videoWindow(r,source).min>=day)rules.splice(index,1);
  else rules[index]={...source,until:day}
 }
 else{
  const skip=[...new Set([...(source.skip||[]),day])].sort();
  if(skip.length>200)reject(422,'이 반복 수업의 개별 변경 한도에 도달했어요.');
  rules[index]={...source,skip}
 }
 if(rules.length>200)reject(422,'이 학생의 알림 한도에 도달했어요.');
 r.alerts=rules;
 if(c.kind==='time')validateVideo(b,r,rules.at(-1)!,day);
 reconcileVideoMarks(r,previous);
}

// A registration may specify only the weekday and a room in that day's
// published layout. Resolve all IDs and student tokens on the server.
type RoomChoice={w:number;room:string|null;version?:string};
function defaultRooms(sub:number,w:number){
 const count=sub===0?2:1;
 return Array.from({length:count},(_,i)=>({key:'default_'+sub+'_'+w+'_'+i,name:(i+1)+'교실',tone:i,limit:0}))
}
function publishedRoomLayout(b:Book,r:Row){
 const when=r.start<kstDay()?kstDay():r.start;
 const plan=b.roomPlans?.filter(p=>p.sub===r.sub&&!p.once&&!p.draft&&p.from<=when).sort((a,b)=>b.from.localeCompare(a.from))[0];
 const rooms=plan?.days.find(d=>d.w===r.w)?.rooms??defaultRooms(r.sub,r.w);
 return {when,plan,rooms}
}
function checkUnspecifiedRooms(b:Book,added:Row[]){
 for(const r of added){
  if(r.once||r.camp||r.withdrawn)continue;
  const {plan,rooms}=publishedRoomLayout(b,r);
  if(!plan||rooms.length===1)continue;
  const prior=plan.days.find(d=>d.w===r.w)?.seats.find(([n,,token])=>n===r.id&&token===roomToken(r));
  if(prior&&rooms.some(x=>x.key===prior[1]))continue;
  reject(409,'교실 배정 선택이 빠졌어요. 출석부를 새로고침한 뒤 새 요일의 교실을 선택해 주세요.')
 }
}
function enrollRooms(b:Book,added:Row[],choices:RoomChoice[]){
 if(!added.length){if(choices.length)invalid();return}
 const sub=added[0].sub;
 if(added.some(r=>r.once||r.sub!==sub||r.camp)||new Set(choices.map(x=>x.w)).size!==choices.length||
    new Set(added.map(r=>r.w)).size!==added.length)invalid();
 const all=b.roomPlans||[];
 const layout=(r:Row)=>publishedRoomLayout(b,r);
 // An unknown classroom is never inferred. Even a day with zero rooms must
 // explicitly acknowledge deferral; a single available room is automatic.
 for(const r of added)if(layout(r).rooms.length!==1&&!choices.some(c=>c.w===r.w))
  reject(422,'새로 추가한 요일의 교실을 선택해 주세요.');
 const work=choices.map(c=>{
  const rows=added.filter(x=>x.w===c.w);
  if(rows.length!==1)invalid();
  const r=rows[0];
  const {when,plan,rooms}=layout(r);
  if(c.version!==plan?.version||rooms.length===1||(c.room!==null&&!rooms.some(v=>v.key===c.room)))
    reject(409,'교실 배치가 바뀌었어요. 최신 시간표에서 등록할 교실을 다시 선택해 주세요.');
  return {r,when,plan,room:c.room,automatic:false}
 });
 // Store single-room assignments when a layout exists, so adding another
 // room later doesn't turn an already known seat into an unassigned one.
 for(const r of added){
  const {when,plan,rooms}=layout(r);
  if(rooms.length===1)work.push({r,when,plan,room:rooms[0].key,automatic:true})
 }
 const initial=work.filter(x=>!x.plan&&!x.automatic&&x.room!==null);
 let baseline:ClassroomPlan|undefined;
 if(initial.length){
  // Before the first saved layout, English uses the original left and
  // right columns. Keep those seats when materializing an explicit choice.
  const from=kstDay();
  const days=[1,2,3,4,5,6,0].map(w=>{
   const rooms=defaultRooms(sub,w),seats:ClassroomPlan['days'][number]['seats']=[];
   for(const row of b.db){
    if(row.sub!==sub||row.w!==w||row.once||row.camp||row.withdrawn||!row.source)continue;
    const cell=row.source.cells[0]||row.source;
    seats.push([row.id,rooms[cell.c%rooms.length].key,roomToken(row)])
   }
   return {w,rooms,seats}
  });
  baseline={sub,from,draft:false,once:false,version:uuid(),days,moves:[]}
 }
 const touched=new Set<ClassroomPlan>();
 function put(p:ClassroomPlan,r:Row,room:string){
  // A recycled numeric ID must never inherit another registration's seat.
  for(const d of p.days)d.seats=d.seats.filter(([n])=>n!==r.id);
  p.days.find(d=>d.w===r.w)!.seats.push([r.id,room,roomToken(r)]);
  if(p!==baseline)touched.add(p)
 }
 for(const {r,when,plan,room} of work){
  if(!room)continue;
  const p=plan||baseline;
  if(p)put(p,r,room);
  // A previously scheduled future layout must not silently lose a new seat.
  // Carry it forward only when the exact room key still exists; never replace
  // a valid deliberate future assignment or guess a different classroom.
  for(const later of all){
   if(later.sub!==sub||later.draft||later.once||later.from<=when||!onDay(r,nextWeekday(later.from,r.w)))continue;
   const col=later.days.find(d=>d.w===r.w)!;
   if(col.seats.some(([id,key,token])=>id===r.id&&token===roomToken(r)&&col.rooms.some(c=>c.key===key)))continue;
   if(col.rooms.some(c=>c.key===room))put(later,r,room)
  }
 }
 for(const p of touched)p.version=uuid();
 if(baseline){
  // A draft created before the first explicit assignment must not be
  // silently rebased: that would allow it to overwrite the new seats.
  all.push(baseline)
 }
 if(baseline||touched.size){
  classroomHistory.parse(all);
  b.roomPlans=all
 }
}

// Linking subject registrations can change a legacy row's student key.
function linkSeatIdentity(b:Book,r:Row,studentKey:string){
 if(r.studentKey===studentKey)return;
 const prior=roomToken(r);
 r.studentKey=studentKey;
 const current=roomToken(r);
 for(const p of b.roomPlans||[])if(p.sub===r.sub){
  for(const d of p.days)for(const a of d.seats)if(a[0]===r.id&&a[2]===prior)a[2]=current;
  for(const m of p.moves)if(m.id===r.id&&m.token===prior)m.token=current
 }
}
function roomToken(r:Row){return (r.studentKey||'local')+'_'+r.w+'_'+r.id}
function applyClassrooms(b:Book,p:Person,c:z.infer<typeof classroomChanges>){
 if(!owns(p))deny();
 const sub='sub' in c?c.sub:c.plan.sub;
 if(!allowed(p,sub)||!b.settings[sub])deny();
 if(c.mode==='pin'){
  if(b.originals?.some(a=>a.sub===sub))conflict();
  captureOriginal(b,sub);
  if(!b.originals?.some(a=>a.sub===sub))reject(422,'먼저 정규 수업을 등록해 주세요.');
  return
 }
 const all=b.roomPlans||[];
 const keep=all.filter(a=>a.sub!==sub||!a.draft);
 if(c.mode==='discard'){b.roomPlans=keep;return}
 const plan=c.plan;
 if(!plan.draft)invalid();
 const from=plan.from;
 if(from<kstDay())reject(422,'적용 시작일을 오늘 또는 이후로 지정해 주세요.');
 const prev=keep.filter(a=>a.sub===sub&&(a.once?plan.once&&a.from===from:a.from<=from))
  .sort((a,b)=>b.from.localeCompare(a.from)||Number(b.once)-Number(a.once))[0];
 if(prev?.version!==plan.base)reject(409,'기준 배치가 바뀌었어요. 최신 배치를 확인해 주세요.');
 const byId=new Map(b.db.map(r=>[r.id,r]));
 const moves=new Map(plan.moves.map(x=>[x.id,x]));
 function find(n:number,token:string,retainFuture=false){
  const r=byId.get(n);
  if(!r||r.sub!==sub||r.once||r.camp||r.withdrawn||roomToken(r)!==token||!onDay(r,nextWeekday(retainFuture&&!plan.once&&r.start>from?r.start:from,r.w)))
   reject(409,'수업 정보가 바뀌었어요. 변경된 시간표로 다시 열어 주세요.');
  return r
 }
 for(const d of plan.days)for(const [n,,token] of d.seats){
  const r=find(n,token,!moves.has(n));
  if((moves.get(n)?.w??r.w)!==d.w)invalid()
 }
 const changes=plan.moves.map(m=>{
  const r=find(m.id,m.token),start=nextWeekday(from,r.w),dest=nextWeekday(from,m.w);
  const was=plan.once?at(r,start):at({...r,special:{}},start);
  if(r.provisional||r.duration!==m.length||was!==m.was||m.time+r.duration>1440)
   reject(422,'기존 수업 시간과 수업 길이를 확인해 주세요.');
  if(plan.once&&(m.w!==r.w||start!==from))invalid();
  if(r.end&&r.end<=dest)reject(422,'종료된 수업은 이동할 수 없어요.');
  return {m,r,start,dest}
 });
 captureOriginal(b,sub);
 if(!b.originals?.some(a=>a.sub===sub))captureOriginal(b,sub,from);
 if(c.mode==='draft'){
  b.roomPlans=classroomHistory.parse([...keep,{...plan,version:uuid()}]);
  return
 }
 // Validate all source records before mutating the transaction-local book.
 const replacements=new Map<number,Row>();
 let free=b.db.reduce((n,x)=>Math.max(n,x.id),0);
 for(const {r,m,start,dest} of changes){
  const affected=(d:string)=>plan.once?d===from:d>=start;
  if(Object.keys(r.marks).some(affected))reject(422,r.name+' 학생의 출결 기록이 있어요. 기록 이후로 적용일을 변경해 주세요.');
  if(!plan.once&&(Object.keys(r.special).some(affected)||Object.keys(r.times).some(d=>d>start)))
   reject(422,r.name+' 학생의 별도 시간 변경이 있어요. 기존 일정을 확인해 주세요.');
  if(plan.once){
   if(isClosed(b,sub,from)||campOverride(b,r,from))reject(422,'휴원 또는 특강 일정과 겹쳐요.');
   r.special[from]=m.time;continue
  }
  if(m.w===r.w){r.times[start]=m.time;continue}
  if(Object.keys(r.notes||{}).some(affected)||Object.keys(r.memoLog||{}).some(affected)||
    r.alerts?.some(x=>x.kind!=='video'&&x.date&&affected(x.date)))
   reject(422,r.name+' 학생에게 지정된 메모나 개별 알림이 있어요. 해당 날짜를 먼저 확인해 주세요.');
  const fresh:Row={id:++free,name:r.name,sub,w:m.w,start:dest,end:r.end??null,duration:r.duration,once:false,
   times:{[dest]:m.time},special:{},marks:{},family:studentGroup(r)};
  for(const f of ['tag','studentKey','countDay','tint'] as const)if(r[f]!==undefined)Object.assign(fresh,{[f]:r[f]});
  const rules=r.alerts?.filter(x=>x.kind!=='video'&&!x.date);
  if(rules?.length)fresh.alerts=rules;
  endRegular(r,start);replacements.set(r.id,fresh)
 }
 if(free>2147483647||b.db.length+replacements.size>10000)reject(422,'수업 수를 확인해 주세요.');
 for(const x of replacements.values()){
  if(b.db.some(r=>!r.camp&&!r.once&&!r.withdrawn&&r.w===x.w&&r.sub===sub&&sameLearner(r,x)&&
   (!x.end||r.start<x.end)&&(!r.end||r.end>x.start)&&onDay(r,nextWeekday(r.start>x.start?r.start:x.start,r.w))))
    reject(422,x.name+' 학생의 같은 요일 정규 수업이 이미 있어요.');
  protectVideoAttendance(b,x);b.db.push(x)
 }
 for(const {r,dest} of changes)checkRoom(b,replacements.get(r.id)||r,dest,true,plan.once);
 for(const d of plan.days)for(const seat of d.seats){
  const fresh=replacements.get(seat[0]);
  if(fresh){seat[0]=fresh.id;seat[2]=roomToken(fresh)}
 }
 const saved={...plan,draft:false,moves:[],version:uuid()};
 delete saved.base;
 const others=all.filter(a=>a.sub!==sub||(a.draft?(!plan.version||a.version!==plan.version):a.once!==plan.once||a.from!==from));
 b.roomPlans=classroomHistory.parse([...others,saved])
}

function changeMemoSchedule(b:Book,p:Person,id:number,c:z.infer<typeof memoSchedule>,today:string){
 const target=b.db.find(r=>r.id===id);
 if(!target||target.camp||!allowed(p,target.sub)||!['teacher','director'].includes(p.role))deny();
 if(target.withdrawn||c.from<today)reject(422,'오늘 이후의 수업을 선택해 주세요.');
 const group=registration(b,target).filter(r=>!r.withdrawn);
 const details={name:target.name,tag:target.tag,sub:target.sub};
 if(c.kind==='video'){
  if(!owns(p)&&target.sub!==0)reject(422,'개별 일정은 담당 선생님이나 원장님이 변경할 수 있어요.');
  if(weekday(c.to)===6)reject(422,'토요일에는 개별 일정을 배정하지 않아요.');
  if(c.to<today)reject(422,'변경할 날짜는 오늘 이후로 선택해 주세요.');
  const matches=group.flatMap(r=>lessonRules(r).filter(a=>videoOn(r,a,c.from)&&(!c.ruleId||r.id===id&&a.id===c.ruleId)).map(a=>({r,a})));
  if(matches.length!==1)reject(422,matches.length?'그날 개별 일정이 여러 건이에요. 개별 일정표에서 변경할 수업을 선택해 주세요.':'선택한 날짜에 개별 일정이 없어요. 기존 개별 일정 날짜를 확인해 주세요.');
  const {r,a}=matches[0],move=Math.round((Date.parse(c.to)-Date.parse(c.from))/86400000)+(a.move||0);
  if(started(c.from,a.start!))reject(422,'이미 시작한 개별 일정은 변경할 수 없어요.');
  if(Math.abs(move)>6)reject(422,'기존 수업 날짜에서 6일 이내의 새 날짜를 선택해 주세요.');
  if(c.repeat&&(a.date||r.once))reject(422,'한 번만 등록된 개별 일정이에요. 반복 수업을 바꾸려면 정기 수업 날짜를 골라 주세요.');
  if(c.to===c.from&&a.start===c.time)reject(422,'기존 개별 일정과 요일·시간이 같아요.');
  const previous=lessonRules(r),list=previous.slice(),index=list.findIndex(x=>x.id===a.id);
  if(a.date)list.splice(index,1);
  else if(c.repeat){
   if(videoWindow(r,a).min>=c.from)list.splice(index,1);
   else list[index]={...a,until:c.from}
  }
  else list[index]={...a,skip:[...new Set([...(a.skip||[]),c.from])]};
  const {date:_date,from:_from,until:_until,skip:_skip,...ruleBase}=a;
  const delta=Math.round((Date.parse(c.to)-Date.parse(c.from))/86400000);
  const skip=(a.skip||[]).filter(d=>d>=c.from).map(d=>offsetDay(d,delta));
  // The exclusive end is in occurrence dates, just like the exceptions.
  // Shift the boundary by the same amount to avoid adding an extra week.
  const until=c.repeat&&a.until?offsetDay(a.until,delta):undefined;
  list.push({...ruleBase,id:'v-'+uuid(),start:c.time,move,...(c.repeat?{from:c.to,...(until?{until}:{}),...(skip.length?{skip}:{})}:{date:c.to})});
  r.alerts=row.shape.alerts.parse(list);
  validateVideo(b,r,r.alerts!.at(-1)!,c.to);
  reconcileVideoMarks(r,previous);
  return {...details,kind:c.kind,from:c.from,to:c.to,beforeTime:a.start,afterTime:c.time,repeat:c.repeat,...(until?{until}:{})}
 }
 if(target.once||!enrolled(target,today))reject(422,'현재 등록 중인 정규 수업을 선택해 주세요.');
 if(new Set(c.days).size!==c.days.length)invalid();
 const active=group.filter(r=>!r.once&&onDay(r,nextWeekday(c.from,r.w)));
 if(!active.length||ambiguous(group))reject(422,'이 학생의 정규 수업이나 동명이인 등록을 먼저 확인해 주세요.');
 const added=c.days.filter(w=>!active.some(r=>r.w===w)),removed=active.filter(r=>!c.days.includes(r.w));
 if(c.allTime&&c.time===undefined)invalid();
 for(const r of removed){
  const end=nextWeekday(c.from,r.w);
  if(Object.keys(r.marks).some(d=>d>=end)||Object.keys(r.special).some(d=>d>=end))
   reject(422,'종료할 요일에 출결이나 변경 시간이 남아 있어요. 해당 기록을 먼저 확인해 주세요.');
 }
 const regular=(r:Row,d:string)=>r.times[Object.keys(r.times).filter(x=>x<=d).sort().at(-1)??''];
 const before=active.map(r=>({w:r.w,time:regular(r,nextWeekday(c.from,r.w)),duration:r.duration})).sort((a,b)=>(a.w+6)%7-(b.w+6)%7);
 if(before.some(x=>!Number.isInteger(x.time)))reject(422,'기존 등원 시간이 비어 있어요. 시간표에서 먼저 확인해 주세요.');
 const existing=c.allTime?active.filter(r=>c.days.includes(r.w)&&regular(r,nextWeekday(c.from,r.w))!==c.time):[];
 if(!added.length&&!removed.length&&!existing.length)reject(422,'기존 정규 수업 요일과 시간이 같아요.');
 for(const r of existing){
  const start=nextWeekday(c.from,r.w);
  if(Object.keys(r.marks).some(d=>d>=start))reject(422,'변경할 요일에 이미 출결을 기록했어요. 마지막 기록 다음 날부터 적용해 주세요.');
  if(Object.keys(r.times).some(d=>d>start))reject(422,'변경할 요일에 이미 예약된 등원 시간 변경이 있어요. 적용 날짜를 확인해 주세요.');
 }
 const defaults=before[0],uniform=before.every(r=>r.time===defaults.time);
 if(added.length&&(!before.every(r=>r.duration===defaults.duration)||active.some(r=>r.provisional)))reject(422,'기존 수업 시간이 미확정이거나 요일별 수업 길이가 달라요. 개별 시간표에서 확인해 주세요.');
 if(added.length&&c.time===undefined&&!uniform)reject(422,'요일마다 등원 시간이 달라요. 새 요일의 등원 시간을 정해 주세요.');
 const t=c.time??defaults.time,n=defaults.duration;
 if(added.length&&(!Number.isInteger(t)||t<0||t+n>1440))reject(422,'새 등원 시간과 수업 길이를 확인해 주세요.');
 captureOriginal(b,target.sub);
 for(const r of removed)endRegular(r,nextWeekday(c.from,r.w));
 const ids=new Set(b.db.map(r=>r.id));let newId=1;
 const newWeekdays:Row[]=[];
 for(const w of [...added,...existing.map(r=>r.w)]){
  const start=nextWeekday(c.from,w),prior=existing.find(r=>r.w===w),length=prior?.duration??n;
  if(t+length>1440)reject(422,'새 등원 시간과 수업 길이를 확인해 주세요.');
  if(!prior&&group.some(r=>r.w===w&&(!r.end||r.end>start)))reject(422,'새 요일에 이미 예정된 시간표가 있어요.');
  const fresh:Row={id:1,name:target.name,sub:target.sub,w,duration:length,start,end:null,once:false,times:{[start]:t},marks:{},special:{},family:studentGroup(target)};
  for(const field of ['tag','studentKey','countDay','tint'] as const)Object.assign(fresh,target[field]===undefined?{}:{[field]:target[field]});
  while(ids.has(newId))newId++;
  fresh.id=newId;ids.add(newId++);
  if(prior){prior.times[start]=t;prior.estimated=false;prior.provisional=false}
  else {protectVideoAttendance(b,fresh);b.db.push(fresh);newWeekdays.push(fresh)}
  checkRoom(b,prior||fresh,start,true)
 }
 if(c.roomChoices!==undefined)enrollRooms(b,newWeekdays,c.roomChoices);
 else checkUnspecifiedRooms(b,newWeekdays);
 const after=c.days.map(w=>{const prev=before.find(r=>r.w===w);return {w,time:prev&&!c.allTime?prev.time:t,duration:prev?.duration??n}}).sort((a,b)=>(a.w+6)%7-(b.w+6)%7);
 return {...details,kind:c.kind,from:c.from,before,after,added}
}

// Metadata stays outside the editable rows. The server records only schedule
// details after validation, alongside the same revision as the actual edit.
type LessonSlot=[string,number];
type LessonUpdate={
 id:number;sub:number;date:string;ts:number;by:'teacher'|'director';
 kind:'absence'|'videoAbsence'|'time'|'length'|'start'|'end'|'video';
 previous?:LessonSlot;next?:LessonSlot;repeat?:boolean;
};
type BookWrite=Extract<z.infer<typeof requestBody>,{action:'classrooms'|'catalog'|'camp'|'save'|'student'|'assignVideo'|'editVideo'|'memoSchedule'}>;
const updateEncoder=new TextEncoder();
const updateBytes=(text:string)=>updateEncoder.encode(text).byteLength;

function withLessonUpdates(b:Book,prior:Book,input:BookWrite,p:Person,ts:number,partial=false){
 const current=new Map(b.db.map(r=>[r.id,r]));
 const fresh:LessonUpdate[]=[];
 function add(r:Row,kind:LessonUpdate['kind'],date:string,previous?:LessonSlot,next?:LessonSlot,repeat?:boolean){
  if(!allowed(p,r.sub)||!date)return;
  fresh.push({id:r.id,sub:r.sub,kind,date,by:owns(p)?'director':'teacher',ts,previous,next,repeat:repeat||undefined})
 }
 const keys=(a:object={},b:object={})=>new Set([...Object.keys(a),...Object.keys(b)]);
 function compareAttendance(r:Row,old:Row,before:Booking[],after:Booking[]){
  const slots=(list:Booking[])=>new Map(list.map(k=>[k.from,[k.date,k.start] as LessonSlot]));
  const past=slots(before),currentSlots=slots(after);
  for(const d of new Set([...keys(old.marks,r.marks),...past.keys(),...currentSlots.keys()])){
   const prev=past.get(d),next=currentSlots.get(d),changed=!eq(prev,next);
   const absent=(x:Row)=>['x','o','n'].includes(x.marks[d]);
   if(changed||old.marks[d]!==r.marks[d]&&(absent(old)||absent(r)))
    add(r,'absence',d,changed?prev:undefined,next)
  }
  for(const d of keys(old.videoMarks,r.videoMarks)){
   if((old.videoMarks?.[d]==='x')!==(r.videoMarks?.[d]==='x'))add(r,'videoAbsence',d)
  }
 }
 function compareSchedule(r:Row,old?:Row){
  if(r.withdrawn)return;
  if(!old){
   const first=nextWeekday(r.start,r.w);
   if(onDay(r,first))add(r,'start',first,undefined,[first,at(r,first)],!r.once);
   return
  }
  if(r.end!==old.end){
   if(r.end&&onDay(old,r.end))add(r,'end',r.end,[r.end,at(old,r.end)],undefined,!r.once);
   if(old.end&&onDay(r,old.end))add(r,'start',old.end,undefined,[old.end,at(r,old.end)],!r.once)
  }
  const fixed=new Set<string>();
  for(const d of keys(old.times,r.times))if(old.times[d]!==r.times[d])fixed.add(nextWeekday(d,r.w));
  const dates=new Set(fixed);
  for(const d of keys(old.special,r.special))if(old.special[d]!==r.special[d])dates.add(d);
  for(const d of dates){
   if(!onDay(r,d)||!onDay(old,d))continue;
   const recurring=fixed.has(d)&&!r.once;
   const time=(x:Row)=>at(recurring?{...x,special:{}}:x,d);
   if(time(r)!==time(old))add(r,'time',d,[d,time(old)],[d,time(r)],recurring)
  }
  if(old.duration!==r.duration){
   const d=nextWeekday(r.start>kstDay()?r.start:kstDay(),r.w);
   if(onDay(r,d))add(r,'length',d,[d,old.duration],[d,r.duration],!r.once)
  }
 }
 if(input.action==='save'&&!input.delta.initial){
  // The validated "before" entries match the database. New teacher enrollments
  // can be assigned different permanent IDs, so resolve those from the book.
  if(input.delta.enroll){
   const existed=new Set(prior.db.map(r=>r.id));
   for(const r of b.db)if(!existed.has(r.id))compareSchedule(r)
  }else for(const {id,before,after} of input.delta.rows){
   const r=current.get(id);
   if(!r||!after)continue;
   const old=before?.row;
   compareSchedule(r,old);
   if(!old)continue;
   compareAttendance(r,old,before.bookings,after.bookings);
   if(!eq(old.alerts,r.alerts)){
    const existing=new Set(lessonRules(old).filter(a=>a.kind==='video').map(a=>a.id));
    for(const a of lessonRules(r))if(a.kind==='video'&&!existing.has(a.id)&&a.start!=null){
     const d=a.date||a.from;
     if(d&&videoOn(r,a,d))add(r,'video',d,undefined,[d,a.start],!a.date&&!r.once)
    }
   }
  }
 }else if(input.action==='classrooms'&&input.change.mode==='publish'&&input.change.plan.moves.length>0||input.action==='student'&&input.change.kind==='endWeekday'||input.action==='memoSchedule'&&input.change.kind==='week'){
  const old=new Map(prior.db.map(r=>[r.id,r]));
  for(const r of b.db)if(allowed(p,r.sub))compareSchedule(r,old.get(r.id))
 }else if(input.action==='assignVideo'||input.action==='editVideo'||input.action==='memoSchedule'&&input.change.kind==='video'){
  // The backing weekday can be different from the day on the video timetable.
  const target=current.get(input.id)!;
  const old=new Map(prior.db.map(r=>[r.id,r]));
  for(const r of registration(b,target)){
   const was=old.get(r.id);
   if(!was||eq(was.alerts,r.alerts))continue;
   const rules=lessonRules(was),nextRules=lessonRules(r);
   const from=input.action==='memoSchedule'?input.change.from:input.day;
   const removed=rules.find(a=>videoOn(was,a,from)&&!nextRules.some(q=>q.id===a.id&&videoOn(r,q,from)));
   const inserted=nextRules.find(a=>a.kind==='video'&&!rules.some(x=>x.id===a.id));
   const to=inserted?.date||inserted?.from||from;
   const repeat=input.action==='memoSchedule'?input.change.kind==='video'&&input.change.repeat:input.repeat;
   if(removed||inserted)add(r,'video',from,removed?[from,removed.start!]:undefined,inserted?[to,inserted.start!]:undefined,repeat)
  }
 }
 // Drop orphaned notices before an ID can be reused. The book's actual data
 // always has priority over this bounded, recent display history.
 const kept:LessonUpdate[]=[];
 let budget=80000;
 const old=input.action==='save'&&input.delta.initial?[]:prior.lessonUpdates||[];
 for(const e of [...fresh,...old]){
  const r=current.get(e.id);
  if(!r&&!partial||r?.withdrawn&&(e.kind!=='absence'||!r.marks[e.date]))continue;
  const correction=input.action==='student'&&input.change.kind==='correctSubject'||input.action==='camp'&&input.change.kind==='correct';
  if(r&&r.sub!==e.sub&&!correction)continue;
  const note=!r||r.sub===e.sub?e:{...e,sub:r.sub};
  budget-=updateBytes(JSON.stringify(note))+1;
  if(budget<0||kept.length>=500)break;
  kept.push(note)
 }
 if(kept.length)b.lessonUpdates=kept
}

function guardRetention(input:BookWrite,from:string){
 function expired():never{return reject(422,'보관 기간이 지난 수업이에요. '+from+'부터 기록할 수 있어요.')}
 if(input.action==='camp'&&('from' in input.change&&input.change.from<from||input.change.kind==='create'&&input.change.info.from<from))expired();
 if(input.action==='student'&&input.change.kind==='endWeekday'&&input.change.from<from)expired();
 if(input.action!=='save')return;
 if(input.delta.closures?.after.some(c=>c.end<from)||input.delta.holidayOpenDays?.after.some(d=>d<from))expired();
 for(const {before,after} of input.delta.rows){
  if(!after)continue;
  const r=after.row;
  if(r.start<from&&r.start!==before?.row.start||r.end&&r.end<=from&&r.end!==before?.row.end)expired();
  for(const field of ['marks','notes','memoLog','videoMarks','special','times','handled'] as const){
   for(const d of Object.keys(r[field]||{})){
    if(d.slice(0,10)>=from)continue;
    if(field==='marks'&&before?.row.marks[d]&&before.bookings.some(k=>k.from===d&&k.date>=from))continue;
    if(!eq(r[field]?.[d],before?.row[field]?.[d]))expired()
   }
  }
  if(after.bookings.some(k=>k.date<from||k.from<from&&!before?.bookings.some(o=>k.from===o.from)))expired();
  if(r.alerts?.some(a=>a.date&&a.date<from||a.until&&a.until<=from))expired()
 }
}

// Plain attendance changes can use just one student partition. Edits that
// affect capacity, scheduling, separate video attendance or bookings go
// through the complete validator. The client never chooses the SQL scope.
function singleEdit(input:BookWrite,head:School,p:Person):Edit|undefined{
 if(input.action!=='save'||input.clientRev!==head.rev)return;
 const patch=input.delta;
 if(patch.rooms.length||patch.initial||patch.enroll||patch.roomChoices!==undefined||patch.closures||patch.holidayOpenDays||patch.rows.length!==1)return;
 const {id,before,after}=patch.rows[0];
 if(!before||!after||id!==before.row.id||id!==after.row.id||!eq(before.bookings,after.bookings)||before.row.makeupCredit||before.bookings.some(k=>k.split||k.from<head.retained_from))return;
 const {marks:a,notes:n1,memoLog:l1,handled:h1,...restA}=before.row;
 const {marks:b,notes:n2,memoLog:l2,handled:h2,...restB}=after.row;
 if(!eq(restA,restB)||!allowed(p,restA.sub)||restA.withdrawn)return;
 // Reopening a seat requires the whole room's bookings, including other lanes.
 if(Object.keys(a).some(d=>['x','o','n'].includes(a[d])&&!['x','o','n'].includes(b[d])))return;
 const camps=(JSON.parse(head.book) as Book).camps||[];
 if(camps.length&&[...Object.keys(a),...Object.keys(b)].some(d=>a[d]!==b[d]&&camps.some(c=>d>=c.from&&d<=c.to)))return;
 return {id,lane:laneFor(before.row),sub:restA.sub}
}
function editReply(p:Person,s:School,b:Book,e:Edit,size?:number){
 p=scopePerson(p,b);
 const row=b.db.find(r=>r.id===e.id&&r.sub===e.sub);
 if(!allowed(p,e.sub)||!row)deny();
 return {edit:row,stamp:p.stamp,rev:s.rev,updated:s.updated,retainedFrom:s.retained_from,
   used:owns(p)?usage(size||s.packed_bytes):undefined,lessonUpdates:(b.lessonUpdates||[]).filter(x=>allowed(p,x.sub))}
}
async function run(db:D1Database,actor:Person,body:unknown,useCalendar=false){
 const input=requestBody.parse(body);
 let p=actor;
 if(input.action!=='read'&&input.stamp!==p.stamp)deny();
 if(input.action==='initialize'||input.action==='features'||input.action==='classrooms'||input.action==='catalog'||input.action==='read'||input.action==='save'||input.action==='camp'||input.action==='student'||input.action==='memoSchedule'||input.action==='assignVideo'||input.action==='editVideo'){
  for(let retry=0;retry<3;retry++){
   const cached=input.action==='read'&&input.stamp===p.stamp?input.rev??-1:-1;
   const from=retentionStart();
   const school=await db.prepare('SELECT s.id,s.label,s.updated,s.rev,s.retained_from,s.packed_bytes,s.last_edit,CASE WHEN s.rev=? AND s.retained_from>=? THEN NULL ELSE s.book END AS book FROM schools s JOIN members m ON s.id=m.school WHERE s.active=1 AND s.id=? AND m.uid=? AND m.stamp=?').bind(cached,from,p.school,p.uid,p.stamp).first<School>();
   if(!school)deny();
   // Also enforce expiry on authenticated access, including a cached poll
   // across midnight. Reload after maintenance to avoid overwriting a save.
   if(school.retained_from<from){await retainSchool(db,school,from);continue}
   if(input.action==='read'&&school.rev===cached)return view(p,school,true);
   if(input.action!=='read'&&input.action!=='save'&&school.rev!==input.rev)conflict();
   let scoped:Edit|undefined;
   if(input.action==='read'){
    if(input.partial&&cached>=0&&cached===school.rev-1&&school.last_edit){
     const e=JSON.parse(school.last_edit) as Edit;
     if(allowed(actor,e.sub))scoped=e
    }
   }else if(input.action!=='initialize'&&input.action!=='features')scoped=singleEdit(input,school,actor);
   const snapshot=await loadParts(db,school,scoped?.lane,actor);
   if(!snapshot)continue;
   const data=snapshot.data;
   if(input.action==='read')return scoped?editReply(actor,school,data,scoped,snapshot.size):view(actor,school,false,data,snapshot.size);
   if(input.action==='initialize'||input.action==='features'){
    if(!owns(actor))deny();
    if(input.action==='initialize'){
     if(!data.needsSetup||!freshArchiveTarget(school,data)||await db.prepare('SELECT school FROM onda_book_written WHERE school=?').bind(p.school).first())
       reject(409,'이미 설정된 출석부입니다. 새로고침해 주세요.');
     initializeCourses(data,input.courses,from)
    }else if(data.needsSetup)reject(409,'처음 설정을 먼저 마쳐 주세요.');
    data.features=input.features;
    checkFeatures(data);
    const updated=Date.now(), saved=await persist(db,school,snapshot,data,{now:updated,actor});
    if(!saved)conflict();
    return view(actor,{...school,rev:school.rev+1,updated,packed_bytes:saved.weight},false,data,saved.size)
   }
   if(data.needsSetup)reject(409,'먼저 과목과 교실을 설정하세요.');
   if(input.action==='camp'&&data.features?.camp===false)reject(409,'학원 관리에서 특강 시간표를 먼저 켜세요.');
   if((input.action==='assignVideo'||input.action==='editVideo')&&data.features?.video===false)reject(409,'학원 관리에서 개별 일정을 먼저 켜세요.');
   p=scopePerson(actor,data);
   guardRetention(input,from);
   if(useCalendar&&kstDay()>='2027-01-01')cachedDays.set(data.settings,await cachedHolidayDays(db));
   if(input.action==='catalog')await manageCatalog(db,data,p,input.change);
   // Ordinary patches supply verified before-images. Only commands which
   // mutate timetable rows in place need a separate copy of the prior rows.
   const prior={...data};
   delete data.lessonUpdates;
   const releasing=input.action==='camp'&&['delete','end','leave'].includes(input.change.kind);
   if(input.action==='classrooms'&&input.change.mode==='publish'&&input.change.plan.moves.length>0||releasing||input.action==='assignVideo'||input.action==='editVideo'||input.action==='memoSchedule'&&input.confirm||input.action==='student'&&input.change.kind==='endWeekday')prior.db=structuredClone(data.db);
   if(input.action==='classrooms')applyClassrooms(data,p,input.change);
   const campPlan=input.action==='camp'?changeCamp(data,p,input.change):null;
   const plan=input.action==='memoSchedule'?changeMemoSchedule(data,p,input.id,input.change,kstDay()):null;
   if(input.action==='memoSchedule'&&!input.confirm)return {plan,rev:school.rev};
   if(input.action==='assignVideo')assignVideo(data,p,input.id,input.day,input.time,input.repeat);
   if(input.action==='editVideo')editVideo(data,p,input.id,input.ruleId,input.day,input.repeat,input.change);
   if(input.action==='student')manageStudent(data,p,input.id,input.change);
   if(input.action==='save')apply(data,p,input.delta);
   checkFeatures(data);
   if(input.action!=='catalog'&&(data.camps?.length||releasing))
    validateCamps(data,p,input.action==='save'?affectedAttendanceDays(input.delta):undefined,releasing?campRestorations(prior,data):undefined);
   if(input.action==='camp'&&!input.confirm){
    return {plan:campPlan,rev:school.rev}
   }
   const updated=Date.now();
   withLessonUpdates(data,prior,input,p,updated,!!scoped);
   if(input.action==='save'&&input.delta.rows.some(e=>e.before?.bookings.some(k=>k.from<from))
      ||input.action==='student'&&input.change.kind==='finish'&&input.change.from<from)
    trimBook(data,from);
   const saved=await persist(db,school,snapshot,data,{now:updated,actor,edit:scoped});
   if(saved){
    const latest={...school,updated,rev:school.rev+1,packed_bytes:saved.weight};
    return scoped?editReply(actor,latest,data,scoped,saved.size):
     {...view(p,latest,false,data,saved.size),...(campPlan?{campPlan}:{})}
   }
  }
  conflict()
 }
 if(!owns(p))deny();
 if(input.action==='assign')await requireActiveMask(db,p.school,input.mask);
 if(input.action==='assign'||input.action==='remove'){
  const where=" WHERE id=? AND school=? AND role='teacher' AND stamp=?";
  const action=input.action==='remove'?db.prepare('DELETE FROM members'+where).bind(input.target,p.school,input.prior):
   db.prepare('UPDATE members SET mask=?,stamp=?'+where).bind(input.mask,uuid(),input.target,p.school,input.prior);
  if(!(await action.run()).meta.changes)conflict()
 }
 return team(db,p)
}
function reply(body:unknown,status=200){
 return Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Vary':'Cookie'}})
}
const schoolCode=(school:string)=>school.slice(0,8).toUpperCase();
async function digest(value:string){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
export async function passwordHash(pass:string,salt=uuid()){
 const enc=new TextEncoder();
 let bytes:BufferSource=enc.encode(pass.normalize('NFC'));
 for(let i=0;i<6;i++){
  const key=await crypto.subtle.importKey('raw',bytes,'PBKDF2',false,['deriveBits']);
  bytes=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt+':'+i),iterations:100000},key,256);
 }
 return 'v1$'+salt+'$'+btoa(String.fromCharCode(...new Uint8Array(bytes as ArrayBuffer)))
}
async function matches(handle:string,pass:string,stored:string){
 if(pass.length>128)return false;
 if(!stored.startsWith('v1$'))return false;
 const hash=await passwordHash(pass,stored.split('$')[1]);
 let diff=hash.length^stored.length;
 for(let i=0;i<hash.length;i++)diff|=hash.charCodeAt(i)^stored.charCodeAt(i);
 return diff===0
}
const loginName=z.string().trim().toLowerCase().regex(/^[가-힣a-z0-9_-]{3,24}$/);
const cookieName='__Host-onda';
async function enter(db:D1Database,member:string,keep:boolean,proof?:string){
 const value=uuid()+uuid(),seconds=keep?604800:43200;
 const insert=db.prepare("INSERT INTO sessions(digest,member,expires) SELECT ?,id,? FROM members WHERE id=? AND (? IS NULL OR EXISTS(SELECT 1 FROM logins WHERE member=? AND digest=?))").bind(await digest(value),Date.now()+seconds*1000,member,proof||null,member,proof||null);
 const ops=[db.prepare("DELETE FROM sessions WHERE expires<?").bind(Date.now()),insert];
 if(proof)ops.push(db.prepare("UPDATE logins SET seen=1,attempts=0,attempt_until=0 WHERE member=?").bind(member));
 const out=await db.batch(ops);
 if(!out[1].meta.changes)deny();
 const r=reply({ok:true});r.headers.set("Set-Cookie",cookieName+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict'+(keep?'; Max-Age='+seconds:''));
 return r
}
// The owner's portable file carries only classroom records, never jobs,
// account credentials, sessions, recovery information or parent link tokens.
const slot=z.tuple([date,integer(0,1440)]);
const backupSchema=z.object({
 format:z.literal('onda-classroom-1'),
 created:integer(0,Number.MAX_SAFE_INTEGER),label:line,
 data:z.object({
  features:featuresSchema.optional(),
  separateStudents:z.array(z.tuple([ident,ident]).refine(([x,y])=>x<y)).refine(p=>new Set(p.map(v=>v.join('/'))).size===p.length).optional(),
  originals:originalsSchema.optional(),pastCourses:pastSchema.optional(),roomPlans:classroomHistory.optional(),db:z.array(row).max(10000),bookings:z.array(booking),settings:z.array(room).min(1).max(31),
  closures:closures.optional(),holidayOpenDays:holidayOpenDays.optional(),removedSubjects:z.array(subject).optional(),
  camps:z.array(campInfo.extend({id:ident,ended:date.optional(),changes:z.array(z.object({
   ts:integer(0,Number.MAX_SAFE_INTEGER),by:z.string().max(120),message:z.string().max(2000),directorOnly:z.literal(true).optional()
  }).strict())}).strict()).optional(),
  lessonUpdates:z.array(z.object({id,sub:subject,date,ts:integer(0,Number.MAX_SAFE_INTEGER),by:z.enum(['teacher','director']),
   kind:z.enum(['absence','videoAbsence','time','length','start','end','video']),
   previous:slot.optional(),next:slot.optional(),repeat:z.boolean().optional()}).strict()).optional(),
  enrollmentEvents:z.array(z.object({day:date,name:line,tag:z.string().max(16).optional(),sub:subject,kind:z.enum(['new','add','drop','exit','review']),
   studentKey:ident.optional(),firstOn:date.optional()}).strict()).optional()
 }).strict()
}).strict();
function validatedArchiveData(data:Book){
 const ids=new Map(data.db.map(r=>[r.id,r]));
 const camps=new Map((data.camps||[]).map(c=>[c.id,c]));
 const removed=new Set(data.removedSubjects||[]);
 const archiveGroups=new Map<number,Booking[]>();
 const validSub=(sub:number)=>!!data.settings[sub];
 if(data.originals?.some(x=>!data.settings[x.sub])||data.pastCourses?.some(x=>!data.settings[x.sub])||data.roomPlans?.some(x=>!data.settings[x.sub])||ids.size!==data.db.length||camps.size!==(data.camps||[]).length||
  removed.size!==(data.removedSubjects||[]).length||[...removed].some(s=>!validSub(s))||!activeMask(data)||
  data.settings.some(s=>s.close<=s.open)||
  (data.camps||[]).some(c=>!validSub(c.sub)||removed.has(c.sub))||
  (data.closures||[]).some(c=>c.sub!==undefined&&!validSub(c.sub))||
  (data.enrollmentEvents||[]).some(e=>!validSub(e.sub))||
  (data.lessonUpdates||[]).some(e=>!validSub(e.sub))||
  data.db.some(r=>!validSub(r.sub)||removed.has(r.sub)||at(r,r.start)<0||(!r.camp&&r.duration>720)||
   !!r.camp&&(!camps.has(r.camp.key)||camps.get(r.camp.key)!.sub!==r.sub||!camps.get(r.camp.key)!.slots[r.camp.slot])))reject(422,'백업 파일의 수업이나 과목 연결을 확인해 주세요.');
 for(const k of data.bookings){
  const target=ids.get(k.id);
  if(!target||target.sub!==k.sub||target.name!==k.name||!['x','o'].includes(target.marks[k.from]))
   reject(422,'백업 파일의 보강 연결이 맞지 않아요. 복원하지 않았어요.');
  const group=archiveGroups.get(k.id)||[];
  group.push(k);archiveGroups.set(k.id,group)
 }
 for(const r of data.db)verifySessions(r,archiveGroups.get(r.id)||[])
 return data
}
// The bootstrap flag belongs only to a brand-new deployment. Never infer it from an empty roster.
function initializeCourses(book:Book,inputs:z.infer<typeof startCourse>[],from:string){
 const normalize=(s:string)=>s.normalize('NFKC').trim().replace(/\s+/g,' ');
 const key=(s:string)=>s.replace(/\s/g,'').toLowerCase();
 const used=new Set(['전체','전체과목','영어랩실']);
 const plans:ClassroomPlan[]=[];
 book.settings=inputs.map((input,sub)=>{
  const name=normalize(input.name);
  if(!/^[가-힣A-Za-z0-9][가-힣A-Za-z0-9 ·+()._/-]{0,19}$/.test(name)||used.has(key(name)))
   reject(422,'과목 이름을 확인하세요. 중복되거나 예약된 이름은 사용할 수 없어요.');
  used.add(key(name));
  const names=input.rooms.map(normalize);
  if(names.some(n=>!n||n.length>30||/[<>\u0000-\u001f]/.test(n))||new Set(names.map(key)).size!==names.length)
   reject(422,name+'의 교실 이름을 확인하세요. 같은 과목에 같은 이름의 교실을 두 번 쓸 수 없어요.');
  const columns=names.map((name,i)=>({name,key:uuid(),limit:0,tone:i%8}));
  plans.push({sub,from,once:false,draft:false,version:uuid(),moves:[],days:Array.from({length:7},(_,w)=>({w,rooms:columns.map(c=>({...c})),seats:[]}))});
  return {name,limit:0,duration:input.minutes,open:780,close:1140}
 });
 book.roomPlans=classroomHistory.parse(plans);
 delete book.needsSetup
}
function checkFeatures(data:Book){
 if(data.features?.video===false&&data.db.some(r=>r.alerts?.some(a=>a.kind==='video')||Object.keys(r.videoMarks||{}).length))
  reject(409,'개별 일정 기록이 연결돼 있어요. 개별 일정을 켜 두세요.');
 if(data.features?.camp===false&&(data.camps?.length||data.db.some(r=>r.camp)))
  reject(409,'특강 기록이 연결돼 있어요. 특강 시간표를 켜 두세요.')
}
function freshArchiveTarget(school:School,data:Book){
 // Even a school emptied by ordinary deletion does not become a fresh target.
 return !data.db.length&&!data.bookings.length&&!data.camps?.length&&
  !data.lessonUpdates?.length&&!data.enrollmentEvents?.length&&!data.closures?.length&&
  !data.pastCourses?.length&&!data.originals?.length&&!data.roomPlans?.length&&!data.holidayOpenDays?.length&&!data.removedSubjects?.length&&(data.needsSetup?data.settings.length===0:eq(data.settings,empty().settings))
}
function verifiedArchive(label:string,book:Book){
 if(book.needsSetup)reject(409,'먼저 학원 설정을 끝내 주세요.');
 const payload={format:'onda-classroom-1',created:Date.now(),label,data:trimBook(book,retentionStart())};
 const checked=backupSchema.safeParse(payload);
 if(!checked.success)reject(422,'복원 가능한 백업 형식을 확인하지 못했어요. 원본 기록은 그대로예요.');
 validatedArchiveData(checked.data.data);
 return payload
}
async function automaticArchive(db:D1Database,school:string){
 const h=await db.prepare('SELECT * FROM schools WHERE id=? AND active=1').bind(school).first<School>();
 const snapshot=h&&await loadParts(db,h);
 if(!h||!snapshot)conflict();
 return verifiedArchive(h.label,snapshot.data)
}
export function dailyDrive(db:D1Database,secret:string){
 return driveTick(db,secret,school=>automaticArchive(db,school))
}
async function archiveAction(db:D1Database,p:Person,body:Record<string,unknown>){
 if(!owns(p)||body.stamp!==p.stamp)deny();
 const header=await db.prepare("SELECT * FROM schools WHERE id=? AND active=1").bind(p.school).first<School>();
 if(!header)deny();
 const snapshot=await loadParts(db,header,undefined,p);
 if(!snapshot)conflict();
 if(body.action==='backup')return reply(verifiedArchive(header.label,snapshot.data));
 if(header.rev!==body.rev||!freshArchiveTarget(header,snapshot.data)||await db.prepare('SELECT school FROM onda_book_written WHERE school=?').bind(p.school).first())reject(409,'등록·수정 이력이 없는 새 빈 출석부에서만 복원할 수 있어요.');
 if(await db.prepare("SELECT id FROM members WHERE school=? AND role='teacher' LIMIT 1").bind(p.school).first())reject(409,'선생님을 등록하기 전의 새 출석부에서만 복원할 수 있어요.');
 const parsed=backupSchema.safeParse(body.archive);
 if(!parsed.success)reject(422,'독립판에서 저장한 백업 파일인지 확인해 주세요.');
 if(await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='parent_calendar_shares'").bind().first()&&await db.prepare("SELECT id FROM parent_calendar_shares WHERE school=? LIMIT 1").bind(p.school).first())reject(409,'학부모 공유 기록이 있는 출석부에는 복원할 수 없어요.');
 const data=validatedArchiveData(parsed.data.data);
 checkFeatures(data);
 const cutoff=retentionStart();
 trimBook(data,cutoff);
 validatedArchiveData(data);
 if(body.confirm!==true)return reply({label:parsed.data.label,created:parsed.data.created,rows:data.db.length,rev:header.rev});
 const saved=await persist(db,header,snapshot,data,{actor:p,now:Date.now(),cutoff});
 if(!saved)conflict();
 return reply({ok:true,rows:data.db.length})
}
async function recoverOwner(db:D1Database,body:Record<string,unknown>){
 const key=String(body.recovery||'').replace(/[-\s]/g,'').toUpperCase();
 if(!/^[0-9A-F]{40}$/.test(key)||typeof body.password!=='string'||Array.from(body.password.normalize('NFC').trim()).length<6||body.password.length>128)reject(422,'복구 코드와 새 비밀번호를 확인해 주세요.');
 const time=Date.now();
 const attempt=await db.prepare('UPDATE onda_install SET tries=CASE WHEN until_ms<=? THEN 1 ELSE tries+1 END,until_ms=CASE WHEN until_ms<=? THEN ? ELSE until_ms END WHERE until_ms<=? OR tries<8').bind(time,time,time+900000,time).run();
 if(!attempt.meta.changes)reject(429,'15분 뒤에 다시 시도해 주세요.');
 const owner=await db.prepare("SELECT o.owner,l.handle FROM onda_install o JOIN logins l ON l.member=o.owner JOIN members m ON m.id=o.owner WHERE o.recovery=? AND m.role='director'").bind(await digest(key)).first<{owner:string;handle:string}>();
 if(!owner)reject(403,'설치할 때 보관한 원장님 복구 코드를 확인해 주세요.');
 const result=await db.batch([
  db.prepare('UPDATE logins SET digest=?,attempts=0,attempt_until=0 WHERE member=?').bind(await passwordHash(body.password),owner.owner),
  db.prepare('DELETE FROM sessions WHERE member=?').bind(owner.owner),
  db.prepare('UPDATE members SET stamp=? WHERE id=?').bind(uuid(),owner.owner),
  db.prepare('UPDATE onda_install SET tries=0,until_ms=0 WHERE owner=?').bind(owner.owner)
 ]);
 if(!result[0].meta.changes)deny();
 return reply({code:owner.handle.split('/')[0],login:owner.handle.split('/')[1]})
}

export async function handleBook(req:Request,db:D1Database|undefined,holidayServiceKey?:string,driveSecret='',webCards=false){
 try{
 if(!db)return reply({error:'저장소 연결을 확인해 주세요.'},503);
 if(req.method!=='POST'||req.headers.get('x-rollbook')!=='1'||!req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('sec-fetch-site')==='cross-site')deny();
 const archive=req.headers.get('x-onda-restore')==='1';
 const maxBytes=archive?12_000_000:4_000_000;
 if(Number(req.headers.get('content-length'))>maxBytes)reject(413,'한 번에 처리할 수 있는 크기를 넘었어요.');
 const text=await req.text();
 if(text.length>maxBytes)invalid();
 const body=JSON.parse(text) as Record<string,unknown>;
 if(archive&&body.action!=='restore')invalid();
 if(body.action==='recoverOwner')return await recoverOwner(db,body);
 const token=await digest((req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1)||'');
 if(body.action==='logout'){
  await db.prepare('DELETE FROM sessions WHERE digest=?').bind(token).run();
  const r=reply({ok:true});r.headers.set('Set-Cookie',cookieName+'=; Max-Age=0; Path=/; Secure; HttpOnly; SameSite=Strict');return r
 }
 if(body.action==='login'){
  if(typeof body.password!=='string'||!body.password||(body.code!==undefined&&typeof body.code!=='string')||typeof body.login!=='string')deny();
  // Each installation owns exactly one school. Derive the prefix here, even on a new device.
  // Legacy clients may still send a code. Never use it to select another school.
  const requestedCode=body.code===undefined?null:String(body.code).trim().toUpperCase();
  const login=String(body.login).normalize('NFC').trim().toLowerCase();
  if(!/^[가-힣a-z0-9_-]{3,24}$/.test(login))return reply({error:'아이디와 비밀번호를 확인해 주세요.'},401);
  const found=await db.prepare("SELECT l.member,l.digest,l.handle FROM logins l JOIN members m ON m.id=l.member JOIN schools s ON s.id=m.school WHERE s.active=1 AND (SELECT count(*) FROM schools)=1 AND l.handle=upper(s.id)||'/'||? AND (? IS NULL OR upper(s.id)=?)").bind(login,requestedCode,requestedCode).first<{member:string;digest:string;handle:string}>();
  if(found){
   const now=Date.now();
   const attempt=await db.prepare('UPDATE logins SET attempts=CASE WHEN attempt_until<=? THEN 1 ELSE attempts+1 END,attempt_until=CASE WHEN attempt_until<=? THEN ? ELSE attempt_until END WHERE member=? AND (attempt_until<=? OR attempts<8)').bind(now,now,now+900000,found.member,now).run();
   if(!attempt.meta.changes)return reply({error:'로그인 시도가 많아요. 잠시 후 다시 시도해 주세요.'},429);
  }
  if(!found||!await matches(found.handle,String(body.password),found.digest))return reply({error:'아이디와 비밀번호를 확인해 주세요.'},401);
  return enter(db,found.member,body.keep===true,found.digest)
 }
 const p=await db.prepare("SELECT m.*,l.handle FROM sessions x JOIN members m ON x.member=m.id JOIN schools s ON s.id=m.school LEFT JOIN logins l ON l.member=m.id WHERE x.digest=? AND x.expires>? AND s.active=1").bind(token,Date.now()).first<Person&{handle:string}>();
 if(!p)return reply({error:'로그인이 필요해요.'},401);
 if(body.action==='schoolLink'){
  if(!webCards||body.stamp!==p.stamp)deny();
  const info=await db.prepare("SELECT s.label,COALESCE(t.tag,'') AS tag,c.school IS NOT NULL AS ready FROM schools s LEFT JOIN school_link_tag t ON t.school=s.id LEFT JOIN school_link_card c ON c.school=s.id AND c.label=s.label AND c.version=? WHERE s.id=? AND s.active=1").bind(cardVersion,p.school).first();
  if(!info)deny();
  return reply(info)
 }
 if(body.action==='renameSchool'){
  if(!owns(p)||body.stamp!==p.stamp)deny();
  if(text.length>182000||typeof body.label!=='string'||typeof body.previous!=='string')invalid();
  const label=body.label.normalize('NFC').trim().replace(/ +/g,' ');
  if(!label||label.length>40||/[<>\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(label)||!/[\p{L}\p{N}]/u.test(label))
   reject(422,'학원 이름은 한글, 영문 또는 숫자를 포함해 40자 이내로 입력해 주세요.');
  if(body.previous===label)reject(422,'현재 학원 이름과 같아요.');
  if(webCards&&(!validCard(body.jpeg)||typeof body.tag!=='string'))reject(422,'새 공유 그림을 만들지 못했어요. 다시 시도해 주세요.');
  const tag=webCards?uuid().replaceAll('-','').slice(0,16):'';
  // Compare the old name and revision inside the transaction. The ID, book,
  // attendance revision, logins and backup keys never change on a rename.
  const tagGuard=webCards?" AND COALESCE((SELECT tag FROM school_link_tag WHERE school=schools.id),'')=?":"";
  const update=db.prepare("UPDATE schools SET label=? WHERE id=? AND active=1 AND label=? AND EXISTS(SELECT 1 FROM members WHERE id=? AND school=schools.id AND role='director' AND stamp=?)"+tagGuard)
   .bind(label,p.school,body.previous,p.id,p.stamp,...(webCards?[body.tag as string]:[]));
  // The single-school SQLite adapter runs every statement in this batch
  // synchronously. changes() propagates a failed comparison to both upserts.
  const ops=[update];
  if(webCards){
   ops.push(db.prepare('INSERT INTO school_link_card(school,label,version,jpeg) SELECT ?,?,?,? WHERE changes()=1 ON CONFLICT(school) DO UPDATE SET label=excluded.label,version=excluded.version,jpeg=excluded.jpeg')
    .bind(p.school,label,cardVersion,body.jpeg as string));
   ops.push(db.prepare('INSERT INTO school_link_tag(school,tag) SELECT ?,? WHERE changes()=1 ON CONFLICT(school) DO UPDATE SET tag=excluded.tag').bind(p.school,tag))
  }
  const changed=await db.batch(ops);
  if(!changed[0].meta.changes)reject(409,'다른 기기에서 이름이 바뀌었어요. 새 이름을 확인한 뒤 다시 시도해 주세요.');
  return reply({label,tag,ready:webCards})
 }
 if(body.action==='saveSchoolCard'){
  if(!owns(p)||body.stamp!==p.stamp)deny();
  if(text.length>181000||typeof body.label!=='string'||!validCard(body.jpeg))invalid();
  if(!webCards)deny();
  // A first-login image prepared before a rename must not replace a new card.
  const saved=await db.prepare("INSERT INTO school_link_card(school,label,version,jpeg) SELECT s.id,s.label,?,? FROM schools s JOIN members m ON m.school=s.id WHERE s.id=? AND s.label=? AND s.active=1 AND m.id=? AND m.stamp=? AND m.role='director' ON CONFLICT(school) DO UPDATE SET label=excluded.label,version=excluded.version,jpeg=excluded.jpeg WHERE school_link_card.label<>excluded.label OR school_link_card.version<excluded.version")
   .bind(cardVersion,body.jpeg as string,p.school,body.label,p.id,p.stamp).run();
  if(!saved.meta.changes){
   const current=await db.prepare('SELECT label FROM schools WHERE id=? AND active=1').bind(p.school).first<{label:string}>();
   if(current?.label!==body.label)reject(409,'학원 이름이 바뀌었어요. 새로고침해 주세요.')
  }
  return reply({ready:true})
 }
 if(typeof body.action==='string'&&body.action.startsWith('drive')){
  if(!owns(p)||body.stamp!==p.stamp)deny();
  if(!driveSecret||text.length>10000)invalid();
  if(await db.prepare("SELECT id FROM schools WHERE id=? AND json_extract(book,'$.needsSetup')=1").bind(p.school).first())
   reject(409,'먼저 학원 설정을 끝내 주세요.');
  try{
   const info=await driveRequest(db,p.school,driveSecret,token+p.stamp,new URL(req.url).origin,body,()=>automaticArchive(db,p.school));
   return reply(info)
  }catch(e){
   return reply({error:e instanceof DriveFailure?e.message:'구글 연결을 완료하지 못했어요. 연결 설정을 확인해 주세요.'},422)
  }
 }
 if(['messageCount','messageList','messageSend','messageConfirm'].includes(String(body.action))){
  const status=await db.prepare("SELECT json_extract(book,'$.features.mail') AS enabled,json_extract(book,'$.needsSetup') AS pending FROM schools WHERE id=?").bind(p.school).first<{enabled:number|null;pending:number|null}>();
  if(!status||status.enabled===0||status.pending)reject(409,'학원 관리에서 선생님 메시지를 먼저 켜세요.');
  return reply(await messageRequest(db,p,body,reject))
 }
 if(body.action==='reviewList'||body.action==='reviewSave'){
  return reply(await reviewRequest(db,p,body,kstDay(),retentionStart(),async rev=>{
   const head=await db.prepare('SELECT id,rev,book,retained_from,packed_bytes,last_edit FROM schools WHERE id=? AND rev=? AND active=1').bind(p.school,rev).first<School>();
   if(!head)return;
   const snap=await loadParts(db,head,undefined,p);
   if(!snap)return;
   const book=snap.data;
   if(holidayServiceKey?.trim()&&kstDay()>='2027-01-01')cachedDays.set(book.settings,await cachedHolidayDays(db));
   return {book,actor:scopePerson(p,book)}
  },{isClosed,at,sameLearner},reject))
 }
 if(body.action==='backup'||body.action==='restore')return await archiveAction(db,p,body);
 if(body.action==='parentShareIssue'||body.action==='parentShareList'||body.action==='parentShareRevoke'){
  if(body.stamp!==p.stamp||!owns(p))deny();
  if(body.action==='parentShareList'&&body.check!==true)return reply({links:await listParentShares(db,p.school)});
  if(body.action==='parentShareRevoke'){
   await revokeParentShare(db,p.school,ident.parse(body.id));return reply({ok:true})
  }
  const checking=body.action==='parentShareList',from=retentionStart();
  const issued=checking?await inspectParentShares(db,p.school):[];
  if(checking&&!issued.length)return reply({links:[]});
  const book=await fullBook(db,p.school,p);
  if(!book)conflict();
  const owner=scopePerson(p,book);
  const holidaysByYear=new Map<number,ReturnType<typeof shareHolidays>>();
  const pauses=book.db.filter(x=>x.camp?.mode==='skip');
  const buildCalendar=async(year:number,roster:Row[])=>{
   if(!holidaysByYear.has(year))holidaysByYear.set(year,shareHolidays(db!,year,holidayServiceKey));
   const {holidays,pending}=await holidaysByYear.get(year)!;
   const schedule=roster.map(r=>({...r,skipped:r.once?undefined:new Set(pauses
    .filter(x=>x.sub===r.sub&&sameLearner(x,r)).flatMap(x=>x.camp!.dates))}));
   const snapshot=annualSnapshot(year,schedule,book.bookings,book.closures||[],holidays,book.holidayOpenDays||[],pending);
   return trimCalendar(snapshot,from)
  }
  if(checking){
   // Only compare visible dates and flags. Never return the stored snapshot,
   // a student key or a token, and never replace an issued link here.
   const links=[];
   for(const share of issued){
    const {id:linkId,year,label,expires,subject_key:key}=share;
    const legacy=key.startsWith('legacy:');
    const target=book.db.find(r=>!r.camp&&!r.withdrawn&&allowed(owner,r.sub)&&
     (legacy?!r.studentKey&&'legacy:'+r.id===key:r.studentKey===key));
    let status='missing';
    if(target){
     const roster=related(book,target).filter(x=>!x.withdrawn&&allowed(owner,x.sub));
     if(!legacy||!ambiguous(roster)){
      try{
       const latest=await buildCalendar(year,roster);
       const sent=trimCalendar(JSON.parse(share.snapshot),from);
       status=latest.holidayPending&&!sent.holidayPending?'unavailable':
        JSON.stringify(latest.days)===JSON.stringify(sent.days)&&latest.holidayPending===!!sent.holidayPending?'same':'changed'
      }catch{status='unavailable'}
     }
    }
    links.push({id:linkId,year,label,expires,status,rowId:target?.id})
   }
   return reply({links})
  }
  const rowId=id.parse(body.id),year=integer(1900,2200).parse(body.year);
  if(year<+from.slice(0,4))reject(422,'출석부 보관 기간이 지난 연도예요.');
  const target=book.db.find(x=>x.id===rowId&&!x.camp&&!x.withdrawn&&allowed(owner,x.sub));
  if(!target)conflict();
  const roster=related(book,target).filter(x=>!x.withdrawn&&allowed(owner,x.sub));
  if(!target.studentKey&&ambiguous(roster))reject(422,'같은 이름의 등록을 먼저 확인해 주세요.');
  const snapshot=await buildCalendar(year,roster);
  const key=target.studentKey||('legacy:'+roster.reduce((min,x)=>Math.min(min,x.id),rowId));
  return reply(await issueParentShare(db,p.school,key,target.name+(target.tag?' · '+target.tag:''),snapshot))
 }
 if(body.action==='officialHolidays'){
  if(body.stamp!==p.stamp)deny();
  return reply(await officialHolidayYear(db,integer(2028,2200).parse(body.year),holidayServiceKey))
 }
 if(['issue','reset','self'].includes(String(body.action))){
  if(body.stamp!==p.stamp||(body.action!=='self'&&!owns(p))||(body.action==='self'&&!owns(p)&&!p.handle))deny();
  let member=p.id,school=p.school,login='',existing=false;
  const ops:D1PreparedStatement[]=[];
  if(body.action==='issue'){
   if(body.director)deny();
   const label=line.parse(body.label);
   login=loginName.parse(body.login);
   member=uuid();
   ops.push(db.prepare(addMember).bind(member,'local:'+member,'local:'+member,school,'teacher',await requireActiveMask(db,school,subjectMask.parse(body.mask)),label,uuid(),Date.now()))
  }else if(body.action==='reset'){
   const target=await db.prepare("SELECT m.*,l.handle FROM members m JOIN logins l ON l.member=m.id WHERE m.id=?").bind(ident.parse(body.target)).first<Person&{handle:string}>();
   if(!target||target.role!=='teacher'||target.school!==p.school)deny();
   member=target.id;school=target.school;login=target.handle.split('/')[1];existing=true
  }else{
   login=p.handle?p.handle.split('/')[1]:loginName.parse(body.login);existing=!!p.handle
  }
  const handle=schoolCode(school)+'/'+login;
  if(!existing&&await db.prepare("SELECT member FROM logins WHERE handle=?").bind(handle).first())reject(409,'이미 사용 중인 아이디예요.');
  if(typeof body.password!=='string'||Array.from(body.password.normalize('NFC').trim()).length<6||body.password.length>128)reject(422,'비밀번호를 6~128자로 입력해 주세요.');
  if(body.action==='self'&&existing){
   const prior=await db.prepare('SELECT digest FROM logins WHERE member=?').bind(member).first<{digest:string}>();
   if(!prior||!await matches(handle,String(body.current||''),prior.digest))reject(422,'현재 비밀번호를 확인해 주세요.')
  }
  const hash=await passwordHash(body.password)
  if(existing){
   ops.push(db.prepare('UPDATE logins SET digest=?,seen=0,attempts=0,attempt_until=0 WHERE member=?').bind(hash,member));
   ops.push(db.prepare('DELETE FROM sessions WHERE member=? AND digest<>?').bind(member,token))
  }else ops.push(db.prepare('INSERT INTO logins(member,handle,digest) VALUES(?,?,?)').bind(member,handle,hash));
  await db.batch(ops);
  return reply({code:schoolCode(school),login})
 }
 if(body.action==='teacher'||body.action==='school')deny();
 const result=await run(db,p,body,!!holidayServiceKey?.trim());
 return reply({...result,code:schoolCode(p.school),login:p.handle?.split('/')[1]||''})
 }catch(e){
 if(e instanceof SectionTooLarge)return reply({error:'저장 단위가 너무 커서 이번 변경을 반영할 수 없어요. 기록을 백업하고 관리자에게 문의하세요.'},413);
 if(e instanceof Notice)return reply({error:e.message},e.status);
 if(e instanceof z.ZodError||e instanceof SyntaxError)return reply({error:'이름과 아이디를 확인해 주세요.'},422);
 return reply({error:'저장소 연결을 확인해 주세요.'},503)
 }
}
