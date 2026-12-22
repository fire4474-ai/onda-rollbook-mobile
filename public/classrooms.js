'use strict';
// Dated classroom layouts. No display operation writes to the rollbook.
const classrooms=(()=>{
 const shades=['라일락','민트','살구','하늘','레몬','분홍','청록','회색'];
 const copy=x=>JSON.parse(JSON.stringify(x));
 const signature=r=>(r.studentKey||'local')+'_'+r.w+'_'+r.id;
 const room=(name,tone=0)=>({name,tone,limit:0,key:crypto.randomUUID()});
 const history=()=>demo?[]:account?.roomPlans||[];
 const key=(n,d)=>n+'-'+d;
 let s=null,drag=null,holdUntil=0;
 const plans=sub=>history().filter(p=>p.sub===sub&&allowSubject(sub));
 function effective(sub,d,once=true){
  return plans(sub).filter(p=>!p.draft&&(p.once?once&&p.from===d:p.from<=d))
   .sort((a,b)=>b.from.localeCompare(a.from)||Number(b.once)-Number(a.once))[0]
 }
 function assigned(p,r){
  const col=p?.days.find(d=>d.w===r.w);
  const seat=col?.seats.find(([id,,token])=>id===r.id&&token===signature(r));
  return seat&&col.rooms.find(x=>x.key===seat[1])
 }

// Until a subject gets a published plan, the two original English
// columns and the single default classroom use deterministic keys.
function defaultRooms(sub,w){
 return Array.from({length:sub===0?2:1},(_,i)=>({key:'default_'+sub+'_'+w+'_'+i,name:(i+1)+'교실',tone:i,limit:0}))
}
function currentRoom(r,d,once=true){
 const p=effective(r.sub,d,once);
 const group=p?.days.find(a=>a.w===r.w);
 if(group)return assigned(p,r)||(group.rooms.length===1?group.rooms[0]:null);
 const cols=defaultRooms(r.sub,r.w);
 if(cols.length===1)return cols[0];
 const original=r.source?.cells?.[0]||r.source;
 return original&&Number.isInteger(original.c)?cols[original.c%2]:null
}
function fillSingle(plan){
 const moved=new Map(plan.moves.map(m=>[m.id,m.w]));
 for(const d of plan.days){
  if(d.rooms.length!==1)continue;
  const room=d.rooms[0],seated=new Map(d.seats.map(a=>[a[0],a]));
  for(const r of db){
   if(!retainSeat(r,plan.from,plan.once)||(moved.get(r.id)??r.w)!==d.w)continue;
   const old=seated.get(r.id),token=signature(r);
   if(!old)d.seats.push([r.id,room.key,token]);
   else if(old[2]===token)old[1]=room.key
  }
 }
 return plan
}
function activeNeed(sub,when){
 const dates=weeklyMode?Array.from({length:7},(_,i)=>shift(weeklyView.monday(when),i)):[when];
 const missing=[];
 for(const date of dates)for(const r of db){
  if(allowSubject(r.sub)&&(sub<0||r.sub===sub)&&!r.once&&!r.withdrawn&&!r.camp&&valid(r,date)&&!currentRoom(r,date,!weeklyMode))
   missing.push({r,date})
 }
 return {sub:missing[0]?.r.sub,date:missing[0]?.date,n:new Set(missing.map(({r})=>registrationKey(r))).size}
}
function refreshNeed(){
 const b=$('#roomNeed');
 if(!b)return;
 b.hidden=true;b.textContent='';
 if(!account||demo||monthly)return;
 const need=activeNeed(selectedSub,day);
 if(!need.n)return;
 b.textContent='⚠ '+(weeklyMode?'이번 주 ':'')+'교실 배정 필요 '+need.n+'명';
 b.title=md(day)+' · '+(selectedSub<0?'전체 과목':subjects[selectedSub]);
 b.hidden=false;
 b.onclick=()=>open(need.sub,need.date,weeklyMode)
}
function registrationFields(el,sub,dates){
 if(!el)return;
 if(!account||demo||!dates.length||!allowSubject(sub)){el.hidden=true;el.replaceChildren();return}
 const chosen=new Map(Array.from(el.querySelectorAll('select'),a=>[a.dataset.ref,a.value]));
 const info=dates.map(item=>{
  const w=item.w,start=item.start||item.day,when=start<now()?now():start,plan=effective(sub,when,false);
  const rooms=plan?.days.find(d=>d.w===w)?.rooms??defaultRooms(sub,w);
  const upcoming=plans(sub).some(p=>!p.draft&&!p.once&&p.from>when);
  return {w,rooms,ver:plan?.version||'',upcoming}
 });
 el.hidden=false;
 const multi=info.filter(i=>i.rooms.length!==1),singles=info.filter(i=>i.rooms.length===1),empty=info.filter(i=>!i.rooms.length);
 const automatic=singles.map(i=>i.rooms[0].name);
 const dayNames=rows=>rows.map(i=>week[i.w]).join('·');
 const auto=singles.length?'<div class="autoRoom">'+(new Set(automatic).size===1?dayNames(singles)+' · '+esc(automatic[0]):singles.map(i=>week[i.w]+' '+esc(i.rooms[0].name)).join(' / '))+' 자동 배정</div>':'';
 el.innerHTML=auto+(empty.length?'<div class="needNote">'+dayNames(empty)+' · 교실이 없어요. ‘나중에 배정’을 선택하고 등록 후 교실을 추가해 주세요.</div>':'')+
  (info.some(i=>i.upcoming)?'<div class="needNote">예약된 미래 배치가 있어요. 같은 교실을 유지할 수 없으면 해당 주에 미배정 경고가 표시됩니다.</div>':'')+
  (multi.length?'<fieldset class="enrollRooms"><legend>요일별 교실 선택</legend>'+multi.map(i=>{
   const ref=[sub,i.w,i.ver].join('/'),value=chosen.get(ref)||'';
   const list=i.rooms.map(c=>opt(c.key,c.name,c.key===value)).join('');
   return '<label>'+week[i.w]+'요일<select name="classroom-'+i.w+'" data-room-day="'+i.w+'" data-ref="'+esc(ref)+'" data-version="'+esc(i.ver)+'">'+
    '<option value="">'+(i.rooms.length?'교실 선택':'교실 없음 · 선택하세요')+'</option>'+list+opt('/later','나중에 배정',value==='/later')+'</select></label>'
  }).join('')+'</fieldset>':'')
}
function registrationChoices(el){
 const rooms=[];
 if(!el||el.hidden)return rooms;
 for(const input of el.querySelectorAll('select[data-room-day]')){
  if(!input.value){input.focus();return null}
  rooms.push({w:+input.dataset.roomDay,room:input.value==='/later'?null:input.value,...(input.dataset.version?{version:input.dataset.version}:{})})
 }
 return rooms
}

 // The weekly view mirrors the room columns for this date, including empty rooms.
 function weeklyRooms(sub,date){
  if(!account||demo||!allowSubject(sub))return [];
  const w=wd(date),layout=effective(sub,date,false)?.days.find(d=>d.w===w);
  return (layout?layout.rooms:defaultRooms(sub,w)).map(r=>r.name)
 }
 function label(r,d,once=true){
  if(!account||demo||r.once||r.camp||r.withdrawn||!allowSubject(r.sub))return '';
  return currentRoom(r,d,once)?.name||''
 }
 const draft=()=>plans(s.sub).find(p=>p.draft);
 const editor=()=>account?.role==='director'&&!demo;
 const active=()=>s&&modal.open&&$('#roomStudio')&&s.owner===account?.stamp&&allowSubject(s.sub);
 const col=w=>s.plan.days.find(d=>d.w===w);
 const occurs=(r,from)=>!r.once&&!r.withdrawn&&!r.camp&&r.sub===s.sub&&valid(r,nextDay(from,r.w));
 const retainSeat=(r,from,once)=>occurs(r,from)||!once&&r.start>from&&occurs(r,r.start);
 function snapshot(sub,from,once=false,source=effective(sub,from,once)){
  const retained=new Map(db.filter(r=>retainSeat(r,from,once)).map(r=>[r.id,r]));
  const days=weekOrder.map(w=>{
   const old=source?.days.find(d=>d.w===w);
   const rows=[...retained.values()].filter(r=>r.w===w);
   const rooms=old?copy(old.rooms):defaultRooms(sub,w);
   const seats=old?old.seats.filter(([id,,token])=>retained.has(id)&&retained.get(id).w===w&&signature(retained.get(id))===token).map(a=>a.slice()):[];
   if(!old&&sub===0)for(const r of rows){
    const cell=r.source?.cells?.[0]||r.source;
    if(cell&&Number.isInteger(cell.c))seats.push([r.id,rooms[cell.c%2].key,signature(r)])
   }
   return {w,rooms,seats}
  });
  const base=effective(sub,from,once)?.version;
  return fillSingle({sub,from,once,days,moves:[],draft:true,...(base?{base}:{})})
 }
 function items(plan=s.plan){
  const seats=new Map(),moves=new Map(plan.moves.map(m=>[m.id,m]));
  for(const d of plan.days)d.seats.forEach(([id,k,token],i)=>seats.set(id,{k,i,token}));
  const out=[];
  for(const r of db){
   if(!occurs(r,plan.from))continue;
   const d=nextDay(plan.from,r.w),m=moves.get(r.id),a=seats.get(r.id);
   const time=plan.once&&d===plan.from?at(r,d):regular(r,d);
   const ok=a?.token===signature(r);
   out.push({r,id:r.id,k:ok?a.k:'',order:ok?a.i:1e8,w:m?.w??r.w,time:m?.time??time,was:time,len:duration(r),name:studentName(r)})
  }
  return out.sort((a,b)=>a.time-b.time||a.order-b.order||a.name.localeCompare(b.name,'ko'))
 }
 function read(){
  s.reference=false;s.edit=false;s.pane='';s.undo=[];s.chosen.clear();s.w=wd(s.date);s.dirty=false;s.log=[];
  s.dayOnly=!s.regularOnly&&!!effective(s.sub,s.date)?.once;
  s.plan=snapshot(s.sub,s.date,s.dayOnly);
  // A normal view lists the selected calendar date only.
  s.plan.once=s.dayOnly;
  s.base=copy(s.plan)
 }
 function open(requested,when=day,regularOnly=false){
  if(!account||demo||saving||modal.open)return;
  const sub=Number.isInteger(requested)&&allowSubject(requested)?requested:allowSubject(selectedSub)?selectedSub:subjects.findIndex((_,i)=>allowSubject(i));
  if(sub<0)return toast('확인할 수 있는 과목이 없어요.');
  s={sub,date:when,regularOnly,rev:account.rev,owner:account.stamp,chosen:new Set()};
  read();modal.innerHTML='<section id="roomStudio" aria-label="교실 시간표"></section>';
  modal.setAttribute('aria-label','교실 시간표');modal.showModal();
  const el=$('#roomStudio');
  el.onclick=click;
  el.onchange=change;
  el.addEventListener('pointerdown',press);
  el.addEventListener('touchmove',e=>{if(drag?.on)e.preventDefault()},{passive:false});
  el.addEventListener('contextmenu',e=>{if(editor()&&e.target.closest('[data-seat],[data-info]'))e.preventDefault()});
  draw()
 }
 const btn=(action,text,cls='',more='')=>'<button type="button" data-rm="'+action+'" class="'+cls+'" '+more+'>'+text+'</button>';
 const opt=(a,b,c)=>'<option value="'+esc(a)+'"'+(c?' selected':'')+'>'+esc(b)+'</option>';
 const dateLabel=d=>d.slice(0,4)+'.'+d.slice(5,7)+'.'+d.slice(8);
 const roomName=(p,w,k)=>p.days.find(d=>d.w===w)?.rooms.find(x=>x.key===k)?.name||'미배정';
 const describe=(a,p)=>week[a.w]+' '+clock(a.time)+' · '+roomName(p,a.w,a.k);
 const hint=t=>'<p class="rsHint">'+t+'</p>';
 function error(t){const box=$('#roomError');if(box){box.textContent=t;box.hidden=false;clearTimeout(s.errTimer);s.errTimer=setTimeout(()=>{box.hidden=true},7000)}}
 function header(){
  const list=subjects.map((n,i)=>allowSubject(i)?opt(i,n,i===s.sub):'').join('');
  const title=s.edit?(s.semester?'새 학기 배치':'배치 편집'):'교실 시간표';
  return '<div class="rsTop"><h2>'+title+'</h2><select id="rsSub" aria-label="과목" '+(s.edit?'disabled':'')+'>'+list+'</select>'+
   (s.edit?'<span class="rsStamp">'+dateLabel(s.plan.from)+(s.plan.once?' 하루만':'부터')+'</span>':'<input type="date" id="rsDate" aria-label="조회 날짜" min="'+(bookStart()||'1900-01-01')+'" max="2200-12-24" value="'+s.date+'">')+
   btn('close','×','rsClose','aria-label="닫기"')+'</div>'
 }
 const tone=x=>'rsTint'+x.tone;
 function conflict(rows){
  const ids=new Set();
  const all=rows.concat(db.filter(r=>r.sub!==s.sub&&!r.once&&!r.withdrawn&&!r.camp&&allowSubject(r.sub)&&valid(r,nextDay(s.plan.from,r.w))).map(r=>({r,id:r.id,time:(s.plan.once?at:regular)(r,nextDay(s.plan.from,r.w)),w:r.w,len:duration(r)})));
  for(const a of rows)if(all.some(b=>b.id!==a.id&&a.w===b.w&&a.time<b.time+b.len&&b.time<a.time+a.len&&sameLearner(a.r,b.r)))ids.add(a.id);
  return ids
 }
 function columns(w){
  const rooms=col(w).rooms;
  if(!items().some(x=>x.w===w&&!x.k))return rooms;
  return [...rooms,{name:'미배정',key:'',tone:7,limit:0}]
 }
 function grid(w,rows,cols,print=false,sourceSub=null){
  const originalView=sourceSub!==null,course=sourceSub??s.sub;
  const visible=rows.filter(a=>a.w===w),byCell=new Map(),busy=new Map();
  const conflictIds=print||originalView?new Set():conflict(visible);
  let lo=Math.floor(settings[course].open/60),hi=Math.ceil(settings[course].close/60)-1;
  for(const x of visible){
   for(let t=x.time;t<x.time+x.len;t+=60){
    const h=Math.floor(t/60),k=key(x.k,h);
    if(!byCell.has(k))byCell.set(k,[]);
    byCell.get(k).push({x,continued:t>x.time});lo=Math.min(lo,h);hi=Math.max(hi,h)
   }
   for(let h=Math.floor(x.time/60);h*60<x.time+x.len;h++){
    const k=key(x.k,h),a=busy.get(k)||[];
    a.push([Math.max(h*60,x.time),1],[Math.min(60*(h+1),x.time+x.len),-1]);busy.set(k,a)
   }
  }
  const can=!originalView&&s.edit&&!print;
  const head=cols.map(c=>{
   const cap=c.limit?' · 정원 '+c.limit:'';
   const text=esc(c.name)+(can&&c.key?' ✎':'')+'<small>'+new Set(visible.filter(x=>x.k===c.key).map(x=>x.id)).size+'명'+cap+'</small>';
   return '<th class="'+tone(c)+'">'+(can&&c.key?btn('room',text,'','data-key="'+c.key+'"'):text)+'</th>'
  }).join('');
  let body='';
  for(let h=lo;h<=hi;h++){
   body+='<tr><th scope="row">'+(h%12||12)+'시<small>'+(h>=12?'오후':'오전')+'</small></th>';
   for(const c of cols){
    const k=key(c.key,h),cell=byCell.get(k)||[];
    let count=0,peak=0;
    for(const [,n] of (busy.get(k)||[]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])){count+=n;peak=Math.max(count,peak)}
    const over=c.limit&&peak>c.limit;
    const bodyHtml=cell.map(({x,continued})=>{
     const detail=x.caption||(continued?'계속':x.r.provisional?'시간 확인':clock(x.time)+' · '+x.len+'분');
     const title='<span'+(x.video?' class="tagname hue1"':'')+'>'+(continued?'↳ ':'')+esc(x.name)+'</span><small>'+esc(detail)+'</small>';
     if(originalView||print)return '<div class="rsCard">'+title+'</div>';
     if(!can)return '<button type="button" data-info="'+x.id+'" class="rsCard'+(editor()?' rsMovable':'')+'">'+title+'</button>';
     return '<button type="button" data-seat="'+x.id+'" data-offset="'+(h-Math.floor(x.time/60))+'" aria-pressed="'+s.chosen.has(x.id)+'" class="rsCard'+(conflictIds.has(x.id)?' rsWarn':'')+'">'+title+'</button>'
    }).join('');
    body+='<td class="'+tone(c)+(over?' rsFull':'')+'" data-zone="'+c.key+'" data-hour="'+h+'">'+
     (cell.length||over?'<div class="rsCount">'+(over?'정원 초과 · 최대 '+peak+'명':cell.length+'명')+'</div>':'')+bodyHtml+
     (can&&s.chosen.size?btn('drop','이곳으로','rsDrop','aria-label="'+esc(c.name)+' '+h+'시로 이동"'):'')+'</td>'
   }
   body+='</tr>'
  }
  return '<table class="rsGrid" style="min-width:'+(cols.length<3?'min(100%, '+(60+cols.length*148)+'px)':(60+cols.length*148)+'px')+'"><colgroup><col style="width:57px">'+cols.map(()=>'<col>').join('')+'</colgroup><thead><tr><th>시간</th>'+head+'</tr></thead><tbody>'+body+'</tbody></table>'
 }
 function draw(){
  if(!active())return;
  if(s.reference)return referenceView();
  const old=$('.rsScroll'),x=old?.scrollLeft||0,y=old?.scrollTop||0;
  const root=$('#roomStudio'),rows=items(),visible=rows.filter(a=>a.w===s.w);
  const needed=new Set(visible.filter(x=>!x.k).map(x=>registrationKey(x.r))).size;
  const pending=plans(s.sub).filter(a=>!a.draft&&a.from>now()).sort((a,b)=>a.from.localeCompare(b.from));
  const nav=weekOrder.map(w=>btn('weekday',week[w],'rsTint'+palette[w],'data-w="'+w+'" aria-pressed="'+(s.w===w)+'"'+(s.edit&&s.plan.once&&w!==s.w?' disabled':''))).join('');
  let actions=s.edit?btn('room','＋ 교실 추가','outline')+(!s.plan.once?btn('copy','요일 복사','outline'):'')+btn('undo','되돌리기','outline',!s.undo.length?'disabled':'')+btn('cancel','편집 취소'):
   (editor()?btn('start','배치 편집','outline')+btn('reference','최초 원본','outline')+btn('semester','새 학기 미리 만들기','rsMain')+(draft()?btn('resume','임시안 열기','rsDraft'):''):'')+btn('print','인쇄','outline');
  const controls=s.edit?'<div class="rsFoot"><span>'+ (s.chosen.size?s.chosen.size+'명 선택':s.dirty?'편집 중':'배치 확인')+'</span>'+
   (s.chosen.size?btn('move','선택 이동','outline')+btn('none','해제'):'')+btn('draft','임시 저장','outline')+btn('review','변경 확인','rsMain')+'</div>':'';
  const mode=s.edit?(s.plan.once?'하루 배치':'정규 배치'):(s.dayOnly?'하루 배치':'정규 배치');
  const warning=s.edit&&conflict(visible).size?' · 수업이 겹치는 학생이 있어요.':'';
  const notice=!s.edit&&pending.length?'<div class="rsFuture">예약된 배치 '+pending.map(a=>btn('future',dateLabel(a.from)+(a.once?' 하루':'부터'),'','data-date="'+a.from+'"')).join('')+'</div>':'';
  root.innerHTML=header()+'<div class="rsActions">'+actions+'</div>'+notice+'<nav class="rsNav" aria-label="교실 배치 요일">'+nav+'</nav><div class="rsMeta">'+
   '<strong>'+md(nextDay(s.plan.from,s.w))+' · '+mode+'</strong><span>'+visible.length+'명'+warning+'</span>'+(needed?btn('missing','⚠ 교실 배정 필요 '+needed+'명','needNote'):'')+'</div>'+
   (s.edit?hint('이름을 길게 눌러 옮기거나 여러 명을 선택하세요. 교실 제목을 누르면 수정할 수 있어요.'):hint(editor()?'이름을 누르면 학생 정보, 길게 누르면 교실 이동 · 정규 수업 기준':'이름을 눌러 학생별 수업 횟수와 설정을 확인하세요.'))+
   '<div class="rsScroll">'+(columns(s.w).length?grid(s.w,rows,columns(s.w)):hint('등록된 교실이 없어요. '+(editor()?'교실을 추가해 주세요.':'')))+'</div>'+controls+
   '<div class="rsShade" hidden><div class="rsBox"></div></div><div id="roomError" role="alert" hidden></div>';
  $('.rsScroll').scrollLeft=x;$('.rsScroll').scrollTop=y;
  if(s.pane)showPane()
 }
 function pane(which,data={}){
  s.pane=which;s.opts=data;draw()
 }
 function roomSelect(w,selected){
  const rooms=col(w).rooms;
  const opts=rooms.map(c=>opt(c.key,c.name,c.key===selected)).join('');
  return opts+(rooms.length===1?'':opt('',rooms.length?'나중에 배정':'등록된 교실 없음',!selected))
 }
 function daysControl(){
  return '<div class="rsDays">'+weekOrder.map(w=>'<label><input type="checkbox" name="rsW" value="'+w+'" '+(w===s.w?'checked disabled':'')+'>'+week[w]+'</label>').join('')+'</div>'+btn('allDays','모든 요일 선택','rsLink')
 }
 function selectedDays(){return Array.from(modal.querySelectorAll('[name=rsW]:checked'),x=>+x.value)}
 function showPane(){
  const o=s.opts,p=s.plan,rows=items(),d=col(s.w);
  let title='',body='',actions=btn('back','돌아가기','outline');
  const primary=(act,t)=>btn(act,t,'rsMain');
  const danger=(act,t)=>btn(act,t,'rsDanger');
  switch(s.pane){
   case 'askPin':title='최초 원본으로 보관할까요?';
    body=hint(esc(subjects[s.sub])+' · '+(referenceData().imported?'불러온 시간표에 남아 있는 모든 요일의 원래 위치':'오늘 기준 모든 요일의 정규 시간표')+'를 한 번만 보관합니다. 보관한 원본은 수정되지 않아요.');
    actions+=primary('pin','원본 보관');break;
   case 'start':case 'semester':{
    const next=s.pane==='semester',from=next?shift(now(),7):s.date<now()?now():s.date;
    title=next?'새 학기 배치 미리 만들기':'배치 편집';
    body='<label>적용 시작일<input type="date" id="rsFrom" min="'+now()+'" max="2200-12-24" value="'+from+'"></label>'+
     (next?'<label>복사할 배치<select id="rsBasis">'+opt('current','현재 배치 복사',true)+opt('target','시작일의 배치')+'</select></label>':'<label>적용 범위<select id="rsType">'+opt('regular','이날부터 매주',true)+opt('once','선택한 하루만')+'</select></label>')+
     hint('선택한 날짜의 정규 수업을 불러옵니다. 변경을 확정할 때까지 출석부와 선생님 화면은 그대로예요.');
    actions+=primary('begin','편집 시작');break
   }
   case 'resume':{
    const a=draft();title='저장한 임시안';
    body=hint(dateLabel(a.from)+(a.once?' 하루만':'부터')+' · '+esc(subjects[s.sub]))+
     (a.from<now()?'<label>새 적용 시작일<input type="date" id="rsRebase" min="'+now()+'" value="'+now()+'"></label>':'');
    actions+=danger('discard','임시안 삭제')+primary('load','이어서 편집');break
   }
   case 'room':{
    const c=d.rooms.find(x=>x.key===o.key),idx=d.rooms.indexOf(c);
    title=c?'교실 설정':'교실 추가';
    body='<label>교실 이름 · 선생님 이름이나 별명도 가능<input id="rsName" maxlength="30" placeholder="예) 민트쌤 · 3교실" value="'+esc(c?.name||'')+'"></label><label>교실 정원 (초과 시 경고 · 빈칸은 무제한)<input type="number" min="1" max="500" id="rsCap" value="'+(c?.limit||'')+'"></label>'+
     '<div class="rsColors">'+shades.map((v,i)=>btn('shade','<span>'+v+'</span>','rsTint'+i,'data-tone="'+i+'" aria-pressed="'+(i===(c?.tone??d.rooms.length%8))+'"')).join('')+'</div>';
    if(c){
     body+='<div class="rsActions">'+btn('left','왼쪽으로','outline',idx===0?'disabled':'')+btn('right','오른쪽으로','outline',idx===d.rooms.length-1?'disabled':'')+danger('delete','교실 삭제')+'</div>'
    }else if(!p.once)body+=daysControl();
    actions+=primary('saveRoom',c?'수정':'추가');break
   }
   case 'delete':{
    const c=d.rooms.find(x=>x.key===o.key),assigned=rows.filter(x=>x.w===s.w&&x.k===c.key);
    const left=d.rooms.filter(x=>x.key!==o.key);
    title=assigned.length?'교실을 삭제하고 학생을 옮길까요?':'교실을 삭제할까요?';
    body='<p><b>'+week[s.w]+'요일 · '+esc(c.name)+'</b> · '+assigned.length+'명</p>'+
     (assigned.length?(assigned.length>3?'<details class="rsReviewDetails"><summary>배정 학생 명단 보기</summary><p class="rsPeople">'+assigned.map(x=>esc(x.name)).join(' · ')+'</p></details>':'<p class="rsPeople">'+assigned.map(x=>esc(x.name)).join(' · ')+'</p>')+hint('학생과 출결, 정규 수업, 보강 기록은 유지됩니다. '+(left.length===1?'미배정 학생까지 남은 '+esc(left[0].name)+'로 자동 배정합니다.':!left.length?'남은 교실이 없어 교실 배정만 해제됩니다.':'옮길 교실을 선택하세요.'))+
     (left.length>1?'<label>삭제 후 학생 위치<select id="rsTransfer">'+left.map(c=>opt(c.key,c.name,false)).join('')+opt('','나중에 배정',true)+'</select></label>':''):'');
    actions+=danger('remove',assigned.length?'확인 후 교실 삭제':'삭제');break
   }
   case 'copy':title='다른 요일로 복사';body=hint(week[s.w]+'요일의 교실과 순서, 정원을 복사합니다. 양쪽 요일에 다니는 학생만 같은 교실로 배정합니다. 수업을 새로 만들지 않아요.')+daysControl()+
    hint('선택한 요일의 기존 교실 배치는 교체됩니다. 일치하는 교실이 없는 학생은 미배정에 남습니다.');actions+=primary('duplicate','복사하기');break;
   case 'move':{
    const list=rows.filter(x=>s.chosen.has(x.id)),a=list[0],many=list.length>1;
    title='학생 이동 · '+list.length+'명';
    body='<p class="rsPeople">'+list.map(x=>esc(x.name)).join(' · ')+'</p><label>요일<select id="rsW" '+(p.once?'disabled':'')+'>'+weekOrder.map(w=>opt(w,week[w]+'요일',w===(o.toW??s.w))).join('')+'</select></label>'+
     '<label>교실<select id="rsRoom">'+roomSelect(o.toW??s.w,a.k)+'</select></label><label>시작 시각<input id="rsTime" type="time" value="'+(many?'':clock(a.time))+'"></label>'+
     (many?hint('시각을 비워 두면 각자 기존 시각을 유지합니다.'):'')+
     (!many?'<div class="rsActions">'+btn('up','순서 위로','outline')+btn('down','순서 아래로','outline')+'</div>':'');
    actions+=primary('place','이동');break
   }
   case 'review':{
    title='변경 확인';
    body=reviewBody();
    actions+=primary('publish',p.from>now()?'예약 확정':'배치 확정');break
   }
   case 'overwrite':title='기존 임시안을 교체할까요?';body=hint('과목별 임시안 한 개를 저장할 수 있습니다. 이전 임시안은 교체됩니다.');actions+=primary('replace','임시안 교체');break;
   case 'discard':title='임시안을 삭제할까요?';body=hint('현재 적용 중인 교실 배치와 학생 기록은 유지됩니다.');actions+=danger('erase','임시안 삭제');break;
   case 'leave':title='편집 내용을 버릴까요?';body=hint('아직 저장하지 않은 변경만 취소합니다.');actions+=danger('leave','저장하지 않고 나가기');break
  }
  $('.rsShade').hidden=false;
  $('.rsBox').innerHTML='<h3>'+title+'</h3>'+body+'<div class="rsEnd">'+actions+'</div>';
  for(const el of $('#roomStudio').children)el.inert=!el.classList.contains('rsShade')&&el.id!=='roomError';
  $('.rsBox').querySelector('input:not([disabled]),select:not([disabled]),button')?.focus({preventScroll:true})
 }

 function compare(){
  const p=s.plan,original=new Map(items(s.base).map(a=>[a.id,a]));
  const dayDiffs=[],roomDiffs=[],scheduleDiffs=[],roomPeople=new Set();
  let configDays=0,seatDays=0,roomCount=0;
  for(const d of p.days){
   const before=s.base.days.find(x=>x.w===d.w);
   const text=a=>a.rooms.map(c=>c.name+'('+shades[c.tone]+(c.limit?', '+c.limit+'명':'')+')').join(' · ')||'교실 없음';
   if(text(d)!==text(before)){configDays++;dayDiffs.push(week[d.w]+'요일  '+text(before)+' → '+text(d))}
   else if(JSON.stringify(before.seats.map(([n,k])=>[n,roomName(s.base,d.w,k)]))!==JSON.stringify(d.seats.map(([n,k])=>[n,roomName(p,d.w,k)]))){
    seatDays++;dayDiffs.push(week[d.w]+'요일 배정 또는 순서 조정')
   }
  }
  for(const x of items()){
   const a=original.get(x.id);
   if(!a)continue;
   const roomChanged=roomName(p,x.w,x.k)!==roomName(s.base,a.w,a.k);
   const timeChanged=x.time!==a.time||x.w!==a.w;
   if(roomChanged){roomCount++;roomPeople.add(registrationKey(x.r))}
   const detail=x.name+'  '+describe(a,s.base)+' → '+describe(x,p);
   if(timeChanged)scheduleDiffs.push(detail);
   else if(roomChanged)roomDiffs.push(detail)
  }
  return {dayDiffs,roomDiffs,scheduleDiffs,roomCount,roomPeople:roomPeople.size,configDays,seatDays}
 }
 function reviewBody(){
  const p=s.plan,diffs=compare(),scope=rows=>p.once?rows.filter(x=>x.w===wd(p.from)):rows;
  const rows=scope(items()),missing=rows.filter(x=>!x.k);
  const oldConflicts=conflict(scope(items(s.base))),currentConflicts=conflict(rows),moved=new Set(p.moves.map(m=>m.id));
  const newConflicts=rows.filter(x=>currentConflicts.has(x.id)&&(!oldConflicts.has(x.id)||moved.has(x.id)));
  const previousConflicts=rows.filter(x=>currentConflicts.has(x.id)&&!newConflicts.some(a=>a.id===x.id));
  const later=plans(s.sub).filter(x=>!x.once&&!x.draft&&x.from>p.from).sort((a,b)=>a.from.localeCompare(b.from))[0];
  const line=(label,value)=>'<div class="rsReviewLine"><span>'+esc(label)+'</span><b>'+esc(value)+'</b></div>';
  const list=entries=>'<ul class="rsDiff">'+entries.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
  const caution=(head,entries)=>'<div class="rsCaution rsReviewWarning"><b>'+esc(head)+'</b>'+(entries.length?list(entries):'')+'</div>';
  const names=rr=>rr.map(x=>x.name+' '+week[x.w]+' '+clock(x.time));
  let summary='';
  if(diffs.roomCount)summary+=line('교실 배정 변경',diffs.roomPeople+'명 · '+diffs.roomCount+'건');
  if(diffs.configDays)summary+=line('교실 설정 변경',diffs.configDays+'개 요일');
  if(diffs.seatDays&&!diffs.roomCount&&!p.moves.length)summary+=line('배치 또는 순서 조정',diffs.seatDays+'개 요일');
  if(!summary&&!p.moves.length&&!diffs.dayDiffs.length)summary+=line('배치 변경','변경 없음');
  const detail=[...diffs.roomDiffs,...diffs.dayDiffs,...names(previousConflicts).map(name=>'기존 수업 겹침: '+name)];
  return '<p class="rsReviewDate">'+esc(subjects[s.sub])+' · '+dateLabel(p.from)+(p.once?' 하루만':'부터')+'</p>'+
   (summary?'<div class="rsReviewSummary">'+summary+'</div>':'')+
   (p.moves.length?caution('수업 요일·시간 변경 '+p.moves.length+'건',diffs.scheduleDiffs)+hint('기존 출결과 개별 일정은 유지됩니다.'):'<p class="rsReviewSafe">✓ 정규 수업 시간과 출결은 그대로예요.</p>')+
   (missing.length?caution('⚠ 교실 미배정 '+missing.length+'건',names(missing)):'')+
   (newConflicts.length?caution('⚠ 수업 겹침 확인 '+newConflicts.length+'건',names(newConflicts)):'')+
   (previousConflicts.length?caution('⚠ 기존 수업 겹침 '+previousConflicts.length+'건 (이번 변경과 별개)',[]):'')+
   (later&&!p.once?hint(dateLabel(later.from)+'부터 예약된 다음 교실 배치가 적용됩니다.'):'')+
   (detail.length?'<details class="rsReviewDetails"><summary>변경 내역 자세히 보기</summary>'+list(detail)+'</details>':'')+
   hint('이전 날짜의 배치는 유지됩니다.');
 }
 function start(plan,semester=false,base=null){
  s.edit=true;s.semester=semester;s.plan=fillSingle(plan);s.base=base||snapshot(s.sub,plan.from,plan.once);
  s.undo=[];s.chosen.clear();s.w=plan.once?wd(plan.from):s.w;s.pane='';s.dirty=semester;draw()
 }
 function resume(){
  const p=copy(draft()),newDate=$('#rsRebase')?.value;
  if(p.from<now()){
   if(!newDate||newDate<now()||p.once&&wd(newDate)!==wd(p.from))return error('오늘 이후의 날짜를 지정하세요. 하루 배치는 같은 요일을 선택하세요.');
   if(p.base!==effective(p.sub,newDate,p.once)?.version)return error('기준 배치가 변경됐습니다. 최신 배치를 복사해 주세요.');
   p.from=newDate
  }
  if(p.base!==effective(p.sub,p.from,p.once)?.version)return error('기준 배치가 변경됐습니다. 최신 배치를 복사해 주세요.');
  const current=new Map(db.filter(r=>retainSeat(r,p.from,p.once)).map(r=>[r.id,r]));
  for(const d of p.days)d.seats=d.seats.filter(([id,,token])=>current.has(id)&&signature(current.get(id))===token);
  if(p.moves.some(m=>!current.has(m.id)||!occurs(current.get(m.id),p.from)||signature(current.get(m.id))!==m.token))return error('임시안의 이동 대상이 바뀌었습니다. 최신 배치를 복사해 주세요.');
  start(p,p.from>now())
 }
 function edit(fn){
  if(!s.edit||!editor())return;
  s.undo.push({p:copy(s.plan),w:s.w});if(s.undo.length>40)s.undo.shift();
  fn();fillSingle(s.plan);s.chosen.clear();s.dirty=true;s.pane='';draw()
 }
 function change(e){
  if(!active()||saving)return;
  const el=e.target;
  if(el.id==='rsW')$('#rsRoom').innerHTML=roomSelect(+el.value,'');
  if(s.edit)return;
  if(el.id==='rsSub'&&allowSubject(+el.value)){s.sub=+el.value;read();draw()}
  if(el.id==='rsDate'&&el.value&&el.validity.valid){s.date=el.value;read();draw()}
 }
 function setRoom(){
  const name=$('#rsName').value.trim(),limit=Number($('#rsCap').value),k=s.opts.key;
  const days=k||s.plan.once?[s.w]:selectedDays();
  if(name==='미배정')return error('미배정은 배정되지 않은 학생을 표시하는 이름입니다. 다른 이름을 사용해 주세요.');
  if(!name||name.length>30||!Number.isInteger(limit)||limit<0||limit>500)return error('교실 이름과 정원(1~500명 또는 빈칸)을 확인하세요.');
  if(days.some(w=>col(w).rooms.some(x=>x.key!==k&&x.name.normalize('NFC')===name.normalize('NFC'))))return error('같은 요일에 같은 이름의 교실이 있어요.');
  if(!k&&days.some(w=>col(w).rooms.length>=100))return error('하루 교실은 최대 100개입니다.');
  const t=+$('.rsColors [aria-pressed=true]').dataset.tone;
  edit(()=>{for(const w of days){
   const d=col(w),r=d.rooms.find(x=>x.key===k);
   if(r)Object.assign(r,{name,limit,tone:t});else d.rooms.push({...room(name,t),limit})
  }})
 }
 function duplicate(){
  const days=selectedDays().filter(w=>w!==s.w),d=col(s.w),rows=items(),src=rows.filter(x=>x.w===s.w);
  if(!days.length)return error('복사할 요일을 선택하세요.');
  edit(()=>{for(const w of days){
   const dest=col(w),old=dest.rooms;
   const beforeSeats=dest.seats.slice();
   dest.rooms=copy(d.rooms);dest.seats=[];
   const matching=k=>dest.rooms.find(r=>r.name===old.find(v=>v.key===k)?.name)?.key;
   for(const x of rows.filter(a=>a.w===w)){
    const peers=src.filter(a=>sameLearner(a.r,x.r));
    const k=peers.length===1&&peers[0].k?peers[0].k:matching(x.k);
    if(k)dest.seats.push([x.id,k,signature(x.r)])
   }
   for(const [id,k,token] of beforeSeats){
    if(rows.some(a=>a.id===id))continue;
    const next=matching(k);if(next)dest.seats.push([id,next,token])
   }
  }})
 }
 function place(ids,w,k,when,relative=false){
  if(!s.edit||!ids.size||s.plan.once&&w!==wd(s.plan.from))return;
  const p=s.plan,rows=items(),group=rows.filter(x=>ids.has(x.id)),target=col(w);
  if(!group.length||!target||k&&!target.rooms.some(x=>x.key===k))return;
  if(target.rooms.length===1)k=target.rooms[0].key;
  const change=[];
  for(const x of group){
   const time=when==null?x.time:relative?x.time+when:when;
   if(!Number.isInteger(time)||time<0||time+x.len>1440)return error('자정을 넘지 않도록 이동 시각을 확인해 주세요.');
   const move={id:x.id,w,time,token:signature(x.r),was:x.was,length:x.len};
   if((time!==x.was||w!==x.r.w)&&x.r.provisional)return error('등원 시간이 미정인 학생은 먼저 시간을 확인해 주세요.');
   if(rows.some(a=>!ids.has(a.id)&&a.w===w&&sameLearner(a.r,x.r)&&(w!==x.w||time<a.time+a.len&&time+x.len>a.time))||
     change.some(a=>sameLearner(a.x.r,x.r)&&time<a.move.time+a.x.len&&time+x.len>a.move.time))
     return error(x.name+' 학생의 해당 요일 수업이 겹쳐요. 다른 시간표를 먼저 확인해 주세요.');
   change.push({x,move})
  }
  edit(()=>{
   for(const d of p.days)d.seats=d.seats.filter(([id])=>!ids.has(id));
   p.moves=p.moves.filter(a=>!ids.has(a.id));
   for(const {x,move} of change){
    if(move.w!==x.r.w||move.time!==move.was)p.moves.push(move);
    if(k)target.seats.push([x.id,k,move.token])
   }
   s.w=w
  })
 }
 function reorder(delta){
  const a=items().find(x=>s.chosen.has(x.id)),d=col(a.w);
  const siblings=items().filter(x=>a.w===x.w&&a.time===x.time&&a.k===x.k),i=siblings.findIndex(x=>x.id===a.id),b=siblings[i+delta];
  if(!a.k||!b)return error('같은 교실과 시작 시각의 학생끼리 순서를 바꿀 수 있어요.');
  edit(()=>{const x=d.seats[a.order];d.seats[a.order]=d.seats[b.order];d.seats[b.order]=x})
 }
 async function persist(mode){
  if(!active()||!editor()||saving||mode!=='discard'&&mode!=='pin'&&!s.edit)return;
  if(!online)return error('연결을 확인한 뒤 다시 시도하세요.');
  const change=mode==='discard'||mode==='pin'?{mode,sub:s.sub}:{mode,plan:copy(s.plan)};
  const from=s.plan.from,saveDay=nextDay(from,s.w);
  cycle++;lockBook(true);
  try{
   const result=await rpc('classrooms',{rev:s.rev,change});
   receive(result,true);historyList=[];render();
   if(!active())return;
   s.rev=account.rev;
   if(mode==='pin'){s.pane='';return draw()}
   if(mode==='publish')s.date=saveDay;
   read();draw();
   const message=mode==='draft'?'원장님만 볼 수 있는 임시안으로 저장했습니다.':mode==='discard'?'임시안을 삭제했습니다.':from>now()?dateLabel(from)+'부터 적용됩니다.':'배치를 저장했습니다.';
   $('.rsActions').insertAdjacentHTML('afterend','<div class="rsSuccess" role="status">'+message+'</div>')
  }catch(e){
   if(accountError(e))return;
   if(e.status===409)return error(e.message+' · 창을 닫고 새로고침해 주세요. 기존 정보는 덮어쓰지 않습니다.');
   error(e.message)
  }finally{lockBook(false)}
 }
 function reset(){
  endDrag();
  s=null;modal.removeAttribute('aria-label');
  $('#roomStudio')?.remove();clearPrint()
 }
 function leave(close){
  if(close){reset();modal.close()}
  else{read();draw()}
 }
 function back(close=false){
  if(!active()||saving)return;
  if(s.pane)return pane('');
  if(s.reference&&!close){s.date=shift(weeklyView.monday(s.date),weekOrder.indexOf(s.w));s.reference=false;read();draw();return}
  if(s.chosen.size&&!close){s.chosen.clear();draw();return}
  if(s.edit&&s.dirty)return pane('leave',{close});
  leave(close||!s.edit)
 }
 function click(e){
  if(!active()||saving||Date.now()<holdUntil)return;
  const b=e.target.closest('button');if(!b)return;
  const a=b.dataset.rm,k=b.dataset.key,d=col(s.w),p=s.plan;
  if(a==='close')return back(true);
  if(a==='back')return back();
  if(a==='live')return back();
  if(a==='reference'&&editor()&&!s.edit){s.reference=true;return draw()}
  if(s.reference){
   if(a==='referenceDay'){s.w=+b.dataset.w;draw()}
   if(a==='askPin')pane('askPin');
   if(a==='pin')return persist('pin');
   return
  }
  if(a==='missing'){
   const sc=$('.rsScroll'),cell=sc?.querySelector('td[data-zone=""] .rsCard');
   if(cell)cell.scrollIntoView({block:'center',inline:'end'});
   return
  }
  if(b.dataset.info)return details(+b.dataset.info);
  if(a==='weekday'&&!s.pane){
   if(!s.edit){s.date=shift(weeklyView.monday(s.date),weekOrder.indexOf(+b.dataset.w));read()}
   else if(!p.once){s.w=+b.dataset.w;s.chosen.clear()}
   return draw()
  }
  if(a==='future'){s.date=b.dataset.date;s.regularOnly=false;read();return draw()}
  if(a==='print')return print();
  if(!editor())return;
  if(['start','semester','resume','discard'].includes(a))return pane(a);
  if(a==='erase')return persist('discard');
  if(a==='load')return resume();
  if(a==='begin'){
   const from=$('#rsFrom').value,once=$('#rsType')?.value==='once',semester=s.pane==='semester';
   if(!from||!$('#rsFrom').validity.valid)return error('오늘 이후 날짜를 선택해 주세요.');
   const prev=effective(s.sub,from,once);
   const source=$('#rsBasis')?.value==='current'?effective(s.sub,now(),false):prev;
   const plan=snapshot(s.sub,from,once,source||null);
   const baseline=source===prev?copy(plan):snapshot(s.sub,from,once);
   return start(plan,semester,baseline)
  }
  if(!s.edit)return;
  if(a==='cancel'){s.chosen.clear();return back()}
  if(a==='leave')return leave(s.opts.close);
  if(a==='undo'&&s.undo.length){
   const x=s.undo.pop();s.plan=x.p;s.w=x.w;s.dirty=!!s.undo.length||s.semester;s.chosen.clear();return draw()
  }
  if(['room','move','copy','review'].includes(a))return pane(a,{key:k});
  if(a==='allDays')return modal.querySelectorAll('[name=rsW]').forEach(el=>el.checked=true);
  if(a==='shade')return modal.querySelectorAll('[data-tone]').forEach(el=>el.setAttribute('aria-pressed',el===b));
  if(a==='saveRoom')return setRoom();
  if(a==='left'||a==='right'){
   const idx=d.rooms.findIndex(x=>x.key===s.opts.key);
   return edit(()=>d.rooms.splice(idx+(a==='left'?-1:1),0,d.rooms.splice(idx,1)[0]))
  }
  if(a==='delete')return pane('delete',s.opts);
  if(a==='remove'){
   const remaining=d.rooms.filter(x=>x.key!==s.opts.key);
   const dest=remaining.length===1?remaining[0].key:$('#rsTransfer')?.value;
   return edit(()=>{
    d.rooms=d.rooms.filter(x=>x.key!==s.opts.key);
    d.seats=d.seats.filter(a=>{if(a[1]!==s.opts.key)return true;if(!dest)return false;a[1]=dest;return true})
   })
  }
  if(a==='duplicate')return duplicate();
  if(a==='none'){s.chosen.clear();return draw()}
  if(a==='up'||a==='down')return reorder(a==='up'?-1:1);
  if(a==='place')return place(s.chosen,+$('#rsW').value,$('#rsRoom').value,$('#rsTime').value?parseTime($('#rsTime').value):null);
  if(a==='drop'){
   const z=b.closest('[data-zone]'),first=items().find(x=>s.chosen.has(x.id));
   return place(s.chosen,s.w,z.dataset.zone,(+z.dataset.hour-Math.floor(first.time/60))*60,true)
  }
  if(a==='draft')return draft()&&draft().version!==p.version?pane('overwrite'):persist('draft');
  if(a==='publish')return persist('publish');
  if(a==='replace')return persist('draft');
  if(b.dataset.seat){
   const id=+b.dataset.seat;
   if(s.chosen.has(id))s.chosen.delete(id);else s.chosen.add(id);
   draw()
  }
 }
 function endDrag(){
  if(!drag)return;
  clearTimeout(drag.timer);drag.ghost?.remove();drag.cell?.classList.remove('rsHot');drag=null;
  document.removeEventListener('pointermove',motion);document.removeEventListener('pointerup',release);document.removeEventListener('pointercancel',endDrag)
 }
 function press(e){
  const node=e.target.closest('[data-seat],[data-info]');
  if(!node||!active()||s.reference||!editor()||s.pane||!e.isPrimary||e.button!==0||saving)return;
  endDrag();
  drag={x:e.clientX,y:e.clientY,id:+(node.dataset.seat||node.dataset.info),pointer:e.pointerId,h:+node.closest('[data-zone]').dataset.hour};
  drag.timer=setTimeout(()=>{
   if(!drag||!node.isConnected)return endDrag();
   if(!s.edit&&s.date<now()){holdUntil=Date.now()+700;endDrag();return error('지나간 수업은 옮기지 않아요. 오늘 이후 날짜를 선택해 주세요.')}
   drag.on=true;
   const ghost=document.createElement('div');ghost.className='rsGhost';ghost.textContent=node.querySelector('span')?.textContent||node.textContent;
   $('#roomStudio').appendChild(ghost);drag.ghost=ghost;motion(e)
  },e.pointerType==='mouse'?150:400);
  document.addEventListener('pointermove',motion,{passive:false});document.addEventListener('pointerup',release);document.addEventListener('pointercancel',endDrag)
 }
 function motion(e){
  if(!drag)return;
  const x=e.clientX,y=e.clientY;
  if(e.pointerId!==drag.pointer)return;
  if(!drag.on){
   if(Math.hypot(x-drag.x,y-drag.y)>9){
    if(e.pointerType==='mouse')return endDrag();
    clearTimeout(drag.timer);drag.scroll=true
   }
   if(drag.scroll){
    const sc=$('.rsScroll');sc.scrollLeft+=drag.x-x;sc.scrollTop+=drag.y-y;drag.x=x;drag.y=y;
    holdUntil=Date.now()+280
   }
   return
  }
  if(e.cancelable)e.preventDefault();
  drag.ghost.style.left=x+'px';drag.ghost.style.top=y+'px';
  const sc=$('.rsScroll'),rect=sc.getBoundingClientRect();
  if(x>rect.right-24)sc.scrollLeft+=18;else if(x<rect.left+50)sc.scrollLeft-=18;
  if(y>rect.bottom-22)sc.scrollTop+=16;else if(y<rect.top+35)sc.scrollTop-=16;
  const cell=document.elementFromPoint(x,y)?.closest('#roomStudio [data-zone],#roomStudio [data-w]');
  drag.cell?.classList.remove('rsHot');drag.cell=cell;cell?.classList.add('rsHot')
 }
 function release(e){
  if(drag&&drag.pointer!==e.pointerId)return;
  if(!drag?.on)return endDrag();
  motion(e);
  const {cell,id,h}=drag;endDrag();holdUntil=Date.now()+300;
  if(!cell||!active()||!editor()||saving||s.reference||cell.disabled)return;
  if(!s.edit){
   if(s.date<now())return;
   // First drag opens an unsaved edit. Never write while dragging.
   s.edit=true;s.semester=false;s.base=copy(s.plan);
   if(cell.dataset.zone!==undefined&&+cell.dataset.hour===h&&items().find(x=>x.id===id)?.k===cell.dataset.zone){
    s.chosen=new Set([id]);draw();return pane('move')
   }
   draw()
  }
  if(!s.chosen.has(id))s.chosen=new Set([id]);
  if(cell.dataset.w&&!s.plan.once)return pane('move',{toW:+cell.dataset.w});
  if(cell.dataset.zone!==undefined)place(s.chosen,s.w,cell.dataset.zone,(+cell.dataset.hour-h)*60,true)
 }
 function clearPrint(){$('#rsSheet')?.remove();document.body.classList.remove('roomPrinting');$('#rsPage')?.remove()}
 function print(){
  clearPrint();
  const sheet=document.createElement('div');sheet.id='rsSheet';
  const cols=columns(s.w),rows=items(),page=document.createElement('style');
  if(!cols.length)return error('인쇄할 교실이나 정규 수업이 없어요.');
  page.id='rsPage';page.textContent='@page{size:A4 landscape;margin:10mm}';document.head.appendChild(page);
  for(let i=0;i<cols.length;i+=5){
   sheet.insertAdjacentHTML('beforeend','<section><h2>'+esc(subjects[s.sub])+' · 교실 시간표　'+s.date+' ('+week[s.w]+')</h2>'+grid(s.w,rows,cols.slice(i,i+5),true)+'</section>')
  }
  document.body.appendChild(sheet);document.body.classList.add('roomPrinting');window.print()
 }
 modal.addEventListener('cancel',e=>{if(active()){e.preventDefault();back()}});
 modal.addEventListener('close',()=>{if(!modal.open&&s)reset()});
 window.addEventListener('afterprint',clearPrint);
 $('#openRooms').onclick=()=>open();
 const palette=[7,0,1,5,4,3,2];
 function details(id){
  const x=items().find(x=>x.id===id);
  if(!x||!active()||s.edit||s.reference)return;
  const {r}=x,sub=s.sub,d=s.date,sc=$('.rsScroll'),top=sc.scrollTop,left=sc.scrollLeft;
  const owner=account.stamp;
  reset();
  openLessonCounts(r,d,()=>{
   const current=db.find(x=>x.id===id&&x.sub===sub);
   if(current&&account?.stamp===owner&&allowSubject(sub))openStudentSettings(current,d)
  });
  memoBack('교실 시간표로 돌아가기',()=>{
   if(account?.stamp!==owner||!allowSubject(sub))return;
   modal.close();open(sub,d);
   if($('.rsScroll')){$('.rsScroll').scrollTop=top;$('.rsScroll').scrollLeft=left}
  })
 }
 const stored=()=>account?.originals?.find(a=>a.sub===s.sub);
 function referenceData(){
  if(stored())return stored();
  const sub=s.sub,asOf=now(),imported=db.some(r=>r.sub===sub&&r.source&&!r.withdrawn);
  const p=effective(sub,asOf,false);
  const entries=db.filter(r=>r.sub===sub&&!r.once&&!r.camp&&!r.withdrawn&&(imported?r.source:occurs(r,asOf))).map(r=>{
   const a=assigned(p,r);
   return {id:r.id,name:r.name,tag:r.tag,w:r.w,time:regular(r,nextDay(r.start>asOf?r.start:asOf,r.w)),length:duration(r),
    ended:!!r.end,pending:r.provisional,cells:r.source?.cells||(r.source?[r.source]:undefined),label:a?.name,
    column:a?p.days.find(v=>v.w===r.w).rooms.indexOf(a)+1:0}
  });
  return {entries,imported,asOf,title:subjects[sub]}
 }
 function referenceView(){
  const ref=referenceData(),w=s.w,archived=!!stored(),orig=ref.imported;
  const current=ref.entries.filter(x=>x.w===w),rows=[],cols=[];
  if(orig){
   cols.push({key:'0',name:'왼쪽',tone:palette[w]},{key:'1',name:'오른쪽',tone:7});
   for(const x of current)for(const c of x.cells||[]){
    rows.push({id:x.id,r:x,w,name:studentName(x),time:(c.h+12)*60,order:c.y,k:String(c.c%2),len:60,
     caption:x.ended?'종료':x.pending?'시간 확인':x.length+'분',video:typeof isVideoCell==='function'&&isVideoCell(c)})
   }
  }else{
   for(const x of current){
    const k=String(x.column);
    if(!cols.some(c=>c.key===k))cols.push({key:k,name:x.label||'미배정',tone:x.column?(x.column-1)%7:7});
    rows.push({id:x.id,r:x,w,name:studentName(x),time:x.time,len:x.length,k,order:0})
   }
   cols.sort((a,b)=>(Number(a.key)||101)-(Number(b.key)||101))
  }
  rows.sort((a,b)=>a.time-b.time||a.order-b.order||a.name.localeCompare(b.name,'ko'));
  const nav=weekOrder.map(n=>btn('referenceDay',week[n],'rsTint'+palette[n],'data-w="'+n+'" aria-pressed="'+(n===w)+'"')).join('');
  $('#roomStudio').innerHTML='<div class="rsTop"><h2>'+esc(ref.title)+' · 최초 원본</h2>'+btn('live','현재 시간표','outline')+btn('close','×','rsClose','aria-label="닫기"')+'</div>'+
   '<nav class="rsNav" aria-label="최초 원본 요일">'+nav+'</nav><div class="rsMeta"><strong>'+week[w]+'요일 · '+(orig?rows.length+'칸 · ':'')+current.length+'건</strong><span>'+
   (archived?dateLabel(ref.asOf)+' 보관 · 읽기 전용':'보관 전 미리보기')+'</span></div>'+
   (orig?hint('불러온 시간표의 최초 위치입니다. 연두색은 개별 일정 위치예요.'+(w===3?' 수요일 메모 · 1시 40분~3시 20분':w===4?' 목요일 메모 · 2시 40분~3시 30분':'')):'')+
   (archived?'':hint('첫 배치 저장 또는 정규 시간표 수정 전에 원본을 자동 보관해요. 지금 보관하면 이후 변경은 반영되지 않습니다.')+
    (ref.entries.length?btn('askPin','지금 원본 보관','rsMain'):''))+
   (rows.length?'<div class="rsScroll">'+grid(w,rows,cols,false,s.sub)+'</div>':hint('이 요일에는 정규 수업이 없어요.'))+
   '<div class="rsShade" hidden><div class="rsBox"></div></div><div id="roomError" role="alert" hidden></div>';
  if(s.pane)showPane()
 }
 modal.addEventListener('cancel',e=>{
  if(!modal.open||saving||!$('#lessonReport')||$('#memoBack')?.textContent!=='교실 시간표로 돌아가기')return;
  e.preventDefault();$('#memoBack').click()
 });
 return {label,weeklyRooms,open,reset,registrationFields,registrationChoices,refreshNeed}
})();
