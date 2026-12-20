import {boundary,pack,unpack,maxPage} from './history.ts';
import type { Book } from './register.ts';
type Row=Book['db'][number];
type Booking=Book['bookings'][number];
type Access={uid:string;stamp:string};
export type Head={id:string;rev:number;book:string;retained_from:string;packed_bytes:number;last_edit:string|null};
export type Edit={id:number;lane:number;sub:number};
export type Snapshot={ data:Book; raw:Map<string,string>; stored:Map<string,string>; lane?:number; size?:number };
export class SectionTooLarge extends Error {}
const encoder=new TextEncoder();
export const bytes=(v:string)=>encoder.encode(v).length;
const fields=['marks','videoMarks','special','notes','memoLog','handled'] as const;
type Dated=Partial<Pick<Row,(typeof fields)[number]>>;

// One stable key per student, irrespective of the number of lessons. A compact
// page holds a few students in one month to reduce D1 reads. The roster (period
// '') holds schedules, never the historical marks. Split lanes stay independent.
const student=(r:Row)=>r.studentKey||'row-'+r.id;
export function laneFor(r:Row){
 let v=2166136261;
 for(const ch of student(r))v=Math.imul(v^ch.charCodeAt(0),16777619);
 return v&31
}
type Slice={rows:Record<number,Dated>,bookings?:Booking[]};
type Page=Record<string,Slice>;
const partKey=(lane:number,period:string)=>lane+'/'+period;
export function split(b:Book,cut=''){
 // Keep the recent part of the boundary month separate. Only this one
 // month may have a second page per lane. No schema migration is needed.
 const periodFor=(date:string)=>{
  const month=date.slice(0,7);
  return cut&&month===cut.slice(0,7)&&date.slice(0,10)>=cut?month+'~':month
 };
 const {db,bookings,...other}=b;
 const header=JSON.stringify({...other,db:[],bookings:[]});
 const pages=new Map<string,Page>();
 const ids=new Map<number,Row>();
 const get=(id:string,lane:number,period:string)=>{
  const k=partKey(lane,period);
  let page=pages.get(k);
  if(!page){page=Object.create(null) as Page;pages.set(k,page)}
  return page[id]??={rows:{}}
 };
 for(const r of db){
  if(ids.has(r.id))throw Error('duplicate class');
  ids.set(r.id,r);
  const lane=laneFor(r),sid=student(r),staticRow={...r};
  for(const field of fields){
   const dates=r[field];if(!dates)continue;
   staticRow[field]={};
   for(const date of Object.keys(dates)){
    const section=get(sid,lane,periodFor(date));
    const values=section.rows[r.id]??={};
    const dict=(values[field]??={}) as Record<string,unknown>;
    dict[date]=dates[date]
   }
  }
  get(sid,lane,'').rows[r.id]=staticRow
 }
 for(const booking of bookings){
  const r=ids.get(booking.id);if(!r)throw Error('missing absence');
  (get(student(r),laneFor(r),periodFor(booking.date)).bookings??=[]).push(booking)
 }
 const raw=new Map<string,string>();
 for(const [key,page] of pages)raw.set(key,JSON.stringify(page));
 return {header,raw}
}
export function join(header:string,raw:Map<string,string>){
 const data=JSON.parse(header) as Book;
 if(data.db.length||data.bookings.length)throw Error('expected a new database');
 const rows=new Map<number,Row>();
 for(const key of [...raw.keys()].sort()){
  const page=JSON.parse(raw.get(key)!) as Page;
  for(const [sid,slice] of Object.entries(page)){
   if(key.endsWith('/')){
    for(const x of Object.values(slice.rows)){
     const r=x as Row;
     if(student(r)!==sid||rows.has(r.id)||key!==partKey(laneFor(r),''))throw Error('invalid roster');
     rows.set(r.id,r)
    }
    continue
   }
   for(const [id,values] of Object.entries(slice.rows)){
    const r=rows.get(+id);
    if(!r||student(r)!==sid)throw Error('unmatched monthly history');
    for(const f of fields)if(values[f])Object.assign(r[f]??={},values[f])
   }
   for(const k of slice.bookings||[]){
    const r=rows.get(k.id);if(!r||student(r)!==sid)throw Error('unmatched booking');
    data.bookings.push(k)
   }
  }
 }
 data.db=[...rows.values()].sort((a,b)=>a.id-b.id);
 data.bookings.sort((a,b)=>a.id-b.id||a.date.localeCompare(b.date)||a.from.localeCompare(b.from));
 return data
}
// A header and its pages must be from the same revision, including empty books.
export async function loadParts(db:D1Database,head:Head,lane?:number,actor?:Access):Promise<Snapshot|null>{
 const scoped=lane!==undefined;
 const query='SELECT p.lane,p.period,p.body FROM schools s LEFT JOIN roll_parts p ON s.id=p.school'+(scoped?' AND p.lane=?':'')+
  ' WHERE s.id=? AND s.rev=?'+(actor?' AND s.active=1 AND EXISTS(SELECT 1 FROM members WHERE school=s.id AND uid=? AND stamp=?)':'');
 const values=[...(scoped?[lane]:[]),head.id,head.rev,...(actor?[actor.uid,actor.stamp]:[])];
 const {results,meta}=await db.prepare(query).bind(...values).all<{lane:number;period:string;body:string|null}>();
 if(!results.length)return null;
 const raw=new Map<string,string>(),stored=new Map<string,string>();
 for(const v of results)if(v.body!==null){
  const key=partKey(v.lane,v.period);
  stored.set(key,v.body);
  raw.set(key,await unpack(key,v.body))
 }
 return {raw,stored,lane,size:meta?.size_after,data:join(head.book,raw)}
}
export async function fullBook(db:D1Database,id:string,actor:Access){
 const head=await db.prepare('SELECT id,rev,book,retained_from,packed_bytes,last_edit FROM schools WHERE id=? AND active=1').bind(id).first<Head>();
 return head?(await loadParts(db,head,undefined,actor))?.data:undefined
}
export type SaveOptions={actor?:Access;now:number;cutoff?:string;edit?:Edit};
const MAX_SECTION=maxPage;
export function usage(size:number){
 return Math.min(100,Math.round(size*1000/1_000_000_000)/10)
}
// CAS on the school revision is always the first statement. Later statements are
// additionally guarded by a fresh, server-only nonce. A stale writer changes
// zero rows. Any SQL error rolls back the complete D1 batch including the header.
export async function persist(db:D1Database,head:Head,old:Snapshot,data:Book,options:SaveOptions){
 const {actor,edit,now,cutoff}=options;
 if(old.lane!==undefined&&old.lane!==edit?.lane)throw Error('wrong scope');
 const cut=boundary(now);
 const {header,raw}=split(data,cut);
 const token=crypto.randomUUID();
 const headersize=bytes(header);
 if(headersize>MAX_SECTION)throw new SectionTooLarge();
 const tasks:D1PreparedStatement[]=[];
 let weight=old.lane===undefined?headersize:head.packed_bytes+headersize-bytes(head.book);
 for(const [k,plain] of raw){
  const [index,period]=k.split('/');
  if(old.lane!==undefined&&+index!==old.lane)throw Error('lane changed');
  const previous=old.stored.get(k);
  const cold=!!period&&period<=cut.slice(0,7);
  if(bytes(plain)>MAX_SECTION)throw new SectionTooLarge();
  const same=previous!==undefined&&old.raw.get(k)===plain;
  const v=cold?(same&&previous.startsWith('[')?previous:await pack(k,plain)):plain;
  if(previous===v){if(old.lane===undefined)weight+=bytes(v);continue}
  const count=bytes(v);
  if(count>MAX_SECTION)throw new SectionTooLarge();
  weight+=count-(old.lane===undefined?0:bytes(previous||''));
  tasks.push(db.prepare('INSERT INTO roll_parts(school,lane,period,body) SELECT id,?,?,? FROM schools WHERE id=? AND change_token=? ON CONFLICT(school,lane,period) DO UPDATE SET body=excluded.body')
   .bind(+index,period,v,head.id,token));
 }
 for(const [k,v] of old.stored)if(!raw.has(k)){
  if(old.lane!==undefined)weight-=bytes(v);
  const [index,period]=k.split('/');
  tasks.push(db.prepare('DELETE FROM roll_parts WHERE school=? AND lane=? AND period=? AND EXISTS(SELECT 1 FROM schools WHERE id=? AND change_token=?)').bind(head.id,+index,period,head.id,token))
 }
 const update=db.prepare('UPDATE schools SET book=?,rev=rev+1,updated=?,retained_from=?,change_token=?,last_edit=?,packed_bytes=? WHERE id=? AND rev=? AND retained_from=?'+
  (actor?' AND active=1 AND EXISTS(SELECT 1 FROM members WHERE school=? AND uid=? AND stamp=?)':''))
  .bind(header,now,cutoff||head.retained_from,token,edit?JSON.stringify(edit):null,weight,head.id,head.rev,head.retained_from,...(actor?[head.id,actor.uid,actor.stamp]:[]));
 if(actor)tasks.push(db.prepare('INSERT OR IGNORE INTO onda_book_written(school) SELECT id FROM schools WHERE id=? AND change_token=?').bind(head.id,token));
 const result=await db.batch([update,...tasks]);
 if(result[0]?.meta?.changes!==1)return null;
 return {weight,size:result.at(-1)?.meta?.size_after,sections:tasks.length}
}
