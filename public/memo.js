'use strict';
function calendarDate(y,m,d){
 if(y<1900||y>2200||m<1||m>12||d<1||d>31)return '';
 const k=y+'-'+pad(m)+'-'+pad(d);
 return ymd(date(k))===k?k:''
}
function readDate(token,base,after){
 const a=token.replace(/\s/g,''),today=date(base),yr=today.getUTCFullYear(),mo=today.getUTCMonth()+1;
 const shifts={'그저께':-2,'그제':-2,'어제':-1,'오늘':0,'금일':0,'내일':1,'모레':2};
 if(a in shifts)return shift(base,shifts[a]);
 if(/^[가-힣]+$/.test(a)){
 const w=week.indexOf(a.replace(/^(이번주|다음주|담주|지난주)/,'')[0]);
 const start=shift(base,-((wd(base)+6)%7));
 if(/^(다음주|담주|이번주|지난주)/.test(a))return shift(start,(w+6)%7+(a.startsWith('이번')?0:a.startsWith('지난')?-7:7));
 const ref=after&&after>base?after:base;
 return nextDay(ref,w)
 }
 const parts=a.match(/\d+/g)?.map(Number)||[];
 if(parts.length===3)return calendarDate(...parts);
 const ref=after||base;
 let y=+ref.slice(0,4),m=+ref.slice(5,7),d=parts.at(-1);
 if(parts.length===2){
 m=parts[0];if(after&&m<+ref.slice(5,7)&&+ref.slice(5,7)===12&&m===1)y++;
 }else if(after&&d<+ref.slice(8)&&calendarDate(y,m,d)<base){m++;if(m>12){y++;m=1}}
 return calendarDate(y,m,d)
}
const memoHourWords=['한','두','세','네','다섯','여섯','일곱','여덟','아홉','열','열한','열두'];
const numericMemoHour=token=>token.replace(/(열한|열두|아홉|여덟|일곱|여섯|다섯|한|두|세|네|열)\s*시/,(_,v)=>(memoHourWords.indexOf(v)+1)+'시');
function readHour(token){
 const s=numericMemoHour(token).replace(/\s/g,'');
 const a=s.match(/^(오전|오후|아침|낮|저녁|밤|AM|PM)?(\d{1,2})(?:시(?:(\d{1,2})분?|반)?|:(\d{1,2}))$/i);
 if(!a)return null;
 let h=+a[2],m=s.endsWith('반')?30:+(a[3]||a[4]||0);
 const ap=a[1]?.toUpperCase();
 if(h>23||m>59||ap&&(!h||h>12))return null;
 if(ap)h=h%12+(['오전','아침','AM'].includes(ap)?0:12);
 else if(h>0&&h<=9)h+=12;
 return h*60+m
}
function memoSubjectKey(s){return s.replace(/\s/g,'').toLowerCase()}
function memoSubjectPairs(){
 const labels=typeof subjects==='undefined'?['영어','수학','리드인','기타']:subjects;
 const removed=typeof account==='undefined'||typeof demo!=='undefined'&&demo?[]:account?.removedSubjects||[];
 const pairs=new Map();
 labels.forEach((name,sub)=>{if(name&&!removed.includes(sub))pairs.set(memoSubjectKey(name),sub)});
 if(pairs.get('영어')===0){
  if(!pairs.has('영어랩실'))pairs.set('영어랩실',0);
  if(!pairs.has('랩실'))pairs.set('랩실',0)
 }
 if(pairs.get('리드인')===2&&!pairs.has('국어'))pairs.set('국어',2);
 return [...pairs].sort(([a],[b])=>b.length-a.length)
}
function memoCourseMatch(text,template){
 const pairs=memoSubjectPairs();
 const pattern=pairs.map(([name])=>Array.from(name,ch=>/[a-z0-9가-힣]/i.test(ch)?ch:'\\'+ch).join('\\s*')).join('|')||'(?!)';
 const m=text.match(new RegExp(template.source.replace('SUBJECT',()=>pattern),'i'));
 if(m&&m[2])m[2]=new Map(pairs).get(memoSubjectKey(m[2]));
 return m
}
function memoSubjectMatches(text,names){
 let words=text.toLowerCase();
 for(const n of names)words=words.replace(memoSubjectKey(n),' ');
 const found=new Set();
 for(const [key,sub] of memoSubjectPairs()){
  if(!words.includes(key))continue;
  if(key.length===1&&!text.split(/\s+/).some(word=>memoSubjectKey(word)===key))continue;
  found.add(sub);words=words.replaceAll(key,' ')
 }
 return [...found]
}
function memoExampleSubject(){
 if(typeof subjects==='undefined')return '리드인';
 return subjects[typeof selectedSub==='undefined'?-1:selectedSub]||subjects.find((name,i)=>name&&(typeof allowSubject!=='function'||allowSubject(i)))||'리드인'
}
function readMemo(raw,base=now()){
 const s=raw.normalize('NFKC').trim().replace(/(\d\s*일?|오늘|내일|어제)\s*\([월화수목금토일](?:요일)?\)/g,'$1'),compact=s.replace(/\s+/g,'');
 const allNames=[...new Set(db.map(r=>r.name))];
 let names=allNames.filter(n=>compact.includes(n.replace(/\s/g,'')));
 names=names.filter(n=>!names.some(o=>o!==n&&o.includes(n)));
 const subjectsGiven=memoSubjectMatches(compact,names);
 let problem='';
 const abs=/결석|못\s*(?:와|오|옴|감|가요|갑니다)|빠짐|불참|못\s*나와/.test(s);
 let hasMake=/보강|보충/.test(compact);
 if(!abs&&!hasMake)problem='결석이나 보강 내용을 한 건씩 적어 주세요.';
 if(/취소|철회|불필요|하지\s*말|안\s*(?:결석|보강)|(?:결석|보강)\s*(?:하지|필요\s*없)|아니|아님|안\s*(?:함|해|합니다)|없[다음어요]|하지\s*않|보강\s*(?:끝|완료)|(?:보강|결석)\s*(?:안|X)|결석하지|출석함|노쇼|미확정|[?？]/i.test(s))problem='취소·완료·미확정 메모는 자동 반영하지 않아요. 원래 수업이나 보강 전광판에서 확인해 주세요.';
 if(names.length>1||subjectsGiven.length>1)problem='학생 한 명과 한 과목씩 입력해 주세요.';
 if(subjectsGiven.length===1&&selectedSub>=0&&selectedSub!==subjectsGiven[0])problem='선택한 과목과 메모의 과목이 달라요. 과목을 바꾼 후 다시 읽어 주세요.';
 if(names.length===1&&!db.some(r=>selected(r)&&r.name===names[0]))problem='선택한 과목에 해당 학생이 없어요.';
 const matches=Array.from(s.matchAll(/(?:\d{4}\s*[년./-]\s*)?\d{1,2}\s*[월./-]\s*\d{1,2}\s*일?|\d{1,2}\s*일|그저께|그제|어제|오늘|금일|내일|모레|(?:이번\s*주|지난\s*주|다음\s*주|담주)?\s*[월화수목금토일]요일|(?:이번\s*주|지난\s*주|다음\s*주|담주)\s*[월화수목금토일](?=[\s,]|$)|(?:^|[\s,])([월화수목금토일])(?=\s*(?:오전|오후|\d+[:시]|보강|결석|$))/g));
 const dt=matches.map(m=>m[0].trim());
 const timeMatches=[...s.matchAll(/(?:오전|오후|아침|낮|저녁|밤|AM|PM)?\s*(?:\d{1,2}\s*(?:시\s*(?:반|\d{1,2}\s*분?)?|:\s*\d{1,2})|(?:열한|열두|열|아홉|여덟|일곱|여섯|다섯|네|세|두|한)\s*시(?:\s*(?:반|\d{1,2}\s*분))?)/gi)];
 const tms=timeMatches.map(m=>numericMemoHour(m[0].trim()));
 const absAt=s.search(/결석|못\s*(?:와|오|옴|감|가요|갑니다)|빠짐|불참|못\s*나와/),makeAt=s.search(/보강|보충/);
 if(!hasMake&&abs&&dt.length===2&&timeMatches.length===1&&absAt>=0&&absAt<matches[1].index&&timeMatches[0].index>=matches[1].index+matches[1][0].length)hasMake=true;
 if((compact.match(/결석/g)||[]).length>1&&(hasMake||dt.length!==1))problem='여러 결석은 한 건씩 나누어 적어 주세요.';
 if(dt.length>2||tms.length>1||(!hasMake&&dt.length>1))problem='한 번에 결석일 한 개와 보강 일시 한 개만 입력해 주세요.';
 if(tms.length&&readHour(tms[0])===null)problem='시각을 확인해 주세요. 예) 오후 3시 50분';
 let from='',to='';
 if(dt.length>=2){
 const reversed=makeAt>=0&&makeAt<absAt&&abs&&hasMake;
 from=readDate(dt[reversed?1:0],base);to=readDate(dt[reversed?0:1],base,from);
 }else if(dt.length===1){
 const isMake=hasMake&&(!abs||matches[0].index>s.search(/결석|못\s*오|못\s*와|빠짐|불참/)&&s.search(/결석|못\s*오|못\s*와|빠짐|불참/)<s.search(/보강|보충/));
 if(isMake)to=readDate(dt[0],base);else from=readDate(dt[0],base)
 }
 if(dt.length&&(!from&&!to||dt.length===2&&(!from||!to)))problem='달력에 없는 날짜예요. 월과 일을 확인해 주세요.';
 const h=tms.length?readHour(tms[0]):null;
 const name=names[0]||'',sub=subjectsGiven[0]??selectedSub;
 if(!abs&&name&&!from){
 const waits=pending().filter(({r})=>selected(r)&&r.name===name&&(sub<0||sub===r.sub));
 if(waits.length===1)from=waits[0].d
 }
 return {problem,name,from,to,abs,hasMake,h,sub,assumed:!!tms.length&&!/오전|오후|아침|저녁|낮|밤|AM|PM/i.test(tms[0])&&parseInt(tms[0])>0&&parseInt(tms[0])<=9}
}
function readScheduleMemo(raw){
 const line=raw.normalize('NFKC').trim().replace(/(?:바꿔\s*(?:주세요|줘)|바꾸기|바꿉니다)[.!]?$/,'변경');
 const m=memoCourseMatch(line,/^(.+?)\s+(?:(SUBJECT)\s+)?(.+?)\s*변경(?:해\s*주세요|합니다)?[.!]?$/);
 if(!m||/보강|결석/.test(m[3]))return null;
 if(!/수업|개별\s*일정/.test(m[3])){
  const short=m[3].match(/^([월화수목금토일요일 ,·/]+?)\s*(?:으)?로$/);
  if(!short)return null;
  m[3]='수업을 '+short[1]+'으로'
 }
 const [,name,course,body]=m,sub=course??null;
 const vid=body.match(/^([월화수목금토일])(?:요일)?\s*개별\s*일정(?:을)?\s*([월화수목금토일])(?:요일)?\s*(.*?)\s*(?:으)?로$/);
 const bad={problem:'예시처럼 요일을 적어 주세요. 개별 일정을 옮길 때는 기존 요일과 새 요일, 시작 시간을 적어 주세요.'};
 if(vid){
  if(typeof featureOn==='function'&&!featureOn('video'))return {problem:'개별 일정은 학원 관리에서 켠 뒤에 변경할 수 있어요.'};
  const time=readHour(vid[3]);
  if(time===null)return bad;
  return {kind:'video',name,sub,origin:week.indexOf(vid[1]),target:week.indexOf(vid[2]),time,assumed:/^0?[1-9](?!\d)/.test(numericMemoHour(vid[3]))}
 }
 const simple=body.match(/^(?:정규\s*)?수업(?:을)?\s*([월화수목금토일요일 ,·/]+?)\s*(?:으)?로$/);
 const timed=body.match(/^([월화수목금토일요일 ,·/]+)\s*(.+?)\s*수업(?:으로|을)?$/)||body.match(/^(?:정규\s*)?수업(?:을)?\s*([월화수목금토일요일 ,·/]+)\s*(.+?)\s*(?:으)?로$/);
 const reg=simple||timed;
 if(!reg)return {problem:'정규 수업은 “김예시 화목금 오후 5시 수업 변경”, 개별 일정은 “김예시 월요일 개별 일정을 금요일 5시로 변경”처럼 적어 주세요.'};
 const d=reg[1].replaceAll('요일','').replace(/[,·/\s]/g,'');
 if(!/^[월화수목금토일]{1,7}$/.test(d)||new Set(d).size!==d.length)return bad;
 const time=simple?null:readHour(reg[2]);
 if(!simple&&time===null)return {problem:'등원 시간을 확인해 주세요. 예) 오후 5시 또는 17:00'};
 return {kind:'week',name,sub,days:weekOrder.filter(w=>d.includes(week[w])),...(time===null?{}:{time,assumed:/^0?[1-9](?!\d)/.test(numericMemoHour(reg[2]))})}
}
function openScheduleMemo(p,out,submit,raw,context){
 if(!account||demo)return error('시간표 변경을 저장하려면 실제 출석부에 로그인해 주세요.');
 if(p.sub!==null&&(selectedSub>=0&&selectedSub!==p.sub||!allowSubject(p.sub)))return error('메모의 과목과 현재 선택한 담당 과목을 확인해 주세요.');
 const base=now(),candidates=db.filter(r=>selected(r)&&allowSubject(r.sub)&&(p.sub===null||p.sub===r.sub)&&r.name===p.name&&(!context||videoEnrollmentKey(r)===videoEnrollmentKey(context))&&!r.withdrawn&&(!r.end||r.end>base)&&(p.kind==='video'||!r.once));
 const options=[...new Map(candidates.map(r=>[JSON.stringify([r.sub,anchor(r),r.studentKey]),r])).values()];
 if(!options.length){
  memoAskStudent(p,raw,out);return
 }
 const from=p.kind==='video'?nextDay(base,p.origin):base,to=p.kind==='video'?nextDay(from,p.target):'',allTime=p.kind==='week'&&p.time!==undefined;
 out.innerHTML='<hr><label for="memoSchedStudent">변경할 학생 · 과목</label><select id="memoSchedStudent">'+
  (options.length>1?'<option value="">선택해 주세요</option>':'')+options.map(r=>'<option value="'+r.id+'">'+esc(studentName(r))+' · '+subjects[r.sub]+' · '+esc(groupDetail(siblings(r,base)))+'</option>').join('')+
  '</select><div class="memoFields"><div><label for="memoSchedFrom">'+(p.kind==='week'?'적용 시작일':'기존 개별 일정 날짜')+'</label><input type="date" id="memoSchedFrom" min="'+base+'" value="'+from+'"></div>'+
  (p.kind==='video'?'<div><label for="memoSchedTo">새 개별 일정 날짜</label><input type="date" id="memoSchedTo" min="'+base+'" value="'+to+'"></div>':
   '<div><label for="memoSchedTime">'+(allTime?'선택한 요일 모두의 등원 시간':'새 요일 등원 시간 (선택)')+'</label><input type="time" id="memoSchedTime"'+(allTime?' value="'+clock(p.time)+'" required':'')+'></div>')+'</div>'+
  (p.kind==='video'?'<label for="memoSchedScope">변경 범위</label><select id="memoSchedScope"><option value="">선택해 주세요</option><option value="once">이번 한 번만</option><option value="repeat">이 날짜부터 매주</option></select><p>새 시작 시간 '+fmt(p.time)+(p.assumed?' · 오전·오후 표시가 없어 오후로 읽었어요.':'')+' · 등원 수업은 유지돼요. 개별 일정 날짜를 옮기면 기존 날짜의 개별 일정 출결은 해제돼요. 반복 변경 시 취소한 회차는 새 요일에도 제외해요.</p>':
   '<p>매주 '+p.days.map(w=>week[w]).join('·')+'요일로 변경해요. '+(allTime?'선택한 요일 모두에 같은 등원 시간을 적용해요.'+(p.assumed?' 오전·오후 표시가 없어 오후로 읽었어요.':''):'기존 요일의 시간은 유지해요.')+' 과거 출결과 보강 기록은 바꾸지 않아요.</p>')+
  (p.kind==='week'?'<div id="memoTextWeekRooms" hidden></div>':'')+
  '<button type="button" class="outline" id="memoSchedPreview">변경 내용 확인</button><div id="memoSchedReview" aria-live="polite"></div>';
 const button=$('#memoSchedPreview'),review=$('#memoSchedReview');
 let pending=null,version=0;
 function clear(){version++;pending=null;submit.hidden=true;submit.disabled=true;review.textContent='';error('')}
 function roomFields(){
  if(p.kind!=='week'||typeof classrooms==='undefined')return;
  const r=options.find(x=>x.id===Number($('#memoSchedStudent').value)),from=$('#memoSchedFrom').value;
  const rows=r&&from?enrollmentRows(r).filter(x=>!x.once&&!x.withdrawn&&valid(x,nextDay(from,x.w))):[];
  classrooms.registrationFields($('#memoTextWeekRooms'),r?.sub,r&&from?p.days.filter(w=>!rows.some(x=>x.w===w)).map(w=>({w,start:nextDay(from,w)})):[]);
 }
 out.oninput=out.onchange=e=>{clear();if(e.target.id==='memoSchedStudent'||e.target.id==='memoSchedFrom')roomFields()};
 roomFields();
 async function preview(){
  clear();
  const id=Number($('#memoSchedStudent').value),from=$('#memoSchedFrom').value;
  if(!id||!from)return error('학생·과목과 날짜를 선택해 주세요.');
  const scope=$('#memoSchedScope')?.value,to=$('#memoSchedTo')?.value,time=$('#memoSchedTime')?.value;
  if(p.kind==='video'&&(!scope||!to))return error('새 개별 일정 날짜와 변경 범위를 선택해 주세요.');
  if(p.kind==='video'&&(wd(from)!==p.origin||wd(to)!==p.target))return error('메모에 적은 기존 요일과 새 요일에 해당하는 날짜를 선택해 주세요.');
  if(allTime&&!time)return error('선택한 요일의 등원 시간을 입력해 주세요.');
  const roomChoices=p.kind==='week'&&typeof classrooms!=='undefined'?classrooms.registrationChoices($('#memoTextWeekRooms')):undefined;
  if(roomChoices===null)return error('새 요일의 교실을 선택해 주세요.');
  const change=p.kind==='video'?{kind:p.kind,from,to,time:p.time,repeat:scope==='repeat'}:
   {kind:p.kind,from,days:p.days,...(time?{time:parseTime(time)}:{}),...(allTime?{allTime:true}:{}),...(roomChoices!==undefined?{roomChoices}:{})};
  const req={id,rev:account.rev,change};
  button.disabled=true;const epoch=cycle,revision=version;
  try{
   const {plan,rev}=await rpc('memoSchedule',{...req,confirm:false});
   if(revision!==version||epoch!==cycle||!button.isConnected||$('#memoRaw').value.trim()!==raw)return;
   const detail=plan.kind==='video'?
    '<p>'+esc(md(plan.from)+' '+fmt(plan.beforeTime)+' → '+md(plan.to)+' '+fmt(plan.afterTime)+' · '+(plan.repeat?'이 날짜부터 매주'+(plan.until?' · '+md(plan.until)+' 전까지':''):'이번 한 번만'))+'</p>':
    '<div class="changePreview">'+weeklyChangeSummary(plan.from,plan.before,plan.after)+'</div>';
   review.innerHTML='<div class="memoConfirm"><b>'+esc(plan.name+(plan.tag?' · '+plan.tag:''))+' · '+subjects[plan.sub]+'</b>'+detail+'</div>';
   pending={...req,rev};submit.textContent='확인하고 변경 저장';submit.hidden=false;submit.disabled=false;
   review.scrollIntoView({block:'nearest',behavior:'smooth'})
  }catch(e){
   if(revision===version&&button.isConnected){if(e.status===409){modal.close();toast(e.message);refreshShared(true)}else error(e.message)}
  }finally{button.disabled=false}
 }
 button.onclick=preview;
 out.scrollIntoView({block:'start',behavior:'smooth'});
 if(p.kind==='week'&&options.length===1&&!$('#memoTextWeekRooms')?.querySelector('select'))preview();
 return ()=>{
  if(pending&&$('#memoRaw').value.trim()===raw)return saveMemoSchedule(pending)
 }
}
async function saveMemoSchedule(pending){
  if(!account||saving||demo)return;
  if(!online){error('연결을 확인한 뒤 다시 시도해 주세요.');refreshShared();return}
  cycle++;lockBook(true);
  try{
   receive(await rpc('memoSchedule',{...pending,confirm:true}));historyList=[];
   if(!(typeof memoNav!=='undefined'&&memoNav.saved(pending.id)))modal.close();render();toast('시간표 변경을 저장했어요.')
  }catch(e){
   if(e.status===409){modal.close();toast(e.message);try{receive(await rpc('read'));render()}catch(err){accountError(err)}}
   else if(e.status===401)accountError(e);
   else error(e.message)
  }finally{lockBook(false)}
}
function memoTabs(writing){
 return '<div class="memoTabs" role="group" aria-label="메모 방식"><button type="button" id="memoChoose" aria-pressed="'+!writing+'">버튼으로 선택</button><button type="button" id="memoWrite" aria-pressed="'+writing+'">직접 입력</button></div>'
}
function memoExamples(){
 const course=memoExampleSubject(),sample='김예시 ';
 const guides=[
  ['결석',sample+'오늘 결석'],
  ['보강 예약',sample+'오늘 결석 금요일 5시 보강'],
  ['보강 변경',sample+'12월 14일 결석 21일 5시 보강'],
  ['신규 등록',sample+course+' 신규 월수금 2시'],
  ['요일 변경',sample+'화목금으로 변경']
 ];
 return '<details class="memoGuide"><summary>짧은 입력 예시</summary><dl>'+guides.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl></details>'
}
function readNewMemo(raw){
 const text=raw.normalize('NFKC').trim(),invalid={problem:'이름, 과목, 요일과 시작 시간을 확인해 주세요. 예) 김예시 '+memoExampleSubject()+' 신규 월화목 오후 세시'};
 const m=memoCourseMatch(text,/^([가-힣A-Za-z][가-힣A-Za-z ·.'’-]{0,19}?)\s+(SUBJECT)\s+신규\s+([월화수목금토일요일,·/ \t]+?)\s+((?:(?:오전|오후|아침|낮|저녁|밤|AM|PM)\s*)?(?:\d{1,2}\s*(?:시\s*(?:반|\d{1,2}\s*분)?|:\s*\d{2})|(?:열한|열두|열|아홉|여덟|일곱|여섯|다섯|네|세|두|한)\s*시(?:\s*(?:반|\d{1,2}\s*분))?))$/i);
 if(!m)return invalid;
 const dayText=m[3].replaceAll('요일','').replace(/[,·/\s]/g,'');
 if(!/^[월화수목금토일]{1,7}$/.test(dayText)||new Set(dayText).size!==dayText.length)return invalid;
 const days=weekOrder.filter(w=>dayText.includes(week[w]));
 const sub=m[2];
 const time=numericMemoHour(m[4]);
 const start=readHour(time);
 if(start===null)return invalid;
 const assumed=!/^(오전|오후|아침|낮|저녁|밤|AM|PM)/i.test(time)&&/^0?[1-9](?!\d)/.test(time);
 return {name:m[1].trim(),sub,days,start,assumed}
}
function newMemoAllowed(){return demo||['director','teacher'].includes(account?.role)}
function newMemoPlan(p,base,length){
 if(!Number.isInteger(length)||length<1||length>720||p.start+length>1440)return null;
 const cutoff=koreanMinutes();
 return p.days.map(w=>({day:enrollmentStart(w,p.start,base,cutoff),w})).sort((a,b)=>a.day.localeCompare(b.day))
}
function bookingIssue(r,from,to,t,minutes=null,adding=false){
 if(!r||(!valid(r,from)&&!(r.withdrawn&&r.marks[from]==='x')))return '결석일에 등록된 정규 수업을 선택하세요.';
 if(!to||t===null)return '보강 날짜와 시간을 확인해 주세요.';
 if(typeof bookStart==='function'&&to<bookStart())return '보관 기간 안의 날짜를 골라 주세요.';
 if(r.provisional)return '먼저 출석부에서 이 학생의 수업 시간을 확인하세요.';
 const limit=settings[r.sub],len=minutes??duration(r),k=adding?null:booking(r,from);
 if(adding&&bookings.some(b=>b.id===r.id&&b.from===from&&b.date===to))return '이 결석분의 보강이 있는 날짜예요. 다른 날을 골라 주세요.';
 const issue=typeof makeupScheduleIssue==='function'&&makeupScheduleIssue(r,to,t,len);
 if(issue)return issue;
 if(t<limit.open||t+len>limit.close)return '보강 가능 시간은 '+clock(limit.open)+'~'+clock(limit.close)+'예요. 수업 '+len+'분이 모두 들어가야 해요.';
 const reg=(typeof allRows==='function'?rows(to):db).filter(x=>valid(x,to)&&!(x===r&&to===from)&&!['x','o','n'].includes(x.marks[to]));
 if(limit.limit&&reg.some(x=>x.provisional&&(x.sub===r.sub||x.unknown)))return '교실에 시간이 미확정인 수업이 있어요. 먼저 확인해 주세요.';
 if(reg.some(x=>sameLearner(x,r)&&x.provisional))return '학생의 다른 수업 시간이 미확정이에요.';
 const seats=reg.map(x=>({name:x.name,sub:x.sub,start:at(x,to),length:duration(x),learner:x})).concat(bookings.filter(x=>x!==k&&x.date===to).map(x=>({...x,learner:db.find(y=>y.id===x.id)})));
 if(seats.some(x=>sameLearner(x.learner,r)&&x.start<t+len&&t<x.start+x.length))return '이 학생의 다른 수업 또는 보강과 겹쳐요.';
 if(limit.limit&&peak(seats.filter(x=>x.sub===r.sub),t,t+len)>=limit.limit)return '보강 시간 중 정원이 차는 구간이 있어요.';
 return ''
}
function memoForm(context=null,ref=day,draft=''){
 const names=[...new Set(db.filter(selected).map(x=>x.name))].sort((a,b)=>a.localeCompare(b,'ko'));
 const example=visibleRows(now()).find(r=>!r.camp&&!r.marks[now()]&&!r.provisional)?.name||names[0]||'학생이름';
 const log=db.filter(selected).flatMap(r=>Object.entries(r.memoLog||{}).map(([d,a])=>({r,d,...a}))).sort((a,b)=>b.ts-a.ts).slice(0,10);
 const canEnroll=newMemoAllowed();
 const history=log.length?'<details class="past"><summary>최근 반영한 메모</summary>'+log.map(a=>'<div><small>'+md(a.d)+' · '+subjects[a.r.sub]+' · '+esc(a.r.name)+'</small><p>'+esc(a.raw)+'</p></div>').join('')+'</details>':'';
 show('출석부 메모장',memoTabs(true)+
  '<label for="memoRaw">'+(selectedSub<0?'전체 과목':subjects[selectedSub])+' · 오늘 '+md(now())+'</label>'+
  '<textarea id="memoRaw" rows="2" maxlength="350" autocomplete="off" placeholder="예) '+esc(example)+' 오늘 결석"></textarea>'+
  '<div class="memoLine"><small>저장 전에 확인할 수 있어요.</small><button class="outline" id="decode" type="button">메모 읽기</button></div>'+
  '<div id="decoded" aria-live="polite"></div>'+memoExamples()+history,applyMemo,'확인하고 출석부에 반영');
 const input=$('#memoRaw'),submit=modal.querySelector('[type=submit]'),out=$('#decoded');
 if($('#memoChoose'))$('#memoChoose').onclick=()=>memoHome(context,ref,input.value);
 if(draft)input.value=draft;
 else if(context)input.value=context.name+' '+subjects[context.sub]+' ';
 if(typeof memoNav!=='undefined')memoNav.refill();
 const sameContext=name=>context&&context.name===name?context:null;
 const assist=(raw,message)=>memoAssist(raw,message,out,context,ref);
 let parsed=null,review='',warn='',ran=null,newEntry=null,choosing=false,makeupNow=false,scheduleSave=null;
 function reset(){
  out.innerHTML='';out.oninput=out.onchange=null;scheduleSave=null;submit.hidden=true;submit.disabled=true;submit.textContent='확인하고 출석부에 반영';
  parsed=null;review='';ran=null;newEntry=null;choosing=false;makeupNow=false;error('')
 }
 const isNew=raw=>/\s신규(?:\s|$)/.test(raw);
 reset();input.oninput=()=>{
  reset();
  const raw=input.value.trim();
  if(!raw)return;
  if(isNew(raw)){
   if(canEnroll){const p=readNewMemo(raw);if(!p.problem)previewNew(p)}
   return
  }
  if(readScheduleMemo(raw))return;
  const p=readMemo(raw);
  if(!p.problem&&p.name&&p.from&&(p.hasMake?p.to&&p.h!==null:p.abs))openMemoPreview(p)
 };
 modal.scrollTop=0;input.focus();
 if(draft)input.oninput();
 $('#decode').onclick=()=>{
  reset();const raw=input.value.trim();
  if(!raw)return error('메모를 먼저 적어 주세요.');
  if(isNew(raw)){
   if(!canEnroll)return error('학생을 등록하려면 출석부에 로그인해 주세요.');
   const p=readNewMemo(raw);return p.problem?assist(raw,p.problem):previewNew(p)
  }
  const schedule=readScheduleMemo(raw);
  if(schedule){if(schedule.problem||demo)return assist(raw,schedule.problem||'시간표를 선택해 주세요.');scheduleSave=openScheduleMemo(schedule,out,submit,raw,sameContext(schedule.name));return}
  const p=readMemo(raw);
  if(p.problem)return assist(raw,p.problem);
  if(!names.length)return error('선택한 과목에 학생을 먼저 등록해 주세요.');
  openMemoPreview(p,true)
 };
 function openMemoPreview(p,scroll=false){
 parsed=p;choosing=p.abs&&!p.hasMake;makeupNow=p.hasMake;
 const options=names.map(n=>'<option value="'+esc(n)+'">'+esc(n)+'</option>').join('');
 out.innerHTML='<details class="memoEdit" id="memoEdit" open><summary>학생 · 결석일 선택</summary><div class="memoFields"><div><label for="memoName">학생</label><select id="memoName"><option value="">학생 선택</option>'+options+'</select></div><div><label for="absence">결석일</label><input id="absence" type="date"></div></div><label for="lesson">결석 수업</label><select id="lesson"></select></details><div id="confirmText"></div><div id="memoDecision" hidden><p><b>보강 일정을 지금 잡을까요?</b></p><div class="memoLine"><button class="primary" id="memoBookNow" type="button">지금 보강 잡기</button><button class="outline" id="memoSaveAbsence" type="button">결석만 저장</button></div><small>결석만 저장하면 나중에 보강 전광판에서 날짜를 잡을 수 있어요.</small></div><div id="makeupFields" hidden><div id="memoMinutes"></div><div class="memoFields"><div><label for="makeDate">보강일</label><input id="makeDate" type="date"></div><div><label for="makeTime">시작 시간</label><input type="time" id="makeTime"></div></div><button class="softlink" id="memoBackToChoice" type="button" hidden>보강 일정은 나중에 정하기</button></div><div id="memoWarning"></div>';
 $('#memoName').value=parsed.name;$('#absence').value=parsed.from;$('#makeDate').value=parsed.to;$('#makeTime').value=parsed.h===null?'':clock(parsed.h);
 $('#memoName').onchange=refreshLessons;$('#absence').onchange=refreshLessons;
 for(const sel of ['#lesson','#makeDate','#makeTime'])$(sel).onchange=previewMemo;
 $('#makeTime').oninput=()=>{parsed.assumed=false;previewMemo()};
 $('#memoBookNow').onclick=()=>{makeupNow=true;previewMemo();$('#makeDate').focus()};
 $('#memoSaveAbsence').onclick=applyMemo;
 $('#memoBackToChoice').onclick=()=>{makeupNow=false;previewMemo();$('#memoSaveAbsence').focus()};
 refreshLessons();
 if($('#memoEdit')&&$('#lesson').value&&parsed.from&&parsed.name){
  $('#memoEdit').open=false;
  $('#memoEdit').querySelector('summary').textContent='학생 · 결석일 수정'
 }
 if(scroll&&modal.scrollHeight>modal.clientHeight)modal.scrollTop+=out.getBoundingClientRect().top-modal.getBoundingClientRect().top-16;
 }
 function previewNew(p){
  if(!demo&&account?.role==='teacher'&&!allowSubject(p.sub))return error('담당 과목에만 새 학생을 등록할 수 있어요.');
  const base=now(),length=settings[p.sub].duration,plan=newMemoPlan(p,base,length);
  if(!plan)return error('과목의 기본 수업 시간으로는 자정을 넘겨요. 시간을 확인해 주세요.');
  const matches=studentGroups(p.name,true,true);
  newEntry={p,base,length,plan,raw:input.value,matchKey:matches.map(g=>g.rows[0].id).join(',')};
  out.innerHTML='<div class="memoConfirm"><b>'+esc(p.name)+' · '+subjects[p.sub]+'</b><div>매주 '+p.days.map(w=>week[w]).join('·')+' '+fmt(p.start)+' · '+length+'분</div><small>첫 수업 '+md(plan[0].day)+(p.assumed?' · 오전·오후 표시가 없어 오후로 읽었어요.':'')+'</small></div>'+
    (matches.length?'<label for="memoEnrollLink">같은 이름의 학생이 있어요. 기존 학생인가요, 동명이인인가요?</label><select id="memoEnrollLink" required><option value="">선택해 주세요</option>'+matches.map(g=>{
     const r=g.rows.find(x=>x.name===p.name);
     return '<option value="'+r.id+'">기존 학생 · '+esc(studentName(r)+' / '+groupDetail(g.rows))+'</option>'
    }).join('')+'<option value="new">동명이인 · 별도 학생 등록</option></select><div id="memoEnrollTagBox" hidden><label for="memoEnrollTag">구분 표시</label><input id="memoEnrollTag" maxlength="16" autocomplete="off" placeholder="예) 초3 또는 별칭"></div>':'');
  if(typeof classrooms!=='undefined'){
   out.insertAdjacentHTML('beforeend','<div id="memoClassrooms"></div>');
   classrooms.registrationFields($('#memoClassrooms'),p.sub,plan)
  }
  submit.textContent='등록';submit.hidden=false;
  function update(){
   const selection=$('#memoEnrollLink'),value=selection?.value,tag=$('#memoEnrollTag'),distinct=value==='new';
   if(tag){$('#memoEnrollTagBox').hidden=!distinct;tag.required=distinct;tag.disabled=!distinct}
   const existing=matches.find(g=>g.rows.some(x=>x.id===Number(value)));
   const already=existing?.rows.some(x=>x.sub===p.sub&&!x.once);
   const used=distinct&&tag.value.trim()&&matches.some(g=>g.rows.some(x=>x.tag===tag.value.trim()));
   error(already?'이미 이 과목을 수강 중이에요. 기존 학생의 정규 요일·시각 변경을 이용해 주세요.':used?'이미 사용 중인 구분 표시예요. 다른 표시를 적어 주세요.':'');
   submit.disabled=!!(selection&&!value||already||distinct&&!tag.value.trim()||used)
  }
  if($('#memoEnrollLink')){$('#memoEnrollLink').onchange=update;$('#memoEnrollTag').oninput=update}
  update()
 }
 function saveNew(){
  if(!newMemoAllowed()||!newEntry||input.value!==newEntry.raw||(!demo&&account?.role==='teacher'&&!allowSubject(newEntry.p.sub)))return error('등록할 메모를 다시 확인해 주세요.');
  const {p,base,length,plan,matchKey}=newEntry,matches=studentGroups(p.name,true,true);
  if(base!==now()||length!==settings[p.sub].duration||JSON.stringify(plan)!==JSON.stringify(newMemoPlan(p,base,length))||matchKey!==matches.map(g=>g.rows[0].id).join(',')){
   previewNew(p);return error('달력이나 명단이 바뀌었어요. 등록 내용을 다시 확인해 주세요.')
  }
  const link=$('#memoEnrollLink')?.value||'',target=db.find(x=>x.id===Number(link)),tag=(target?.tag||$('#memoEnrollTag')?.value.trim()||'').normalize('NFC');
  if(matches.length&&!link||link==='new'&&!tag)return error('기존 학생인지 동명이인인지 확인해 주세요.');
  if(link&&link!=='new'&&!matches.some(g=>g.rows.includes(target)&&!g.rows.some(x=>x.sub===p.sub&&!x.once)))return error('이미 수강 중인 과목이거나 학생 정보가 바뀌었어요.');
  if(link==='new'&&matches.some(g=>g.rows.some(x=>(x.tag||'').normalize('NFC')===tag)))return error('다른 구분 표시를 적어 주세요.');
  let id=(typeof allRows==='function'?allRows():db).reduce((max,r)=>Math.max(max,r.id),0)+1;
  const family='group-'+id,enroll=demo?undefined:{group:family,link:target?.id??null};
  if(enroll&&typeof classrooms!=='undefined'){
   const choices=classrooms.registrationChoices($('#memoClassrooms'));
   if(!choices)return error('요일별로 교실이나 ‘나중에 배정’을 선택해 주세요.');
   enroll.roomChoices=choices
  }
  if(typeof memoNav!=='undefined')memoNav.registration();
  commit(()=>{
   for(const {day:d} of plan){
    const r=createRow(id++,p.name,p.sub,d,p.start);
    Object.assign(r,{family,duration:length,...(tag?{tag}:{}),...(target?.countDay?{countDay:target.countDay}:{}),...(demo&&target?{studentKey:target.studentKey||'demo-'+target.id}:{})});
    if(demo&&target&&!target.studentKey)matches.find(g=>g.rows.includes(target)).rows.forEach(x=>x.studentKey=r.studentKey);
    db.push(r)
   }
   if(selectedSub>=0)selectedSub=p.sub;day=plan[0].day;globalThis.weeklyMode=false;monthly=false;viewTime=p.start
  },p.name+' · '+subjects[p.sub]+' 첫 수업 '+md(plan[0].day)+' '+fmt(p.start),null,false,enroll)
 }
 function refreshLessons(){
 const name=$('#memoName').value,d=$('#absence').value;
 const picked=sameContext(name);
 const fits=x=>x.name===name&&(parsed.sub<0||parsed.sub===x.sub)&&(!picked||videoEnrollmentKey(x)===videoEnrollmentKey(picked));
 const list=d?visibleRows(d).filter(r=>!r.camp&&fits(r)):[];
 const videos=d&&typeof attendanceOn==='function'?attendanceOn(d).filter(o=>o.videoOnly&&fits(o.r)):[];
 $('#lesson').innerHTML='<option value="">'+(!name||!d?'이름과 날짜 확인':list.length||videos.length?'수업 선택':'이날 수업 없음')+'</option>'+list.map(r=>'<option value="'+r.id+'">'+esc(studentName(r))+' · '+subjects[r.sub]+' · '+(r.provisional?'시간 확인 필요':fmt(at(r,d))+' · '+duration(r)+'분')+'</option>').join('');
 if(videos.length)$('#lesson').innerHTML+=videos.map(({r,time})=>'<option value="v'+r.id+'">'+esc(studentName(r))+' · '+subjects[r.sub]+' · 개별 일정 '+fmt(time)+'</option>').join('');
 $('#lesson').value='';
 if(list.length+videos.length===1&&(picked||new Set(db.filter(x=>selected(x)&&!x.withdrawn&&fits(x)).map(registrationKey)).size===1))$('#lesson').value=list.length?String(list[0].id):'v'+videos[0].r.id;
 previewMemo()
 }
 function memoMinuteChoice(r,from,max){
  const box=$('#memoMinutes');
  if(!box||typeof minutePicker!=='function')return max;
  const identity=r.id+'/'+from+'/'+max;
  if(box.dataset.identity!==identity){
   box.dataset.identity=identity;box.innerHTML=max?minutePicker(max,max):'';
   if(max){
    box.querySelector('input').oninput=previewMemo;
    for(const b of box.querySelectorAll('[data-minutes]'))b.onclick=()=>{box.querySelector('input').value=b.dataset.minutes;previewMemo()}
   }
  }
  if(!max)return 0;
  const n=Number(box.querySelector('input').value);
  for(const b of box.querySelectorAll('[data-minutes]'))b.setAttribute('aria-pressed',String(+b.dataset.minutes===n));
  box.querySelector('#mkBalance').textContent=n>0&&n<max?'예약 후 '+(max-n)+'분은 다른 날에 예약할 수 있어요.':'';
  return n
 }
 function inspect(){
 const choice=String($('#lesson').value),videoSelected=choice.startsWith('v');
 const from=$('#absence').value,to=$('#makeDate').value,t=parseTime($('#makeTime').value),r=db.find(o=>o.id===+choice.replace(/^v/,'')),withMake=makeupNow;
 const video=videoSelected&&r&&from&&typeof attendanceOn==='function'&&attendanceOn(from).find(o=>o.videoOnly&&o.r===r);
 const parts=r&&!videoSelected&&typeof splitStatus==='function'&&splitStatus(r,from);
 const prior=r&&!parts&&booking(r,from);
 const total=r?(parts?.total??prior?.length??duration(r)):0;
 const max=parts?.free??total,minutes=withMake&&r&&!videoSelected?memoMinuteChoice(r,from,max):max;
 let fail='',warning='';
 if(!$('#memoName').value)fail='어떤 학생인가요? 이름을 선택해 주세요.';
 else if(!from)fail='어느 날 결석했나요? 날짜를 골라 주세요.';
 else if(r&&typeof closedForLesson==='function'&&closedForLesson(r.sub,from)&&r.marks[from]!=='x')fail='휴원일이에요. 날짜를 확인해 주세요.';
 else if(video&&selected(r)&&r.name===$('#memoName').value){
  if(withMake||!parsed.abs)fail='개별 일정만 있는 날의 보강은 개별 일정표에서 배정해 주세요. 결석만 입력하면 개별 일정 결석을 저장할 수 있어요.';
  else if(video.state==='x')fail='이미 개별 일정 결석으로 표시되어 있어요.';
  else if(video.state==='p')warning='기존 개별 일정 출석을 결석으로 변경합니다.'
 }
 else if(videoSelected||!r||!selected(r)||!valid(r,from)||typeof temporaryLesson==='function'&&temporaryLesson(r,from)?.mode==='skip'||r.name!==$('#memoName').value)fail='해당 날짜의 수업을 확인하세요.';
 else if(!parsed.abs&&r.marks[from]!=='x')fail='보강만 등록할 때는 기존 결석일을 선택하세요.';
 else if(r.marks[from]==='o')fail='이미 보강을 마친 수업이에요.';
 else if(r.marks[from]==='n')fail='보강 없음 처리를 먼저 취소해 주세요.';
 else if(withMake&&!max)fail='남은 보강이 모두 예약되어 있어요. 전체 보강 관리에서 예약을 변경할 수 있어요.';
 else if(withMake&&(!Number.isInteger(minutes)||minutes<1||minutes>max))fail='이번 보강은 1~'+max+'분으로 입력해 주세요.';
 else if(withMake)fail=!to?'보강 날짜를 골라 주세요.':t===null?'보강 시작 시간을 골라 주세요.':bookingIssue(r,from,to,t,minutes,!!parts);
 if(!fail&&r&&!video){
 if(r.marks[from]==='p')warning='기존 출석을 결석으로 변경합니다.';
 if(prior&&withMake){
 if(prior.date===to&&prior.start===t&&minutes===prior.length)fail='이미 같은 보강이 예약되어 있어요.';
 else warning='기존 '+md(prior.date)+' '+fmt(prior.start)+' 보강 예약을 변경합니다.'
 }
 if(!withMake&&r.marks[from]==='x')fail='이미 결석으로 표시되어 있어요.';
 if(!withMake&&!parsed.abs)fail='보강 날짜와 시간을 입력하세요.';
 }
 return {from,to,t,r,withMake,fail,warning,prior,video,minutes,total}
 }
 function previewMemo(){
 const v=inspect(),{from,to,t,r,withMake,fail,warning,video}=v;
 ran=v;review=input.value;warn=warning;
 const waiting=choosing&&!withMake&&!video;
 $('#memoDecision').hidden=!waiting||!r;
 $('#memoBookNow').disabled=!!fail&&!(r?.marks[from]==='x'&&fail==='이미 결석으로 표시되어 있어요.');
 $('#memoSaveAbsence').disabled=!!fail;
 $('#makeupFields').hidden=!withMake||!!video;
 $('#memoBackToChoice').hidden=!choosing;
 $('#makeDate').min=typeof bookStart==='function'&&bookStart()||'1900-01-01';
 submit.hidden=waiting;
 submit.textContent=video?'개별 일정 결석 저장':parsed.abs?'결석과 보강 저장':'보강 예약 저장';
 const label=d=>d.slice(0,4)+'년 '+md(d);
 $('#confirmText').innerHTML=r?'<div class="memoConfirm"><b>'+esc(studentName(r))+' · '+subjects[r.sub]+'</b><div>× '+(video?'개별 일정 결석':'결석')+'　'+label(from)+(video?' '+fmt(video.time):'')+'</div>'+(video?'<small>개별 일정 결석은 등원 보강 전광판에 추가되지 않아요.</small>':'')+(!video&&withMake&&to&&t!==null?'<div>'+(to<from?'결석일 전 보강':'보강')+'　'+label(to)+' '+fmt(t)+' ~ '+(t+v.minutes===1440?'자정':t+v.minutes<1440?fmt(t+v.minutes):'시간 초과')+'</div>':'')+(withMake&&parsed.assumed?'<small>오전·오후 표시가 없어 오후로 읽었어요.</small>':'')+'</div>':'';
 $('#memoWarning').innerHTML=warning?'<label class="choice"><input id="allowChange" type="checkbox">'+esc(warning)+' 동의해요.</label>':'';
 error(fail);submit.disabled=!!fail;
 }
 function applyMemo(){
 if(scheduleSave)return scheduleSave();
 if(newEntry)return saveNew();
 if(!parsed||!ran||!$('#lesson')||review!==input.value)return error('먼저 메모 읽기를 눌러 주세요.');
 const current=inspect(),{from,to,t,r,withMake,fail,warning,prior,video}=current;
 if(fail)return error(fail);
 if(video?.time!==ran.video?.time||warning!==warn||['from','to','t','r','withMake','minutes','total'].some(k=>ran[k]!==current[k])){previewMemo();return error('바뀐 내용을 확인 후 다시 눌러 주세요.')}
 if(warning&&!$('#allowChange')?.checked)return error('기존 기록 변경 여부를 확인하세요.');
 if(typeof memoNav!=='undefined')memoNav.who(r,from);
 if(video)return commit(()=>{
  recordPresence(video,from,'x');
  r.memoLog??={};r.memoLog[from]={raw:input.value.trim(),ts:Date.now()};
  day=from;globalThis.weeklyMode=false;monthly=false;viewTime=video.time
 },studentName(r)+' · '+md(from)+' 개별 일정 결석을 기록했어요.');
 commit(()=>{
 r.marks[from]='x';
 if(withMake){
 if(prior)bookings.splice(bookings.indexOf(prior),1);
 bookings.push({id:r.id,from,date:to,start:t,name:r.name,sub:r.sub,length:current.minutes,
  ...(current.minutes<current.total?{split:{total:current.total,done:false}}:{})})
 }
 r.memoLog??={};r.memoLog[from]={raw:input.value.trim(),ts:Date.now()};
 day=from;globalThis.weeklyMode=false;monthly=false;viewTime=at(r,from)
 },r.name+' · '+md(from)+' 결석'+(withMake?' · '+md(to)+' '+fmt(t)+' 보강 예약':' · 보강 전광판에 추가했어요.'),r.id)
 }
}
