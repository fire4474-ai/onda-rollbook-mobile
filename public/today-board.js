'use strict';
// The board is a projection only. Neither expanding a group nor rolling over
// at midnight changes the register, a booking, or a message receipt.
const todayBoard=(()=>{
 const host=$('#todayBoard');
 const kinds=[
  ['today','오늘 보강','건'],['waiting','보강 미정','건'],['changed','보강 변경·취소','건'],
  ['new','신규 학생','명'],['last','오늘 마지막 수업','명'],['time','오늘 등원 시간 변경','건']
 ];
 const isFinalRule=x=>x.kind==='task'&&x.noNotify===true&&x.id.startsWith('lastday-')&&!!x.date;
 const groupKey=r=>JSON.stringify([r.sub,registrationKey(r),r.studentKey?'':r.tag||'']);
 const regularRow=r=>!r.withdrawn&&!r.camp&&!r.once;
 const attending=(r,d)=>valid(r,d)&&!closedForLesson(r.sub,d)&&temporaryLesson(r,d)?.mode!=='skip'&&!['x','o','n'].includes(r.marks[d]);
 const timeLabel=(r,d)=>r.provisional&&r.special[d]==null?'시간 확인':fmt(at(r,d));
 const slot=(d,m)=>md(d)+' '+fmt(m);
 const count=(list,unit)=>unit==='명'?new Set(list.map(({r})=>registrationKey(r))).size:list.length;
 const label=r=>esc(studentName(r))+' <small>'+esc(subjects[r.sub])+(r.camp?' · 특강':'')+'</small>';
 function upcoming(r,from){
  let d=nextDay(r.start>from?r.start:from,r.w);
  // A distant end or a long closure must never manufacture a farewell.
  for(let i=0;i<54&&valid(r,d);i++,d=shift(d,7))if(attending(r,d))return d;
  return ''
 }
 function continues(r,tomorrow){
  if(!r.end)return true;
  let d=nextDay(r.start>tomorrow?r.start:tomorrow,r.w);
  for(let i=0;i<54&&d<r.end;i++,d=shift(d,7))if(attending(r,d))return true;
  return d<r.end
 }
 function collect(t){
  const data=Object.fromEntries(kinds.map(([k])=>[k,[]]));
  const visible=allRows().filter(r=>allowSubject(r.sub)),roster=new Map(visible.map(r=>[r.id,r]));
  const regs=visible.filter(regularRow),groups=new Map();
  for(const r of regs){
   const k=groupKey(r);
   if(!groups.has(k))groups.set(k,[]);
   groups.get(k).push(r)
  }
  const key=(r,d)=>r.id+'/'+d;
  const reserved=new Map(bookings.filter(k=>roster.get(k.id)?.sub===k.sub).map(k=>[key(k,k.from),k]));
  for(const r of visible){
   if(r.camp&&!canCampMakeup(r,t))continue;
   for(const [d,state] of Object.entries(r.marks))if(state==='x'){
    const parts=typeof splitStatus==='function'&&splitStatus(r,d);
    if(parts){
     if(parts.free>0)data.waiting.push({r,d});
     for(const k of parts.parts)if(!k.split.done&&k.date===t)data.today.push({r,d,b:k});
     continue
    }
    const b=reserved.get(key(r,d));
    if(!b)data.waiting.push({r,d});
    else if(b.date===t)data.today.push({r,d,b})
   }
  }
  data.waiting.sort((a,b)=>a.d.localeCompare(b.d));
  data.today.sort((a,b)=>a.b.start-b.b.start);
  const seen=new Set();
  // Newest result first, including changes that moved a lesson away from today.
  for(const e of demo?[]:account?.lessonUpdates||[]){
   const r=roster.get(e.id);
   if(!r||r.sub!==e.sub||e.kind!=='absence'||seen.has(key(r,e.date)))continue;
   seen.add(key(r,e.date));
   if(!e.previous||['o','n'].includes(r.marks[e.date]))continue;
   const b=reserved.get(key(r,e.date));
   if(b?.split)continue;
   if(e.previous[0]!==t&&b?.date!==t&&ymd(new Date(e.ts+32400000))!==t)continue;
   if(b?(r.marks[e.date]!=='x'||b.date!==e.next?.[0]||b.start!==e.next?.[1]):e.next)continue;
   if(b&&e.previous[0]===b.date&&e.previous[1]===b.start)continue;
   data.changed.push({r,d:e.date,b,old:e.previous})
  }
  const tomorrow=shift(t,1);
  for(const rs of groups.values()){
   const lessons=rs.filter(r=>attending(r,t)).sort((a,b)=>at(a,t)-at(b,t));
   if(!lessons.length)continue;
   const r=lessons.at(-1);
   const planned=rs.flatMap(x=>(x.alerts||[]).filter(isFinalRule).map(a=>({owner:x,date:a.date}))).filter(a=>a.date>=t&&valid(a.owner,a.date));
   const last=planned.length?planned.some(a=>a.date===t&&lessons.includes(a.owner)):!rs.some(x=>continues(x,tomorrow));
   if(last)data.last.push({r,d:t});
  }
  for(const r of visible)if(!r.camp&&!r.withdrawn&&r.special[t]!=null&&attending(r,t)&&!temporaryLesson(r,t)&&r.special[t]!==regular(r,t)){
   data.time.push({r,d:t})
  }
  for(const k of ['last','time'])data[k].sort((a,b)=>at(a.r,t)-at(b.r,t));
  const welcomed=new Set();
  for(const w of demo?[]:account?.welcomeTasks||account?.directorWelcome||[]){
   if(w.until<=t||!allowSubject(w.sub))continue;
   const rs=w.ids.map(id=>roster.get(id)).filter(r=>r&&regularRow(r)&&r.sub===w.sub);
   if(!rs.length||welcomed.has(groupKey(rs[0])))continue;
   const next=rs.map(r=>({r,d:upcoming(r,t)})).filter(x=>x.d).sort((a,b)=>a.d.localeCompare(b.d)||at(a.r,a.d)-at(b.r,b.d))[0];
   if(!next)continue;
   welcomed.add(groupKey(rs[0]));
   data.new.push({...next,first:w.firstOn})
  }
  return data
 }
 function line(k,o,t){
  const {r,d,b,old}=o;
  if(k==='waiting')return ticket({r,d});
  const go=(text,when=d,from='')=>'<button type="button" class="tbGo" data-act="personal-'+(from?'makeup':'regular')+'" data-id="'+r.id+'" data-day="'+when+'"'+(from?' data-from="'+from+'"':'')+'>'+text+' <span aria-hidden="true">›</span></button>';
  let detail;
  if(k==='today')detail=go(fmt(b.start)+(b.split?' · '+b.length+'분':'')+' 보강',t,d)+' · '+md(d)+' 결석'+(r.withdrawn?' · 퇴원 후 보강':'');
  if(k==='changed')detail=slot(...old)+(b?' → '+go(slot(b.date,b.start),b.date,d):' 예약 취소');
  if(k==='time')detail=(r.provisional?'시간 확인':fmt(regular(r,t)))+' → '+go(timeLabel(r,t));
  if(k==='last')detail=go(timeLabel(r,t)+' 마지막 수업');
  if(k==='new')detail=(o.first>=t?'첫 수업':'첫 주 적응 · 다음 수업')+' '+go(md(d)+' '+timeLabel(r,d));
  return '<div class="tbLine"><b>'+label(r)+'</b><div>'+detail+'</div></div>'
 }
 let active='',scope='',timer;
 function reset(){
  clearTimeout(timer);active=scope='';
  if(host){host.hidden=true;host.textContent=''}
 }
 function draw(){
  if(!host||(!account&&!demo)||monthly||weeklyMode||day!==now())return reset();
  const t=now(),id=JSON.stringify([demo?'example':account.stamp,t,selectedSub]);
  if(scope!==id)active='';
  scope=id;
  const data=collect(t),tabs=kinds.filter(([k])=>data[k].length);
  if(!data[active]?.length)active='';
  host.hidden=!tabs.length;
  host.innerHTML=tabs.length?'<div class="tbHead"><h2>오늘 챙길 일 <small>'+(account?.role==='teacher'?'담당 과목 전체':'전체 과목')+'</small></h2><div class="tbTabs">'+tabs.map(([k,title,unit])=>
   '<button type="button" data-tb="'+k+'" aria-controls="tbList" aria-expanded="'+(k===active)+'">'+title+' <b>'+count(data[k],unit)+unit+'</b></button>'
  ).join('')+'</div></div><div id="tbList"'+(active?'':' hidden')+'>'+(active?data[active].map(o=>line(active,o,t)).join(''):'')+'</div>':'';
  clearTimeout(timer);
  timer=setTimeout(()=>{if(now()!==t)reset();else draw()},Math.max(200,+date(shift(t,1))-32400000-Date.now()+50))
 }
 function close(){
  if(!active)return false;
  active='';draw();return true
 }
 if(host){
  host.onclick=e=>{
   const b=e.target.closest('[data-tb]');if(!b)return;
   active=active===b.dataset.tb?'':b.dataset.tb;
   draw();host.querySelector('[data-tb="'+b.dataset.tb+'"]')?.focus({preventScroll:true})
  };
  const check=()=>{if(!host.hidden&&day!==now())reset()};
  document.addEventListener('visibilitychange',check);
  window.addEventListener('pageshow',check)
 }
 // A planned goodbye is opt-in. Use the existing one-day, silent task format
 // so it follows the same permissions, undo and encrypted backup as an alarm.
 function plans(r){
  return db.filter(x=>regularRow(x)&&groupKey(x)===groupKey(r))
 }
 function planButton(r){
  if(!regularRow(r)||(!demo&&account?.role!=='director'))return '';
  const existing=plans(r).flatMap(x=>x.alerts||[]).find(a=>isFinalRule(a)&&a.date>=now());
  return '<button type="button" class="outline" id="planFinal">마지막 수업 알림'+(existing?' · '+md(existing.date):' 설정')+'</button>'
 }
 function editPlan(r,d){
  if(!regularRow(r)||!allowSubject(r.sub)||(!demo&&account?.role!=='director'))return;
  const rs=plans(r),existing=rs.flatMap(x=>x.alerts||[]).find(a=>isFinalRule(a)&&a.date>=now());
  const val=existing?.date||(d>=now()?d:'');
  const rev=account?.rev;
  function save(clear){
   if(!demo&&(rev!==account?.rev||account?.role!=='director'))return error('학생 정보가 바뀌었어요. 다시 열어 주세요.');
   const value=$('#tbDate').value,owner=clear||!value?null:rs.find(x=>attending(x,value));
   if(!clear&&(!value||value<now()||!owner))return error('오늘이나 앞으로 수업이 있는 날짜를 선택해 주세요. 결석일과 휴원일은 제외돼요.');
   if(owner&&rulesFor(owner).filter(a=>!isFinalRule(a)).length>=200)return error('기존 알림을 먼저 정리해 주세요.');
   commit(()=>{
    for(const x of rs)if(x.alerts?.some(a=>isFinalRule(a)&&a.date>=now()))x.alerts=x.alerts.filter(a=>!isFinalRule(a)||a.date<now());
    if(owner)owner.alerts=[...rulesFor(owner),{id:'lastday-'+owner.id+'-'+value,kind:'task',date:value,start:at(owner,value),offset:0,text:'마지막 수업',sound:false,noNotify:true}]
   },clear?'마지막 수업 알림을 해제했어요.':'마지막 수업일에만 전광판에 표시해요.')
  }
  show('마지막 수업 알림','<p><b>'+label(r)+'</b></p><label for="tbDate">마지막 정규 수업일</label><input type="date" required min="'+now()+'" id="tbDate" value="'+val+'"><p>선택한 당일에만 원장님과 담당 선생님의 전광판에 표시해요. 시간표와 출결은 그대로 유지되며 자동 퇴원 처리는 하지 않아요.</p>'+(existing?'<button type="button" class="outline" id="clearFinal">지정한 알림 해제</button>':''),()=>save(false),'알림 저장');
  if(existing)$('#clearFinal').onclick=()=>save(true)
 }
 return {draw,reset,close,collect,planButton,editPlan,isFinalRule}
})();
