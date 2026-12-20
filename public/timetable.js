'use strict';
const upload=document.getElementById('rosterfile');
let sourceDay=Math.min(5,wd(now())||1),sourceDraft=null;
const dayColors=['#eadcf3','#dcefdc','#ffe2de','#fff2c5','#dcebfc'];

const block=y=>[125,235,410,563,706].filter(edge=>y>=edge).length+2;
const sourceButton=$('#bring');
function parseRoster(raw){
 const x=JSON.parse(raw);
 if(x.format!=='onda-canva-1'||!Array.isArray(x.cells)||x.cells.length!==214)throw Error('format');
 let cells=x.cells.map((a,i)=>{
 if(!Array.isArray(a)||a.length!==3)throw Error('format');
 const [c,y,name]=a;
 if(!Number.isInteger(c)||c<0||c>9||!Number.isInteger(y)||y<55||y>770||typeof name!=='string'||!/^([가-힣]{3})?$/.test(name))throw Error('format');
 return {c,y,name,i,w:Math.floor(c/2)+1,h:block(y)}
 });
 const used=cells.filter(t=>t.name);
 if(used.length!==172||new Set(used.map(t=>t.name)).size!==40||[32,42,29,43,26].some((n,i)=>used.filter(t=>t.w===i+1).length!==n))throw Error('contents');
 return cells
}
function savedSource(){return !demo&&db.some(r=>r.source)}
function updateSource(){
 const remaining=demo?0:db.filter(r=>r.source&&r.provisional&&!r.end).length;
 $('#reviewtimes').hidden=!remaining;
 $('#reviewtimes').textContent='시간 확인 '+remaining+'건';
 sourceButton.textContent='시간표 불러오기';
 $('#sourcehint').textContent=savedSource()&&featureOn('video')?subjects[0]+' · 개별 일정은 그날 시간표 기준으로 표시돼요':demo?'예시는 실제 기록과 따로 저장돼요.':'출결과 보강을 함께 기록해요.'
}
$('#reviewtimes').onclick=()=>{
 const list=db.filter(r=>r.source&&r.provisional&&!r.end).sort((a,b)=>a.w-b.w||a.source.h-b.source.h);
 show('시간 확인 · '+list.length+'건','<p>같은 요일의 이름은 한 줄로 묶었어요. 시작 시각과 수업 시간을 확인해 주세요.</p>'+list.map(r=>'<button class="reviewitem" type="button" data-r="'+r.id+'" style="--daycolor:'+dayColors[r.w-1]+'"><b>'+week[r.w]+' · '+esc(studentName(r))+'</b><small>원본 '+(r.source.cells||[r.source]).map(c=>c.h+'시').join(' · ')+'</small></button>').join(''));
 modal.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const r=db.find(r=>r.id===+b.dataset.r);sourceDay=r.w;editClass(r,'review')})
};
sourceButton.onclick=()=>{
 if(savedSource()){sourceDay=Math.min(5,wd(day)||1);return viewSource()}
 upload.value='';upload.click()
};
upload.onchange=async()=>{
 if(!upload.files[0])return;
 try{
 if(upload.files[0].size>80000)throw Error('size');
 sourceDraft=parseRoster(await upload.files[0].text());
 const data=schoolBook;
 if(data&&(data.db||data).length){
 if((data.db||data).some(r=>r.source)){if(demo)$('#mode').click();return viewSource()}
 return show('기존 기록 보호','<p>내 출석부에 이미 등록된 수업이 있어요. 기록을 덮어쓰지 않았어요. 기존 수업을 먼저 확인해 주세요.</p>')
 }
 reviewSource()
 }catch{show('파일을 확인해 주세요','<p>전달받은 온다 시간표 파일을 선택하세요. 기존 기록은 변경되지 않았어요.</p>')}
};

function groupsFor(cells){
 const grouped=new Map();
 for(const x of cells.filter(x=>x.name)){
 const key=x.w+'-'+x.name;
 if(!grouped.has(key))grouped.set(key,[]);
 grouped.get(key).push(x)
 }
 return [...grouped.values()].map(items=>{
 items.sort((a,b)=>a.y-b.y||a.c-b.c);
 const firstCell=items[0],continuous=items.every((x,i)=>x.h===firstCell.h+i);
 const note=items.find(x=>(x.c===5||x.c===7)&&x.h===2);
 return {items,firstCell,continuous,note,needsReview:!continuous||!!note||items.length>2}
 })
}
function reviewSource(){
 const groups=groupsFor(sourceDraft),count=groups.filter(g=>g.needsReview).length;
 show(subjects[0]+' 시간표 불러오기','<p>서로 다른 이름 40개 · 주간 출석 '+groups.length+'건</p><div class="weekcounts">'+[1,2,3,4,5].map(w=>'<div style="background:'+dayColors[w-1]+'">'+week[w]+'<b>'+groups.filter(g=>g.firstCell.w===w).length+'명</b></div>').join('')+'</div><label for="begin">적용 시작일</label><input id="begin" type="date" required value="'+first(now())+'"><p>같은 요일에 여러 번 적힌 이름은 한 줄로 묶었어요. 3시와 4시에 연달아 적힌 학생은 3~5시 한 번만 출석을 확인해요.</p><p>원본 위치를 기준으로 시간을 추정했어요. 메모가 있거나 시간이 불분명한 '+count+'건은 따로 표시해요. 연두색 개별 일정 18칸은 시작 5분 전에 알려드려요.</p><small>로그인한 학원의 출석부에 저장되며 영어 담당 선생님도 볼 수 있어요.</small>',()=>{
 const start=$('#begin').value;
 if(!start||+start.slice(0,4)<2000||+start.slice(0,4)>2100)return error('시작일을 확인해 주세요.');
 if(demo||!account?.host)return;
 if(!canSave||db.length){render();return error('저장할 공간이 없거나 기존 수업이 있어요.');}
 commit(()=>{
 db=groups.map(({firstCell:x,items,needsReview})=>{
 const r=createRow(x.i+1,x.name,0,shift(start,(x.w-wd(start)+7)%7),(12+x.h)*60);
 return {...r,source:{c:x.c,y:x.y,h:x.h,cells:items.map(({c,y,h})=>({c,y,h}))},duration:60*items.length,provisional:needsReview,estimated:true}
 });
 day=start>now()?start:now();if(!wd(day)||wd(day)>5)day=shift(day,(8-wd(day))%7);
 globalThis.weeklyMode=false;monthly=false;viewTime=null;selectedSub=0;studentSearch='';
 },subjects[0]+' 시간표를 불러왔어요.');
 if(savedSource())sourceDraft=null;
 },'내 출석부에 적용')
}
function viewSource(){
 if(modal.open)modal.close();
 classrooms.open(0,shift(weeklyView.monday(day),sourceDay-1))
}
function editClass(r,source=false){
 const firstDate=day<r.start?r.start:shift(day,(7+r.w-wd(day))%7);
 const cells=r.source.cells||[r.source],note=cells.some(x=>x.c===5&&x.h===2)?'수요일 상단 메모 · 1시40~3시 20분':cells.some(x=>x.c===7&&x.h===2)?'목요일 상단 메모 · 2시40~3시 30분':'';
 show(esc(studentName(r))+' · '+week[r.w]+'요일','<p>'+subjects[r.sub]+' · 원본 위치 '+cells.map(x=>x.h+'시').join(' · ')+'</p>'+(note?'<p>'+note+' (대상 확인 필요)</p>':'')+timeInput(regular(r,firstDate))+durationInput(duration(r))+'<div id="sourceCompare" class="changePreview" aria-live="polite"></div>'+'<p>같은 요일의 정규 수업에 적용돼요. 날짜별 시간 변경과 기존 출결은 유지돼요.</p>'+(source?'<button type="button" class="outline" id="returnGrid">교실 시간표로 돌아가기</button>':'<button type="button" class="outline" data-act="time" data-id="'+r.id+'">하루만 시간 변경</button> <button class="danger" type="button" data-act="end" data-id="'+r.id+'">이날부터 수업 종료</button>'),()=>{
 const value=parseTime($('#clock').value),n=+$('#length').value;
 if(value==null||value+n>1440)return error('시간을 확인해 주세요.');
 if(bookings.some(k=>k.id===r.id))return error('보강 예약이 연결된 칸이에요. 기존 기록을 유지했어요.');
 Promise.resolve(commit(()=>{r.unknown=false;r.provisional=false;r.estimated=false;r.duration=n;r.times[Object.keys(r.times).filter(d=>d<=firstDate).sort().at(-1)]=value;viewTime=value},r.name+' · 정규 시간 확인 완료',source?null:r.id)).then(ok=>{if(!ok)return;
 if(source==='review'){if(!$('#reviewtimes').hidden)$('#reviewtimes').click()}else if(source)viewSource()})
 },'정규 수업 확인');
 bindTime(false);
 const update=()=>{
  const start=Object.keys(r.times).filter(k=>k<=firstDate).sort().at(-1)||r.start;
  const old=weekdayOverview([{w:r.w,t:regular(r,firstDate),n:duration(r)}]);
  const changed=weekdayOverview([{w:r.w,t:parseTime($('#clock').value),n:+$('#length').value}]);
  $('#sourceCompare').innerHTML=changeSummary(start,old,changed)
 };
 for(const el of [$('#clock'),$('#length')])el.addEventListener('input',update);
 update();
 if(source)$('#returnGrid').onclick=viewSource;
}
updateSource()
