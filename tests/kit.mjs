import worker from '../dist/worker.mjs';
import {setup} from '../tools/owner.mjs';
import {database} from '../tools/sqlite.mjs';
import {persist,loadParts,split,join,bytes} from '../lib/parts.ts';
import {retentionStart} from '../lib/retention.ts';
import assert from 'node:assert/strict';
import {today} from '../tools/sample.mjs';
export {generate,today,cut,shift,newRow} from '../tools/sample.mjs';
export const kst=d=>Date.parse(d+'T13:30:00+09:00');
export function apiKit({fresh=false}={}){
 Date.now=()=>kst(today);
 const ctx=database();ctx.init();
 const {sql,db}=ctx,env={DB:db};
 const owner=setup('연습학원','MOCK','director',!fresh);sql.exec(owner.sql);
 const head=()=>sql.prepare("SELECT * FROM schools WHERE id='mock'").get();
 const fetchBook=async()=> (await loadParts(db,head())).data;
 const mutate=async fn=>{
  const h=head(),snap=await loadParts(db,h);
  await fn(snap.data);
  return await persist(db,h,snap,snap.data,{now:Date.now()})
 };
 const client=(session='')=>{
  let cookie=session,stamp;
  const api=async (action,extra={},status=200)=>{
   const headers={'content-type':'application/json','x-rollbook':'1',cookie};
   const r=await worker.fetch(new Request('https://test.invalid/api/book',{method:'POST',body:JSON.stringify({action,...(stamp?{stamp}:{}),...extra}),headers}),env);
   if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];
   const b=await r.json();
   assert.equal(r.status,status,action+' '+r.status+' '+(b.error||''));
   if(b.stamp)stamp=b.stamp;
   return b
  };
  return api
 };
 const login=async (person=owner)=>{const call=client();await call('login',{code:'MOCK',login:person.login,password:person.pass});return call};
 const director=async()=>{const user=await login();await user('read');return user};
 return {...ctx,env,head,fetchBook,mutate,client,login,director,owner}
}
export function patch(before,after,rev){
 const form=r=>r&&({row:r,bookings:[]});
 return {clientRev:rev,delta:{rooms:[],rows:[{id:(after||before).id,before:form(before),after:form(after)}]}}
}
