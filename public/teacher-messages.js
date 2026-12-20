'use strict';
const teacherMail=(()=>{
 const out=$('#directorMail'),inbox=$('#teacherMailOpen');
 let key='',serial=0,last=0,pending=0,active=null;
 const identity=()=>account&&!demo&&featureOn('mail')?account.stamp:'';
 const validBox=box=>active===box&&box.key===identity()&&modal.open&&box.root===$('#mailBox');
 const time=t=>{
  const s=new Date(t+32400000).toISOString();
  return s.slice(0,10).replaceAll('-','.')+' '+s.slice(11,16)
 };
 function reset(){
  key='';active=null;serial++;last=pending=0;
  for(const b of [out,inbox]){b.hidden=true;b.textContent=''}
  if($('#mailBox')){modal.close();modal.innerHTML=''}
 }
 function badge(n){
  const director=account.role==='director',b=director?out:inbox;
  pending=n;b.hidden=false;b.classList.toggle('mailNew',n>0);
  const count=n===null?' · 다시 확인':n?' · 미확인 '+n+'건':'';
  b.textContent=director?'선생님 메시지'+count:(n?'원장님 메시지가 도착했어요':'원장님 메시지')+count
 }
 async function sync(force=false){
  const who=identity();
  if(key!==who){reset();key=who;if(key)badge(0)}
  if(!key||(!force&&Date.now()-last<30000))return;
  if(active&&validBox(active)){
   if(!active.busy&&!active.loading&&!active.cursor)return load(active);
   return
  }
  last=Date.now();
  const run=++serial;
  try{
   const res=await rpc('messageCount');
   if(run===serial&&who===identity())badge(res.pending)
  }catch(e){if(run===serial&&who===identity())badge(null)}
 }
 const handle=item=>item.handle?' ('+item.handle.split('/').at(-1)+')':'';
 function card(x,director){
  const receipt=x.confirmed?'<strong class="mailDone">확인 '+time(x.confirmed)+'</strong>':director?'<strong class="mailWait">미확인</strong>':'<button type="button" class="primary" data-receipt="'+esc(x.id)+'">확인했어요</button>';
  return '<article><div><b>'+esc(director?x.label+handle(x):'원장님')+'</b><time>'+time(x.sent)+' 보냄</time></div><p>'+esc(x.body)+'</p>'+receipt+'</article>'
 }
 function paint(box,data,more){
  const {items,roster}=data;
  if(box.director){
   const to=$('#mailTo'),value=to.value;
   const options='<option value="">선생님 선택</option>'+roster.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.label+handle(t)+' · '+courseText(t.mask))+'</option>').join('');
   if(box.options!==options){
    box.options=options;to.innerHTML=options;to.value=value;
    if(!to.value)to.selectedIndex=0;
    $('#mailWrite').hidden=!roster.length;
    $('#mailEmpty').hidden=!!roster.length
   }
  }
  const html=items.map(x=>card(x,box.director)).join('');
  const list=$('#mailItems');
  if(more)list.insertAdjacentHTML('beforeend',html);
  else if(box.html!==html||box.cursor||!html){
   list.innerHTML=html||'<p>'+(box.filter?'미확인 메시지가 없어요.':'아직 메시지가 없어요.')+'</p>';
   box.html=html
  }
  const end=items.at(-1);
  box.cursor=data.more&&end?{sent:end.sent,id:end.id}:null;
  $('#mailMore').hidden=!box.cursor;
  $('#mailOnly').textContent='미확인 '+data.pending+'건';
  $('#mailOnly').setAttribute('aria-pressed',String(box.filter));
  $('#mailAll').setAttribute('aria-pressed',String(!box.filter))
 }
 async function load(box,more=false,notice='',filter=box.filter){
  if(!validBox(box)||box.busy)return;
  const run=++serial;
  box.loading=run;last=Date.now();
  try{
   const result=await rpc('messageList',{pending:filter,...(more&&box.cursor?{before:box.cursor}:{})});
   if(run!==serial||!validBox(box))return;
   box.filter=filter;badge(result.pending);
   paint(box,result,more);$('#mailStatus').textContent=notice
  }catch(e){
   if(run===serial&&validBox(box))$('#mailStatus').textContent=notice+' 목록을 불러오지 못했어요. 새로고침해 주세요.'
  }finally{if(box.loading===run)box.loading=0}
 }
 async function write(box,button){
  if(!validBox(box)||box.busy)return;
  const target=$('#mailTo')?.value,text=$('#mailBody')?.value.trim();
  if(box.director&&(!target||!text)){error('선생님을 선택하고 내용을 입력해 주세요.');return}
  if(button.dataset.done)return;
  const params=box.director?{target,text,id:box.draft}:{id:button.dataset.receipt};
  box.busy=true;serial++;error('');$('#mailStatus').textContent='';
  const field=$('#mailWrite');
  button.disabled=true;if(field)field.disabled=true;
  try{
   await rpc(box.director?'messageSend':'messageConfirm',params);
   if(!validBox(box)){if(key===box.key)sync(true);return}
   if(!box.director){button.dataset.done='1';button.textContent='확인 완료'}
   if(box.director){$('#mailBody').value='';$('#mailTo').selectedIndex=0;box.draft=crypto.randomUUID()}
  }catch(e){
   if(validBox(box))$('#mailStatus').textContent=e.message;
   return
  }finally{
   box.busy=false;button.disabled=!!button.dataset.done;if(field)field.disabled=false
  }
  await load(box,false,box.director?'선택한 선생님께 보냈어요.':'확인 시각을 기록했어요.',box.director?false:box.filter)
 }
 function open(){
  if(!identity()||identity()!==key||saving||modal.open)return;
  const director=account.role==='director';
  const compose='<p id="mailEmpty" hidden>학원 관리에서 선생님 계정을 먼저 등록해 주세요.</p>'+
   '<fieldset id="mailWrite" hidden><label for="mailTo">받는 선생님</label><select id="mailTo"></select><label for="mailBody">메시지 <small>최대 500자</small></label><textarea id="mailBody" rows="3" maxlength="500" placeholder="전달할 내용을 적어 주세요."></textarea><button type="button" id="mailSend" class="primary">메시지 보내기</button></fieldset>';
  show(director?'선생님 메시지':'원장님 메시지','<div id="mailBox">'+
   (director?compose:'')+'<p class="mailHelp">'+(director?'선택한 선생님이 출석부에서 ‘확인했어요’를 누르면 확인 시각이 표시돼요.':'내용을 확인한 후 ‘확인했어요’를 누르면 원장님께 확인 시각이 표시돼요.')+'</p>'+
   '<div class="mailBar"><button type="button" id="mailAll">'+(director?'보낸 메시지':'받은 메시지')+'</button><button type="button" id="mailOnly">미확인</button><button type="button" id="mailReload">새로고침</button></div>'+
   '<div id="mailStatus" role="status">불러오는 중…</div><div id="mailItems"></div><button type="button" class="outline" id="mailMore" hidden>이전 메시지 더 보기</button></div>');
  const box=active={key,director,root:$('#mailBox'),draft:director?crypto.randomUUID():null,filter:!director&&!!pending};
  if(director){
   $('#mailTo').onchange=$('#mailBody').oninput=()=>{box.draft=crypto.randomUUID();error('')};
   $('#mailSend').onclick=e=>write(box,e.currentTarget)
  }
  $('#mailItems').onclick=e=>{const b=e.target.closest('[data-receipt]');if(b)write(box,b)};
  $('#mailOnly').onclick=()=>load(box,false,'',true);
  $('#mailAll').onclick=()=>load(box,false,'',false);
  $('#mailReload').onclick=()=>load(box);
  $('#mailMore').onclick=()=>load(box,true);
  load(box)
 }
 modal.addEventListener('close',()=>{if(!modal.open&&$('#mailBox')){active=null;modal.innerHTML='';last=0}});
 out.onclick=inbox.onclick=open;
 return {reset,sync}
})();
