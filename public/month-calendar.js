'use strict';
// A read-only projection of the same dated rows and reservations used in daily attendance.
const monthCalendar=(()=>{
 let mode='all',course=-1,full=false,combined=false,owner='',detailFilter='',filteredDay='';
 const modes=['all','person','week'];
 const caption={p:'출석',x:'결석',b:'보강',empty:'미입력',plan:'예정',closed:'휴원'};
 const titleDate=d=>+d.slice(5,7)+'월 '+ +d.slice(8)+'일 ('+week[wd(d)]+')';
 const chip=(kind,txt)=>'<span class="mcChip mc-'+kind+'">'+txt+'</span>';
 const compact=d=>+d.slice(5,7)+'/'+ +d.slice(8);
 function reset(){
  mode='all';studentSearch='';calendarChoice='';course=-1;full=false;combined=false;detailFilter=''
 }
 function ensure(){
  const k=demo?'sample':account?.stamp||'';
  if(owner!==k){reset();owner=k}
 }
 function bounds(d,n=1){
  const y=+d.slice(0,4),m=+d.slice(5,7)-1;
  const boundary=i=>ymd(new Date(Date.UTC(y,i,Math.min(n,new Date(Date.UTC(y,i+1,0)).getUTCDate()))));
  const i=d<boundary(m)?m-1:m;
  return {from:boundary(i),to:shift(boundary(i+1),-1)}
 }
 function range(a,b){
  const out=[];
  for(let d=a;d<=b;d=shift(d,1))out.push(d);
  return out
 }
 // The four-week target uses the final regular schedule in the period.
 // Dated exceptions (absence, extra lesson, holiday or makeup) cannot change a class's weekly pattern.
 function pattern(rows,from,to){
  const active=periodSchedule(rows,from,to);
  if(!active.length)return {days:[],weekly:0,base:null,slots:[]};
  const days=weekOrder.filter(w=>active.some(({r})=>r.w===w));
  const slots=active.map(({r,d})=>{
   const t=regular(r,d);
   return {w:r.w,time:r.provisional||r.unknown||!Number.isFinite(t)?'미정':clock(t)}
  });
  return {days,weekly:days.length,base:days.length*4,slots}
 }
 function summary(rows,focus){
  const regulars=rows.filter(r=>!r.camp&&!r.once&&!r.withdrawn);
  const n=regulars.find(r=>r.countDay)?.countDay||1;
  const {from,to}=bounds(focus,n),p=pattern(regulars,from,to);
  const partial=!!bookStart()&&from<bookStart();
  let present=0,done=0,absent=0,waived=0,undated=0,changed=false;
  // Each marked regular lesson counts once. A completed makeup credits the original
  // absence, even when its actual booking is shown in a different calendar month.
  for(const r of regulars){
   if((r.end&&r.end>from&&r.end<=to)||(r.start>from&&r.start<=to))changed=true;
   for(let d=nextDay(from,r.w);d<=to;d=shift(d,7)){
    if(!valid(r,d)||temporaryLesson(r,d)?.mode==='skip'||closedForLesson(r.sub,d))continue;
    const mark=r.marks[d];
    if(mark==='p')present++;
    if(['x','o','n'].includes(mark))absent++;
    if(mark==='n')waived++;
    if(mark==='o'){done++;if(!booking(r,d))undated++}
   }
  }
  const base=partial?null:p.base;
  return {...p,n,from,to,partial,base,present,done,absent,waived,undated,changed,
   left:base===null?null:Math.max(0,base-present-done),over:base===null?0:Math.max(0,present+done-base)}
 }
 function projection(roster,sublist,from,to,allCourses=false){
  const usable=roster.filter(r=>allowSubject(r.sub)&&sublist.includes(r.sub));
  const ids=new Map(usable.map(r=>[r.id,r])),byDate=new Map(),links=new Map();
  const videoRows=usable.filter(r=>!r.camp);
  for(const k of bookings){
   const r=ids.get(k.id);
   if(!r||r.sub!==k.sub)continue;
   links.set(k.id+'/'+k.from,k);
   if(k.date<from||k.date>to)continue;
   if(!byDate.has(k.date))byDate.set(k.date,[]);
   byDate.get(k.date).push({r,time:k.start,kind:'b',reservation:k,done:k.split?.done??(r.marks[k.from]==='o')})
  }
  const closures=new Map(sublist.map(sub=>[sub,effectiveLessonClosures(+from.slice(0,4),sub,schoolClosures,schoolHolidayOpenDays)]));
  const keys=new Map(),identity=r=>{
   if(!keys.has(r))keys.set(r,registrationKey(r));
   return keys.get(r)
  };
  return range(from,to).map(d=>{
   const locked=d<bookStart();
   const closed=locked?[]:sublist.flatMap(sub=>{
    const c=closures.get(sub).filter(x=>x.start<=d&&d<=x.end);
    return c.length?[{sub,label:[...new Set(c.map(x=>x.label))].join(' · ')}]:[]
   });
   const unavailable=new Set(closed.map(c=>c.sub));
   const entries=locked?[]:byDate.get(d)||[];
   if(!locked){
    const active=usable.filter(r=>valid(r,d));
    for(const item of attendanceOn(d,active,videoRows,allCourses)){
     const {r,state,time,videoOnly,slots}=item;
     if(unavailable.has(r.sub)&&!state)continue;
     const kind=['o','n'].includes(state)?'x':state||(d>now()?'plan':'empty');
     const videos=[...(slots.get(videoEnrollmentKey(r))?.keys()||[])].sort((x,y)=>x-y);
     entries.push({r,state,time,videoOnly,videos,kind,link:!videoOnly?links.get(r.id+'/'+d):undefined})
    }
   }
   entries.sort((a,b)=>a.time-b.time||a.r.id-b.r.id);
   const sets={p:new Set(),x:new Set(),b:new Set()};
   for(const item of entries)sets[item.kind]?.add(identity(item.r));
   const counts={p:sets.p.size,x:sets.x.size,b:sets.b.size};
   return {d,entries,locked,counts,closed,partial:closed.length>0&&closed.length<sublist.length}
  })
 }
 function heading(p){
  return weekOrder.map(w=>'<span'+(p?.days.includes(w)?' class="mcWeek"':'')+'>'+week[w]+'</span>').join('')
 }
 function grid(days,personal,p){
  const offset=(wd(days[0].d)+6)%7;
  let html='<div class="mcGrid"><div class="mcDow">'+heading(p)+'</div><div class="mcDays">';
  const pads=n=>'<span class="mcBlank" aria-hidden="true"></span>'.repeat(n);
  html+=pads(offset);
  for(const row of days){
   const {d,entries,counts,closed,partial,locked}=row;
   const labels=[];
   for(const k of ['p','x','b']){
    const n=personal?entries.filter(e=>e.kind===k).length:counts[k];
    if(n)labels.push([k,caption[k]+(personal&&n===1?'':' '+n)])
   }
   if(personal){
    for(const k of ['empty','plan'])if(entries.some(x=>x.kind===k))labels.push([k,caption[k]]);
    if(entries.some(x=>x.state==='n'))labels.push(['x','보강 없음']);
    if(entries.some(x=>x.r.camp&&!x.reservation))labels.push(['camp','특강']);
    if(entries.some(x=>x.videoOnly||x.videos?.length))labels.push(['video','개별 일정'])
   }
   if(closed.length)labels.push(['closed',partial?'일부 휴원':'휴원']);
   const name=[titleDate(d),d===now()?'오늘':'',...labels.map(x=>x[1]),locked?'보관 기간 이전':''].filter(Boolean).join(' ');
   html+='<button type="button" class="mcCell" data-mc-date="'+d+'" aria-label="'+esc(name)+'" aria-pressed="'+(day===d)+'" '+(d===now()?'aria-current="date" ':'')+(locked?'disabled':'')+'><span class="mcNum">'+ +d.slice(8)+'</span><span class="mcLabels">'+labels.map(([k,v])=>!personal&&['p','x','b'].includes(k)?chip(k,'<span class="mcLong">'+v+'</span><span class="mcShort">'+caption[k][0]+counts[k]+'</span>'):chip(k,v)).join('')+'</span></button>'
  }
  return html+pads((7-(days.length+offset)%7)%7)+'</div></div>'
 }
 function eventLine(e,d,personal){
  const {r,kind,state,time,reservation:k,videoOnly,videos,link}=e;
  const action=k?'personal-makeup':videoOnly?'personal-video':'personal-regular';
  const when=!Number.isFinite(time)||!k&&!videoOnly&&(r.provisional||r.unknown)?'시간 미정':clock(time);
  const type=k?k.length+'분':videoOnly?'개별 일정':r.camp?'특강 '+(campOf(r)?.title||''):r.once?'1회 수업':'정규';
  const extra=videos?.length&&(!videoOnly||videos.length>1)?' · 개별 일정 '+videos.map(clock).join(' / '):'';
  const status=k?e.done?k.split?'이번 보강 완료':'보강 완료':d<now()?'완료 확인':'보강 예약':kind==='x'&&d>now()?'결석 예정':caption[kind];
  const other=k?k.from:link?.date;
  let relation='';
  const split=typeof splitStatus==='function'&&!videoOnly&&(k?.split||link?.split||r.makeupCredit?.[d])&&splitStatus(r,k?k.from:d);
  if(split&&!k){
   relation='<span class="mcNote">'+(split.left?'남은 보강 '+split.left+'분':'보강 '+split.total+'분 완료')+'</span>'+
    split.parts.map(p=>'<button type="button" class="mcLink" data-mc-date="'+p.date+'">'+compact(p.date)+' · '+p.length+'분 '+(p.split.done?'완료':'예약')+'</button>').join('')
  }else if(other){
   const note=compact(other)+(k?' 결석분'+(split?' · 남은 '+split.left+'분':''):state==='o'?' 보강 완료':' 보강 예약');
   relation=other<bookStart()?'<span class="mcNote">'+note+'</span>':'<button class="mcLink" type="button" data-mc-date="'+other+'" aria-label="'+esc(titleDate(other)+' '+note+' 보기')+'">'+note+'</button>'
  }else if(state==='o')relation='<span class="mcNote">보강 완료 · 날짜 미기록</span>';
  else if(state==='n')relation='<span class="mcNote">보강 없음</span>';
  else if(state==='x'&&!videoOnly)relation='<span class="mcNote">보강 미예약</span>';
  return '<div class="mcEvent"><button type="button" class="mcClass" data-act="'+action+'" data-day="'+d+'" data-id="'+r.id+'"'+(k?' data-from="'+k.from+'"':'')+'><span class="mcTime">'+when+'</span><span class="mcWho">'+(personal?'':esc(studentName(r))+' · ')+esc(subjects[r.sub])+'<small>'+esc(type+extra)+'</small></span>'+chip(kind,status)+'</button>'+relation+'</div>'
 }
 function detail(row,personal){
  const {d,entries,closed,partial}=row;
  const changed=entries.filter(e=>e.kind!=='plan'&&e.kind!=='empty');
  const shown=personal?entries:changed;
  if(!shown.some(e=>e.kind===detailFilter))detailFilter='';
  const list=shown.filter(e=>!detailFilter||e.kind===detailFilter);
  const closures=closed.length?'<p class="mcTip">'+esc(!partial&&new Set(closed.map(x=>x.label)).size===1?closed[0].label+' · 휴원':closed.map(x=>subjects[x.sub]+' 휴원 ('+x.label+')').join(' · '))+'</p>':'';
  const options=['p','x','b'].filter(k=>shown.some(e=>e.kind===k));
  const filters=personal||options.length<2?'':'<div class="mcFilters">'+['',...options].map(k=>'<button type="button" data-mc-filter="'+k+'" aria-pressed="'+(k===detailFilter)+'">'+(caption[k]||'전체')+'</button>').join('')+'</div>';
  const empty=closed.length&&!partial?'':entries.length?'출결 표시와 보강이 없어요. 전체 수업은 하루 출석부에서 볼 수 있어요.':'등록된 수업이 없어요.';
  return '<section id="mcDetail" aria-label="선택한 날짜의 기록"><div class="mcLine"><h3>'+titleDate(d)+'</h3><button type="button" class="mcLink" data-act="open" data-day="'+d+'">하루 출석부 보기</button></div>'+closures+filters+(list.length?list.map(e=>eventLine(e,d,personal)).join(''):empty?'<p class="mcTip">'+empty+'</p>':'')+'</section>'
 }
 function periodLabel({from,to,n}){
  return (from.slice(0,4)===to.slice(0,4)?compact(from)+' ~ '+compact(to):from+' ~ '+to)+' · 매월 '+n+'일 기준'
 }
 function progress(stat){
  const {from,to,n,base,present,done,left,over,absent,waived,undated,partial,changed,days,slots}=stat;
  const metric=(label,num,k)=>'<div class="mcMetric '+k+'"><span>'+label+'</span><strong>'+(num===null?'—':num+'회')+'</strong></div>';
  const times=new Set(slots.map(s=>s.time));
  const display=days.map(w=>week[w]+(times.size>1?' '+[...new Set(slots.filter(s=>s.w===w).map(s=>s.time))].join('/'):'')).join(' · ')+(times.size===1?' '+slots[0].time:'');
  const info=[];
  if(partial)info.push('보관된 기간만 집계해 남은 횟수는 표시하지 않아요.');
  if(changed&&base!==null)info.push('기간 중 등록이나 변경이 있어 마지막 정규 시간표를 기준으로 표시해요.');
  if(over)info.push('월 기준보다 '+over+'회 더 수업했어요.');
  if(waived)info.push('보강 없음 '+waived+'회.');
  if(undated)info.push('보강일 미기록 '+undated+'회 포함.');
  if(n>1)info.push('선택한 날짜가 속한 기간을 표시해요.');
  const dates=periodLabel(stat);
  return '<div class="mcProgress"><div class="mcLine"><strong>월 수업 현황</strong><span>' +dates+'</span></div>'+
   (display?'<div class="mcSchedule">정규 수업 <b>'+display+'</b></div>':'')+
   '<div class="mcMetrics">'+metric('월 기준',base,'')+metric('정규 출석',present,'mcGreen')+metric('보강 완료',done,'mcBlue')+metric('남은 수업',left,'')+'</div>'+
   '<div class="mcNotes"><span>결석 '+absent+'회</span> · 월 기준은 주 횟수 × 4주예요. 보강 완료는 원래 결석한 수업에 한 번만 반영해요.'+(info.length?' '+info.join(' '):'')+'</div></div>'
 }
 function directory(roster){
  const q=rosterSearchKey(studentSearch);
  const groups=new Map();
  for(const r of roster){
   if(r.withdrawn||!allowSubject(r.sub))continue;
   const key=registrationKey(r);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(r)
  }
  const matches=[...groups].filter(([,rows])=>rows.some(r=>selected(r)&&(!q||rosterNameMatches(r,q))))
   .sort((a,b)=>studentName(a[1][0]).localeCompare(studentName(b[1][0]),'ko'));
  // A course change must not silently select an unrelated student of the same name.
  const chosen=calendarChoice?matches.find(([key])=>key===calendarChoice):(q&&matches.length===1?matches[0]:null);
  if(!chosen){
   const options=matches.map(([key,rows])=>{
    const allowed=rows.filter(selected),r=allowed[0];
    const info=[...new Set(allowed.map(r=>r.sub))].map(sub=>{
     const group=allowed.filter(x=>x.sub===sub);
     const times=[...new Set(group.filter(x=>!x.camp&&(!x.end||x.end>first(day))).map(x=>week[x.w]+(x.provisional?' 미정':' '+clock(regular(x,nextDay(x.start>day?x.start:day,x.w))))))];
     return subjects[sub]+' '+times.slice(0,2).join(' · ')+(times.length>2?' 외 '+(times.length-2)+'개':'')
    }).join(' / ');
    return '<button type="button" data-mc-person="'+esc(key)+'"><b>'+esc(studentName(r))+'</b><small>'+esc(info)+'</small></button>'
   }).join('');
   return {html:'<section class="mcPaper"><div class="mcLine"><h2>'+(matches.length?'학생 선택':'일치하는 학생이 없어요.')+'</h2><span>'+matches.length+'명</span></div><div class="mcPeople">'+options+'</div></section>'}
  }
  const [key,rows]=chosen;
  calendarChoice=key;
  const choices=[...new Set(rows.map(r=>r.sub))].sort((a,b)=>a-b);
  if(selectedSub!==-1)course=selectedSub;
  if(!choices.includes(course))course=choices[0];
  const subset=rows.filter(r=>r.sub===course);
  const r=subset.find(x=>!x.camp&&!x.once)||subset[0];
  const stats=new Map(choices.map(i=>[i,summary(rows.filter(r=>r.sub===i),day)]));
  const stat=stats.get(course);
  const tabs=choices.map(i=>{
   const n=stats.get(i).weekly;
   return '<button type="button" data-mc-sub="'+i+'" aria-pressed="'+(i===course)+'">'+esc(subjects[i])+(n?'<span>주 '+n+'회</span>':'')+'</button>'
  }).join('');
  const top='<div class="mcLine mcStudent"><h2>'+esc(studentName(r))+'</h2><button type="button" class="mcLink" data-mc-again>학생 바꾸기</button></div><div class="mcLine mcCourses"><div class="mcSubjects">'+tabs+'</div><button type="button" class="mcLink" data-act="lesson-counts" data-id="'+r.id+'">'+(r.camp?'특강 출결 보기':'수업 횟수 확인')+'</button></div>';
  const toggle='<button class="mcLink" type="button" data-mc-full aria-pressed="'+full+'">'+(full?'간단히 보기':'시간표 상세')+'</button>';
  const header=top+(stat.weekly||stat.partial?progress(stat):'<div class="mcProgress"><div class="mcLine"><strong>월 수업 현황</strong><span>'+periodLabel(stat)+'</span></div><p class="mcTip">이 기간에 정규 수업이 없어요.'+(stat.n>1?' 달력의 수업 날짜를 누르면 그 날짜가 속한 기간으로 바뀌어요.':'')+'</p></div>');
  if(full){
   const both=selectedSub===-1&&choices.length>1;
   const all=both?'<button class="mcLink" type="button" data-mc-both>'+(combined?'선택 과목만 보기':'전체 과목 함께 보기')+'</button>':'';
   return {html:'<div class="mcPaper">'+top+'<div class="mcLine">'+toggle+all+'</div></div>'+personalCalendar(r,key,both&&combined?undefined:course)}
  }
  return {header,subset,stat,toggle}
 }
 function view(){
  ensure();
  if(mode==='week')return month();
  const personal=mode==='person';
  const roster=allRows();
  const person=personal?directory(roster):null;
  if(person?.html)return person.html;
  const subs=personal?[course]:subjects.map((s,i)=>i).filter(i=>allowSubject(i)&&(selectedSub===-1||i===selectedSub));
  const {from,to}=bounds(day);
  const days=projection(person?.subset||roster,subs,from,to);
  const selectedDay=days.find(x=>x.d===day);
  const active=day+'/'+selectedSub;
  if(filteredDay!==active){filteredDay=active;detailFilter=''}
  const dense=!personal&&days.some(x=>Object.values(x.counts).some(n=>n>=10));
  const legend=dense?'<span class="mcLegend">'+chip('p','출석')+chip('x','결석')+chip('b','보강')+'</span>':'';
  const scope=selectedSub===-1?'전체 과목':subjects[selectedSub];
  const top=personal?person.header:'<div class="mcLine"><h2>'+esc(scope)+' · '+ +day.slice(5,7)+'월</h2>'+legend+'<span class="mcUnit">날짜별 인원 · 보강은 예약과 완료 포함</span></div>';
  const hint=personal?'날짜를 누르면 수업 시간과 출결을 볼 수 있어요.':'날짜를 누르면 학생 이름과 수업 시간을 볼 수 있어요.';
  return '<section class="mcPaper'+(dense?' mcDense':'')+'" aria-label="'+(personal?'학생별 달력':'전체 달력')+'">'+top+
   grid(days,personal,person?.stat)+'<div class="mcHelp">'+hint+(person?.toggle||'')+'</div>'+
   (selectedDay?detail(selectedDay,personal):'')+'</section>'
 }
 function sync(){
  ensure();
  if(typeof calendarCheck!=='undefined')calendarCheck.checkLayout();
  for(const el of document.querySelectorAll('[data-mc-mode]'))el.setAttribute('aria-pressed',String(el.dataset.mcMode===mode));
  $('#mcSearch').hidden=mode!=='person';
  $('#clearSearch').hidden=!studentSearch&&!calendarChoice
 }
 function search(){
  if(!monthly)return;
  ensure();mode='person';course=-1;full=false;combined=false;detailFilter='';calendarChoice='';studentSearch=$('#findStudent').value;
  $('#area').innerHTML=view();sync();
  if(typeof lessonAudit!=='undefined')lessonAudit.updateFooter();
  if(typeof bookNavigation!=='undefined')bookNavigation.sync()
 }
 function activate(e){
  const btn=e.target.closest('button');
  if(!btn||!monthly||saving||(!account&&!demo))return;
  const x=btn.dataset;
  let focus='',scroll=false;
  if(modes.includes(x.mcMode)){
   if(typeof lessonAudit!=='undefined')lessonAudit.close();
   if(x.mcMode!==mode){reset();mode=x.mcMode}
   if(mode==='person')focus='#findStudent'
  }else if(x.mcAgain!==undefined||btn.id==='clearSearch'){
   reset();mode='person';focus='#findStudent'
  }else if(x.mcPerson!==undefined){
   calendarChoice=x.mcPerson;course=-1;full=false;
   const r=allRows().find(r=>allowSubject(r.sub)&&!r.withdrawn&&registrationKey(r)===calendarChoice);
   if(!r)return;
   studentSearch=studentName(r);focus='.mcSubjects button[aria-pressed="true"]'
  }else if(x.mcSub!==undefined){
   const sub=Number(x.mcSub);
   if(!allowSubject(sub))return;
   if(selectedSub!==-1)selectedSub=sub;
   course=sub;combined=false;focus='.mcSubjects button[aria-pressed="true"]'
  }else if(x.mcFull!==undefined){
   full=!full;combined=false;focus='[data-mc-full]'
  }else if(x.mcBoth!==undefined){
   combined=!combined;focus='[data-mc-both]'
  }else if(x.mcDate){
   if(x.mcDate<bookStart())return;
   day=x.mcDate;viewTime=null;focus='.mcCell[aria-pressed="true"]';scroll=true
  }else if(x.mcFilter!==undefined){
   detailFilter=x.mcFilter;focus='.mcFilters button[aria-pressed="true"]'
  }else return;
  if(x.mcFilter===undefined)detailFilter='';
  render();
  if(focus)$(focus)?.focus({preventScroll:true});
  if(scroll){
   const node=$('#mcDetail');
   if(node&&node.getBoundingClientRect().top>window.innerHeight-150)node.scrollIntoView({block:'start'})
  }else if(x.mcPerson!==undefined)$('.mcStudent')?.scrollIntoView({block:'nearest'})
 }
 function init(){
  $('#studentBox').addEventListener('click',activate);
  $('#area').addEventListener('click',activate);
  $('#findStudent').oninput=search
 }
 function printLabel(){
  if(mode==='week')return '요일별 출석 명단';
  if(mode!=='person')return '전체 달력';
  return $('#area .mcPeople')?'학생 목록':'학생별 달력'
 }
 function snapshot(){return {mode,course,full,combined,detailFilter,filteredDay,studentSearch,calendarChoice}}
 function restore(value){
  reset();
  if(!value)return;
  ({mode,course,full,combined,detailFilter,filteredDay,studentSearch,calendarChoice}=value);
  if(course!==-1&&!allowSubject(course))course=-1
 }
 return {init,sync,view,bounds,pattern,projection,summary,reset,printLabel,snapshot,restore}
})();
