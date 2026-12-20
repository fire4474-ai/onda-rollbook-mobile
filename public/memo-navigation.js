'use strict';
// This is an in-dialog navigation stack, not browser history. Keeping the
// original form preserves draft values, listeners and the exact search list.
// A successful save always rebuilds from the newly confirmed server rows.
const memoNav=(()=>{
 let flow=null;
 const identity=()=>JSON.stringify([account?.stamp,account?.mask,account?.role,demo]);
 const alive=()=>flow&&flow.owner===identity()&&modal.open;
 const context=(r,d)=>r?{id:r.id,sub:r.sub,key:r.studentKey,group:anchor(r),date:d}:null;
 function reset(){flow=null;$('#memoLeave')?.remove()}
 function start(r,d){
  if(!alive()){
   reset();flow={owner:identity(),begin:true,stack:[],person:null,query:'',when:d,hadPicker:false,drafts:new Map(),pending:null}
  }
  flow.next=context(r,d)
 }
 function who(r,d){if(alive()&&r)flow.pending=context(r,d)}
 function before(){
  if(!flow)return;
  if(flow.begin){flow.begin=false;return}
  if(!alive())return reset();
  const frame=flow.current;
  if(frame&&frame.form.isConnected){
   frame.y=modal.scrollTop;frame.listY=$('#memoPeople')?.scrollTop;
   if($('#memoSearch'))flow.query=$('#memoSearch').value;
   flow.stack.push(frame)
  }
 }
 function after(){
  if(!flow)return;
  const form=modal.querySelector('form');
  const picker=!!$('#memoSearch'),menu=!!$('#memoOther');
  if(picker){flow.hadPicker=true;flow.person=null}
  if(menu)flow.person=flow.next;
  if(!picker&&!menu&&flow.next)flow.person=flow.next;
  const frame=flow.current={form,menu,picker,person:flow.person,y:0,opener:flow.opener,children:new Map()};
  flow.opener=null;flow.next=null;
  const header=form.querySelector('.spread');
  header.classList.add('mnHead');
  header.insertAdjacentHTML('afterbegin','<button type="button" class="mnBack" id="mnBack" aria-label="이전 단계로 돌아가기">‹ 뒤로</button>');
  $('#mnBack').onclick=back;
  if(flow.stack.at(-1)?.menu&&$('#memoActions'))$('#memoActions').hidden=true;
  modal.scrollTop=0;
  if(!frame.person&&picker)flow.pending=null
 }
 function restore(frame){
  flow.current=frame;flow.person=frame.person;flow.opener=flow.next=flow.pending=null;
  modal.replaceChildren(frame.form);
  modal.scrollTop=frame.y||0;
  if($('#memoPeople'))$('#memoPeople').scrollTop=frame.listY||0;
  $('#mnBack')?.focus({preventScroll:true})
 }
 function dismissAsk(){
  if(!$('#memoLeave'))return false;
  $('#memoLeave').remove();flow.current.form.hidden=false;modal.scrollTop=flow.current.y||0;return true
 }
 function exit(){
  if(!alive())return modal.close();
  if(saving||$('#memoLeave'))return;
  if(flow.drafts.size){
   flow.current.y=modal.scrollTop;flow.current.form.hidden=true;
   modal.insertAdjacentHTML('beforeend','<section id="memoLeave"><h2>메모장을 닫을까요?</h2><p>저장하지 않은 입력 내용이 사라집니다. 이미 저장한 기록은 그대로예요.</p><div class="memoPair"><button type="button" id="mnStay" class="outline">계속 작성</button><button type="button" id="mnExit" class="danger">작성 취소 후 닫기</button></div></section>');
   $('#mnStay').onclick=dismissAsk;$('#mnExit').onclick=()=>{reset();modal.close()};
   $('#mnStay').focus();return
  }
  reset();modal.close()
 }
 function back(){
  if(!alive()||saving||dismissAsk())return;
  if(!flow.stack.length)return exit();
  const prev=flow.stack.pop(),child=flow.current;
  if(child.opener&&prev.form.contains(child.opener)&&!child.menu&&!child.picker&&
    child.form.querySelector('input,textarea,select')&&child.dirty){
   prev.children.set(child.opener,child)
  }
  restore(prev)
 }
 function toMenu(){
  if(!alive())return false;
  const idx=flow.stack.findLastIndex(f=>f.menu);
  if(idx<0)return false;
  while(flow.stack.length>idx)back();
  return true
 }
 function key(frame,input){
  const p=frame.person;
  return JSON.stringify([p?.id,p?.sub,p?.date,input.id,frame.form.querySelector('h2')?.textContent])
 }
 function remember(e){
  if(!alive()||!flow.current||!flow.current.form.contains(e.target)||e.target.id==='memoSearch')return;
  const f=flow.current,i=e.target;
  if(!i.matches('input,textarea,select'))return;
  f.dirty=true;
  const k=key(f,i);
  if(i.matches('textarea')&&!i.value)flow.drafts.delete(k);
  else flow.drafts.set(k,{form:f.form,id:i.id,value:i.value})
 }
 function refill(){
  if(!alive())return;
  for(const i of modal.querySelectorAll('#memoRaw,#memoNote')){
   const d=flow.drafts.get(key(flow.current,i));if(d){i.value=d.value;flow.current.dirty=true}
  }
 }
 modal.addEventListener('input',remember);
 modal.addEventListener('change',remember);
 modal.addEventListener('click',e=>{
  if(!alive()||saving)return;
  const b=e.target.closest('button');if(!b)return;
  const stop=()=>{e.preventDefault();e.stopImmediatePropagation()};
  if(b.dataset.act==='close'){stop();return exit()}
  if(b.id==='memoActions'||b.id==='memoLater'||b.id==='memoBack'&&b.textContent==='학생 메뉴'){
   if(flow.stack.some(x=>x.menu)){stop();return toMenu()}
  }
  if(b.id==='memoOther'&&flow.stack.at(-1)?.picker){stop();return back()}
  if(b.id==='memoChoose'&&(flow.stack.at(-1)?.menu||flow.stack.at(-1)?.picker)){stop();return back()}
  if(b.id==='memoRevise'&&flow.stack.length){stop();return back()}
  const frame=flow.current;
  if(!frame||!frame.form.contains(b))return;
  const cached=frame.children.get(b);
  if(cached){
   stop();frame.children.delete(b);frame.y=modal.scrollTop;flow.stack.push(frame);return restore(cached)
  }
  flow.opener=b
 },true);
 modal.addEventListener('cancel',e=>{if(alive()){e.preventDefault();back()}});
 modal.addEventListener('close',()=>{if(!modal.open)reset()});
 function saved(id,enroll=false){
  if(!alive())return false;
  const f=flow,person=f.pending||f.person;
  let r=enroll?db.find(x=>!f.initial?.has(x.id)&&memoEligible(x)):null;
  if(!r&&person)r=db.find(x=>x.id===person.id&&(!person.key||person.key===x.studentKey)&&memoEligible(x));
  if(!r&&!person&&id)r=db.find(x=>x.id===id&&memoEligible(x));
  if(r?.end&&r.end<=now())r=db.find(x=>x.sub===r.sub&&sameLearner(x,r)&&!x.once&&memoEligible(x)&&(!x.end||x.end>now()))||r;
  const d=enroll?day:person?.date||f.when;
  const remaining=new Map();
  for(const [k,v] of f.drafts)if(['memoNote','memoRaw'].includes(v.id)&&v.form!==f.current.form&&!f.stack.some(x=>x.form===v.form))
   remaining.set(k,{id:v.id,value:v.value});
  const query=f.query,had=f.hadPicker;
  reset();start(null,d);flow.drafts=remaining;
  if(had||!r)memoPicker(d,query);
  if(r)memoHome(r,d);
  if(flow?.current)flow.current.form.querySelector('.spread').insertAdjacentHTML('afterend','<div role="status" class="mnSaved">저장했습니다.</div>');
  return true
 }
 function registration(){if(alive())flow.initial=new Set(db.map(r=>r.id))}
 return {start,before,after,reset,back,who,refill,saved,registration,previousMenu:()=>alive()&&flow.stack.at(-1)?.menu}
})();
