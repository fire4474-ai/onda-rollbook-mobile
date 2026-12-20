import {z} from "zod";

type Actor={id:string;role:string;school:string;stamp:string};
const id=z.string().uuid();
const before=z.object({sent:z.number().int().nonnegative(),id}).strict();
const actions=z.discriminatedUnion("action",[
 z.object({action:z.literal("messageCount"),stamp:id}).strict(),
 z.object({action:z.literal("messageList"),stamp:id,pending:z.boolean().optional(),before:before.optional()}).strict(),
 z.object({action:z.literal("messageSend"),stamp:id,id,target:id,text:z.string().trim().min(1).max(500).refine(t=>!t.includes(String.fromCharCode(0)))}).strict(),
 z.object({action:z.literal("messageConfirm"),stamp:id,id}).strict()
]);

// A message belongs to two specific accounts, never to a class, name or reusable login.
export async function messageRequest(db:D1Database,p:Actor,raw:Record<string,unknown>,reject:(code:number,reason:string)=>never){
 const director=p.role==='director';
 if((!director&&p.role!=='teacher')||raw.stamp!==p.stamp)reject(403,'로그인 정보를 확인해 주세요.');
 const parsed=actions.safeParse(raw);
 if(!parsed.success)return reject(422,'받는 선생님과 메시지 내용(1~500자)을 확인해 주세요.');
 const q=parsed.data;
 const me="EXISTS (SELECT 1 FROM members m JOIN schools s ON s.id=m.school WHERE m.id=? AND m.school=? AND m.stamp=? AND m.role=? AND s.active=1)";
 const auth=[p.id,p.school,p.stamp,p.role];
 if(q.action==='messageSend'){
  if(!director)reject(403,'원장님만 보낼 수 있어요.');
  // The client keeps this ID for retries if the response is lost.
  await db.prepare("INSERT INTO teacher_messages(id,school,sender,recipient,body,sent) SELECT ?,?,?,t.id,?,? FROM members t WHERE t.id=? AND t.role='teacher' AND t.school=? AND "+me+" ON CONFLICT(id) DO NOTHING")
   .bind(q.id,p.school,p.id,q.text,Date.now(),q.target,p.school,...auth).run();
  const sent=await db.prepare('SELECT sent FROM teacher_messages WHERE id=? AND school=? AND sender=? AND recipient=? AND body=? AND '+me)
   .bind(q.id,p.school,p.id,q.target,q.text,...auth).first();
  return sent||reject(409,'전송되지 않았어요. 받는 선생님을 다시 확인해 주세요.')
 }
 if(q.action==='messageConfirm'){
  if(director)reject(403,'받은 선생님만 확인할 수 있어요.');
  const condition='id=? AND school=? AND recipient=? AND '+me;
  const keys=[q.id,p.school,p.id,...auth];
  await db.prepare('UPDATE teacher_messages SET confirmed=MAX(sent,?) WHERE confirmed IS NULL AND '+condition).bind(Date.now(),...keys).run();
  const receipt=await db.prepare('SELECT confirmed FROM teacher_messages WHERE '+condition).bind(...keys).first();
  return receipt||reject(404,'받은 메시지를 찾을 수 없어요.')
 }
 const scope='a.school=? AND a.'+(director?'sender':'recipient')+'=? AND '+me;
 const args=[p.school,p.id,...auth];
 const badge=await db.prepare('SELECT COUNT(*) AS pending FROM teacher_messages a WHERE '+scope+' AND a.confirmed IS NULL').bind(...args).first();
 if(q.action==='messageCount')return badge;
 const roster=director?(await db.prepare("SELECT t.id,t.label,t.mask,COALESCE(l.handle,t.email) AS handle FROM members t LEFT JOIN logins l ON l.member=t.id WHERE t.school=? AND t.role='teacher' AND "+me+" ORDER BY t.label,t.id").bind(p.school,...auth).all()).results:[];
 const cursor=q.before;
 const rows=(await db.prepare('SELECT a.id,a.body,a.sent,a.confirmed,t.label,COALESCE(l.handle,t.email) AS handle FROM teacher_messages a JOIN members t ON t.id=a.recipient AND t.school=a.school LEFT JOIN logins l ON l.member=t.id WHERE '+scope+
  (q.pending?' AND a.confirmed IS NULL':'')+(cursor?' AND (a.sent,a.id)<(?,?)':'')+' ORDER BY a.sent DESC,a.id DESC LIMIT 21')
  .bind(...args,...(cursor?[cursor.sent,cursor.id]:[])).all()).results;
 return {...badge,roster,items:rows.slice(0,20),more:rows.length>20}
}
