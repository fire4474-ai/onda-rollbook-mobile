'use strict';
const bellIcon='<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a6 6 0 0 1 12 0c0 5 2 5 2 8H4c0-3 2-3 2-8ZM10 20q2 3 4 0M12 2v1"/></svg>';
const alarmKind={video:'개별 일정',check:'출석 확인',task:'수업 · 업무'};
const standardMessage={video:'개별 일정을 준비해 주세요.',check:'출석을 확인해 주세요.',task:'수업을 확인해 주세요.'};
function rulesFor(r){
 if(r.alerts)return r.alerts;
 const c=videoCell(r);
 return c?[{id:'video',kind:'video',start:(c.h+12)*60,offset:-5,text:standardMessage.video,sound:true}]:[]
}
function videoRuleActive(r,x,d){
 return (typeof bookStart!=='function'||d>=bookStart())&&x.kind==='video'&&Number.isInteger(x.start)&&x.start>=0&&x.start<1440&&wd(d)!==6&&valid(x.independent?{...r,end:null}:r,x.move?shift(d,-x.move):d,true)&&(!x.date||x.date===d)&&(!x.from||x.from<=d)&&(!x.until||d<x.until)&&!x.skip?.includes(d)
}
// The video timetable and attendance both read these same dated occurrences.
function videoEntriesOn(roster,d,rules=rulesFor){
 return roster.flatMap(r=>r.withdrawn?[]:rules(r).filter(rule=>videoRuleActive(r,rule,d)).map(rule=>({r,rule,time:rule.start})))
}
function moment(r,x,d){return (x.kind==='check'?at(r,d):x.start)+x.offset}
// A video may be stored on a different weekday. Resolve its actual date first,
// then decide whether its reminder can still fire. Muting never cancels a lesson.
function datedAlarms(d,items=attendanceOn(d),roster=db.filter(r=>selected(r)&&allowSubject(r.sub))){
 const absent=new Set(items.filter(o=>['x','o','n'].includes(o.state)&&(o.videoOnly||o.slots?.has(videoEnrollmentKey(o.r)))).map(o=>videoEnrollmentKey(o.r)));
 const result=[];
 for(const r of roster)for(const x of rulesFor(r)){
  if(typeof todayBoard!=='undefined'&&todayBoard.isFinalRule(x))continue;
  if(x.kind==='video'?!videoRuleActive(r,x,d):!valid(r,d)||typeof temporaryLesson==='function'&&temporaryLesson(r,d)?.mode==='skip'||x.date&&x.date!==d)continue;
  const m=moment(r,x,d),key=[d,r.id,x.id,m].join('_'),state=r.handled?.[key];
  let reason='';
  if(x.noNotify)reason='알림 꺼짐';
  else if(x.kind!=='task'&&closedForLesson(r.sub,d))reason='휴원일';
  else if(x.kind==='check'&&(r.marks[d]||r.provisional))reason=r.marks[d]?'출결 처리 완료':'등원 시간 미정';
  else if(x.kind==='video'&&absent.has(videoEnrollmentKey(r)))reason='결석 처리';
  else if(state==='done')reason='확인 완료';
  else if(!Number.isInteger(m)||m<0||m>1439)reason='시간 확인 필요';
  result.push({key,r,x,m,when:typeof state==='number'?state:m,d,reason})
 }
 return result
}
function alertsFor(d,items){
 return datedAlarms(d,items).filter(o=>!o.reason).sort((a,b)=>a.when-b.when||a.r.id-b.r.id)
}
function alarmCounts(d,items=attendanceOn(d)){
 const counts=new Map(),separate=new Set(items.filter(o=>o.videoOnly).map(o=>videoEnrollmentKey(o.r)));
 for(const {r,x} of alertsFor(d,items)){
  const key=videoEnrollmentKey(r);
  counts.set(key,(counts.get(key)||0)+1);
  if(x.kind==='video'&&separate.has(key))counts.set('v'+key,(counts.get('v'+key)||0)+1)
 }
 return counts
}
function enrollmentRows(r){
 const key=videoEnrollmentKey(r);
 return db.filter(t=>videoEnrollmentKey(t)===key)
}
function enrollmentDay(course,d){
 const items=attendanceOn(d,course.filter(t=>valid(t,d)),course);
 const alarms=datedAlarms(d,items,course);
 return {items,alarms,count:alarms.filter(o=>!o.reason).length}
}
function alarmRemovalLabel(rule){return rule.kind==='video'?'알림만 끄기':'알림 삭제'}
function alarmRemovalButton(rule,index){
 const target=index===undefined?'id="dropRule"':'data-delete-rule="'+index+'"';
 const style=rule.kind==='video'?'outline':'danger';
 return '<button type="button" class="'+style+'" '+target+'>'+alarmRemovalLabel(rule)+'</button>'
}
function alarmEdit(r,d=day){
 if(!r||!(demo||account?.role==='director')||!allowSubject(r.sub))return;
 const {items,alarms}=enrollmentDay(enrollmentRows(r),d);
 const item=items.find(o=>!o.videoOnly&&o.r.id===r.id)||items.find(o=>!o.videoOnly)||items[0];
 if(!item)return toast('이날은 알림을 설정할 수 있는 수업이 없어요.');
 const focus=item.r;
 const describe=item.videoOnly?'개별 일정만 진행':focus.provisional?'등원 시간 확인 필요':fmt(at(focus,d))+' 등원';
 const row=(o,i)=>{
  const {r:owner,x,m,reason}=o;
  const scope=x.date||owner.once?'이번 한 번':'매주 '+week[wd(d)]+'요일';
  const action=x.noNotify?'<button type="button" class="outline" data-enable-rule="'+i+'">알림 다시 켜기</button>':alarmRemovalButton(x,i);
  return '<div class="alarmruleRow"><button type="button" class="alarmrule" data-rule="'+i+'"><b>'+fmt(m)+' · '+alarmKind[x.kind]+'</b><small>'+esc(displayAlarmMessage(x))+'</small><small>'+scope+' · '+(reason||(x.sound?'소리와 팝업':'팝업만'))+'</small></button>'+action+'</div>'
 };
 const active=alarms.map((o,i)=>o.reason?'':row(o,i)).join('');
 const inactive=alarms.map((o,i)=>o.reason?row(o,i):'').join('');
 show(esc(studentName(focus))+' · '+md(d)+' 알림',
  '<p>'+subjects[focus.sub]+' · '+describe+'</p>'+
  (active||'<p class="empty">이날 울릴 알림이 없어요.</p>')+
  (inactive?'<details class="inactiveAlarms"><summary>이날 울리지 않는 알림 보기</summary>'+inactive+'</details>':'')+
  (item.videoOnly?'':'<button type="button" class="primary" id="newRule">＋ 알림 추가</button>')+
  '<button type="button" id="backProfile" class="softlink">학생 설정으로 돌아가기</button>');
 // Editing uses the rule owner, while navigation stays on the selected date.
 const bind=(attr,fn)=>modal.querySelectorAll('['+attr+']').forEach(b=>b.onclick=()=>{
  const o=alarms[+b.getAttribute(attr)];fn(o.r,d,o.x)
 });
 bind('data-rule',ruleForm);
 bind('data-delete-rule',confirmAlarmRemoval);
 bind('data-enable-rule',(owner,date,x)=>setAlarmNotification(owner,date,x,true));
 if(!item.videoOnly)$('#newRule').onclick=()=>ruleForm(focus,d,null);
 $('#backProfile').onclick=()=>openStudentSettings(focus,d)
}
function alarmNotificationUpdate(list,id,enable){
 const item=list.find(x=>x.id===id);
 if(!item)return list;
 if(!enable&&item.kind!=='video')return list.filter(x=>x.id!==id);
 return list.map(x=>{
  if(x.id!==id)return x;
  const {noNotify,...rest}=x;
  return enable?rest:{...rest,noNotify:true}
 })
}
async function setAlarmNotification(r,d,rule,enable=false){
 if(!rule||!(demo||account?.role==='director')||!allowSubject(r.sub))return;
 const ok=await commit(()=>{
  const live=db.find(x=>x.id===r.id);if(!live)throw Error('missing alarm row');
  live.alerts=alarmNotificationUpdate(rulesFor(live),rule.id,enable);
 },enable?'개별 일정 알림을 다시 켰어요.':rule.kind==='video'?'알림을 끄고 개별 일정은 남겼어요.':'알림을 삭제했어요.');
 if(ok!==false){
  const live=db.find(x=>x.id===r.id);if(live&&(demo||account?.role==='director'))alarmEdit(live,d)
 }
}
function confirmAlarmRemoval(r,d,rule){
 if(!rule||!(demo||account?.role==='director'))return;
 const video=rule.kind==='video';
 show(video?'개별 일정 알림만 끌까요?':'알림을 삭제할까요?','<p><b>'+esc(studentName(r))+' · '+(rule.date||r.once?md(d):'매주 '+week[wd(d)]+'요일')+' · '+esc(alarmKind[rule.kind])+'</b></p><p>'+(video?'이 개별 일정의 소리와 팝업만 꺼요. 개별 일정표에는 일정이 그대로 남아요.':'선택한 알림만 삭제해요. 수업 시간과 출결은 그대로예요.')+'</p><button type="button" class="softlink" id="backAlarmList">알림 목록으로 돌아가기</button>',()=>setAlarmNotification(r,d,rule),alarmRemovalLabel(rule));
 $('#backAlarmList').onclick=()=>alarmEdit(r,d);
}
function ruleForm(r,d,original){
 const base=original||{kind:'check',offset:0,start:at(r,d),text:'',sound:true};
 const family=siblings(r,d).sort((a,b)=>weekOrder.indexOf(a.w)-weekOrder.indexOf(b.w));
 show(esc(studentName(r))+' · '+(original?'알림 수정':'새 알림'),'<label for="alertType">알림 종류</label><select id="alertType">'+['check','video','task'].filter(k=>k!=='video'||featureOn('video')).map(k=>'<option value="'+k+'">'+alarmKind[k]+'</option>').join('')+'</select><p id="kindHint"></p><div id="alarmWhen"><label for="alertTime">기준 시각</label><input type="time" required id="alertTime" value="'+clock(base.start??at(r,d))+'"></div><div class="offsetBox"><input id="alarmOffset" aria-label="알림 간격(분)" type="number" min="0" max="720" value="'+Math.abs(base.offset)+'" required><select aria-label="알림 시점" id="alarmSign"><option value="1">분 후</option><option value="-1">분 전</option></select></div><small id="runTime"></small><label for="alarmMessage">알림 문구</label><input id="alarmMessage" maxlength="100" value="'+esc(displayAlarmMessage(base))+'"><label class="choice"><input type="checkbox" id="chime" '+(base.sound?'checked':'')+'>팝업과 함께 소리 재생</label>'+(r.once?'':'<label class="choice"><input type="checkbox" id="only" '+(base.date?'checked':'')+'>' +md(original?.date||d)+' 한 번만</label>')+(!original&&!r.once?'<div id="ruleDays"><b>반복할 요일</b>'+dayChecks(family,r)+'</div>':'<small>'+week[wd(d)]+'요일 알림만 수정해요.</small>')+(original&&!original.noNotify?alarmRemovalButton(original):''),()=>{
 const kind=$('#alertType').value,off=+$('#alarmSign').value*Number($('#alarmOffset').value),start=parseTime($('#alertTime').value),sound=$('#chime').checked;
 const text=$('#alarmMessage').value.trim()||standardMessage[kind];
 const dateOnly=r.once||$('#only')?.checked;
 const chosen=original||dateOnly?[r]:targets();
 if(!chosen.length)return error('수업 요일을 선택하세요.');
 if(kind==='video'&&chosen.some(t=>(dateOnly?wd(original?.date||d):(t.w+(original?.move||0)+7)%7)===6))return error('토요일에는 개별 일정을 배정하지 않아요.');
 if(kind==='check'&&chosen.some(t=>t.provisional))return error('먼저 해당 요일의 등원 시간을 확인하세요.');
 if(chosen.some(t=>{const m=(kind==='check'?at(t,nextDay(d,t.w)):start)+off;return m<0||m>=1440}))return error('같은 날 안에서 알림 시간을 정해 주세요.');
 if(sound)enableAudio();
 commit(()=>{
 for(const t of chosen){
 const rules=rulesFor(t).slice();
 const id=original?.id||('a'+Date.now()+'-'+t.id);
 const updated=original?.kind==='video'?{...original,offset:off,text,sound}:
  {id,kind,start,offset:off,text,sound,date:dateOnly?(original?.date||d):null,...(kind==='video'&&!dateOnly?{from:nextDay([now(),d,t.start].sort().at(-1),t.w)}:{})};
 if(original)rules[rules.findIndex(x=>x.id===id)]=updated;else rules.push(updated);
 t.alerts=rules
 }
 },'알림을 저장했어요.')
 },'알림 저장');
 if($('#dropRule'))$('#dropRule').onclick=()=>confirmAlarmRemoval(r,d,original);
 if(original?.kind==='video'){
  $('#alertType').disabled=true;
  $('#alertTime').readOnly=true;
  if($('#only'))$('#only').disabled=true
 }
 $('#alertType').value=base.kind;$('#alarmSign').value=base.offset<0?'-1':'1';
 function preview(){
 const k=$('#alertType').value,check=k==='check';
 $('#alarmWhen').hidden=check;$('#alertTime').disabled=check;$('#alarmMessage').placeholder=standardMessage[k];
 $('#kindHint').textContent=check?'해당 요일 등원 시간을 따라가요. 출결이 표시되면 울리지 않아요.':k==='video'?(original?.kind==='video'?'이 수업의 알림 설정만 변경해요. 시간 변경과 취소는 개별 일정표에서 해 주세요.':'개별 일정표에도 배정돼요. 출석 후에도 울려요.'):'등원 시간과 관계없이 정한 시각에 울려요.';
 const v=(check?at(r,d):parseTime($('#alertTime').value))+(+$('#alarmSign').value*Number($('#alarmOffset').value));
 $('#runTime').textContent=v>=0&&v<1440?week[wd(d)]+'요일 알림 · '+fmt(v):'시간 확인 필요';
 if($('#ruleDays'))$('#ruleDays').hidden=$('#only').checked
 }
 $('#alertType').onchange=()=>{const video=$('#alertType').value==='video';$('#alarmOffset').value=video?5:0;$('#alarmSign').value=video?'-1':'1';if(Object.values(standardMessage).includes($('#alarmMessage').value))$('#alarmMessage').value='';preview()};
 modal.querySelector('form').oninput=preview;preview()
}
let soundContext=null,lastView='',lastDate=null,alertVisible=null;
const popped=new Set();
async function enableAudio(){
 try{
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!soundContext||soundContext.state==='closed')soundContext=new AC();
 if(soundContext.state==='suspended')await soundContext.resume();
 return soundContext.state==='running'
 }catch{return false}
}
async function playTone(){
 if(!await enableAudio())return false;
 const ctx=soundContext;
 for(const [pitch,delay] of [[659,.01],[880,.18]]){
 const a=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay;
 a.frequency.value=pitch;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.115,t+.026);g.gain.exponentialRampToValueAtTime(.0001,t+.62);
 a.connect(g);g.connect(ctx.destination);a.start(t);a.stop(t+.63)
 }
 return true
}
function alarmBoard(){
 return '<section class="paper alarmPanel" id="alertPanel"><div class="top"><h2>'+bellIcon+'오늘의 알림'+(day===now()?'':' <small>'+md(now())+'</small>')+'</h2><b id="alertCount"></b></div><div id="alertList"></div><div class="alarmfoot"><button type="button" id="testBell">소리 · 팝업 시험</button><small>한국 시간 · 출석부 화면을 켜 두세요.</small></div></section>'
}
// Translate only legacy generated labels on display, leaving the stored text untouched.
function displayAlarmMessage(rule){
 if(rule.kind!=='video')return rule.text;
 const oldTitle='\ud654\uc0c1\uc218\uc5c5';
 if(rule.text===oldTitle+' 준비해 주세요.')return standardMessage.video;
 return rule.text===oldTitle?alarmKind.video:rule.text
}
function alertText(o){return esc(displayAlarmMessage(o.x))}
function popAlarm(o,test=false){
 const p=$('#alertPopup');
 if(p.open)return;
 alertVisible=test?null:o;
 const upcoming=!test&&o.when>koreanMinutes();
 p.innerHTML='<div class="bellcap">'+bellIcon+' '+(test?'알림 시험':alarmKind[o.x.kind]+' · '+fmt(o.when))+'</div><h2>'+(test?'알림이 이렇게 보여요.':letter(o.r))+'</h2><p>'+(test?'소리가 들리는지 확인해 주세요. 실제 출결은 바뀌지 않아요.':alertText(o))+'</p>'+(test||upcoming?'<button data-resolve="test" class="primary">닫기</button>':((o.x.kind==='check'?'<div class="checkActions"><button class="outline green" data-resolve="p">○ 출석</button><button class="outline red" data-resolve="x">× 결석</button></div>':'')+'<div class="checkActions"><button class="outline" data-resolve="later">5분 후 다시</button><button class="primary" data-resolve="done">확인 완료</button></div>'));
 p.showModal();if(test||!upcoming&&o.x.sound)playTone().then(ok=>{if(!ok&&test&&p.open)p.querySelector('p').textContent='소리를 켜지 못했어요. 브라우저의 소리 설정을 확인하세요.'})
}
function handleAlarm(o,how){
 if(!o||o.d!==now())return;
 const active=alertsFor(now()).find(a=>a.key===o.key);
 if(!active)return;
 const r=active.r;
 if((how==='p'||how==='x')&&typeof splitStatus==='function'&&splitStatus(r,o.d))return toast('전체 보강 관리에서 나눠서 보강한 내역을 먼저 확인해 주세요.');
 commit(()=>{
 r.handled??={};
 if(how==='later')r.handled[o.key]=koreanMinutes()+5;
 else if(how==='p'||how==='x'){if(how==='p')bookings=bookings.filter(k=>k.id!==r.id||k.from!==o.d);r.marks[o.d]=how}
 else r.handled[o.key]='done'
 },how==='later'?'5분 뒤에 다시 알려드려요.':how==='x'?'결석 처리하고 보강 전광판에 추가했어요.':how==='p'?'출석 처리했어요.':'알림을 확인했어요.',null,true)
}
function drawAlarms(force=false){
 const d=now(),min=koreanMinutes(),list=alertsFor(d),count=list.filter(o=>o.when<=min).length,host=$('#alertList'),pop=$('#alertPopup');
 if(!pop)return;
 const token=[demo,d,min,list.map(o=>o.key+o.when+o.x.text).join('/')].join('-');
 if(host&&(force||lastView!==token||!host.children.length)){
 lastView=token;
 $('#alertCount').textContent=list.length+'건';
 host.innerHTML=list.length?list.map((o,i)=>'<div class="notice '+(min>=o.when?'due':'')+'"><div class="spread"><strong>'+letter(o.r)+'</strong><b>'+fmt(o.when)+'</b></div><div class="noticeMsg">'+alertText(o)+'</div><div class="spread"><small>'+(o.m===o.when?alarmKind[o.x.kind]:'다시 알림')+(min>=o.when?' · 확인 필요':'')+'</small><button data-notice="'+i+'">'+(min>=o.when?'확인하기':'상세 보기')+'</button></div></div>').join(''):'<div class="empty">남은 알림이 없어요.<br><small>학생 이름을 눌러 알림을 추가하세요.</small></div>';
 host.querySelectorAll('[data-notice]').forEach(b=>b.onclick=()=>popAlarm(list[+b.dataset.notice]));
 $('#testBell').onclick=()=>popAlarm(null,true)
 }
 const jump=$('#jumpAlerts');
 if(jump){jump.textContent='오늘 알림 '+list.length+'건'+(day===d?'':' · '+md(d));jump.classList.toggle('urgent',count>0)}
 if(pop.open&&alertVisible&&!list.some(a=>a.key===alertVisible.key))pop.close();
 if(pop.open||document.hidden||modal.open||saving)return;
 const active=list.find(o=>min>=o.when&&!popped.has(key()+o.key+'-'+o.when));
 if(active){
 popped.add(key()+active.key+'-'+active.when);popAlarm(active)
 }
}
function initBells(){lastDate=now();
 const p=$('#alertPopup');
 p.addEventListener('click',e=>{
 const a=e.target.closest('[data-resolve]');if(!a)return;
 const item=alertVisible;p.close();alertVisible=null;
 if(item&&a.dataset.resolve!=='test')handleAlarm(item,a.dataset.resolve);
 setTimeout(()=>drawAlarms(true),150)
 });
 $('#jumpAlerts').onclick=()=>{
 if(monthly||weeklyMode){globalThis.weeklyMode=false;monthly=false;render()}
 $('#alertPanel')?.scrollIntoView({block:'start',behavior:'smooth'})
 };
 document.addEventListener('pointerdown',()=>enableAudio(),{once:true});
 function tick(){
 if(document.hidden||!account&&!demo)return;
 if(lastDate!==now()&&!modal.open){if(day===lastDate)day=now();lastDate=now();render()}
 drawAlarms()
 }
 setInterval(tick,4000);
 document.addEventListener('visibilitychange',tick);
 window.addEventListener('storage',e=>{if(demo&&e.key===key()&&!modal.open){load();render()}})
}
