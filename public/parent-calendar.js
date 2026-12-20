'use strict';
(async()=>{
 const $=id=>document.getElementById(id),status=$('calendarStatus'),token=location.hash.slice(1);
 try{
  const arrived=Number(sessionStorage.getItem('calendarFromBook'));
  sessionStorage.removeItem('calendarFromBook');
  if(history.length>1&&arrived>0&&Date.now()-arrived>=0&&Date.now()-arrived<60000){
   const back=$('backToBook');back.hidden=false;back.onclick=()=>history.back()
  }
 }catch{}
 const fail=message=>{status.textContent=message};
 const unavailable='열 수 없는 달력 링크예요. 만료되었거나 공유가 중지되었을 수 있어요. 학원에 새 링크를 요청해 주세요.';
 if(!/^[A-Za-z0-9_-]{43}$/.test(token))return fail(unavailable);
 try{
  const response=await fetch('/api/parent-calendar',{method:'POST',cache:'no-store',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({token})});
  if(!response.ok)return fail(response.status===404?unavailable:'달력을 지금 불러올 수 없어요. 잠시 후 다시 열어 주세요.');
  const {year,days,holidayPending}=await response.json();
  if(!Number.isInteger(year)||year<1900||year>2200||!Array.isArray(days))return fail(unavailable);
  const dateMap=new Map(days.map(([m,d,flags])=>[m+'/'+d,flags]));
  $('calendarTitle').textContent=year+'년 수업 달력';
  status.textContent='1월부터 12월까지의 일정이에요.'+(holidayPending?' 발급 당시 확인되지 않은 공휴일은 표시되지 않을 수 있어요.':'');
  const labels=[[1,'정규 수업','regular'],[2,'휴원','closure'],[4,'보강','makeup']];
  const months=Array.from({length:12},(_,m)=>{
   const shift=(new Date(Date.UTC(year,m,1)).getUTCDay()+6)%7;
   const length=new Date(Date.UTC(year,m+1,0)).getUTCDate();
   return '<section class="month"><h2>'+(m+1)+'월</h2><div class="calendarGrid">'+[...'월화수목금토일'].map(w=>'<b>'+w+'</b>').join('')+
   '<i aria-hidden="true"></i>'.repeat(shift)+
   Array.from({length},(_,i)=>{
    const d=i+1,flags=dateMap.get((m+1)+'/'+d)||0;
    const tags=labels.filter(([mask])=>flags&mask);
    const label=(m+1)+'월 '+d+'일 '+'월화수목금토일'[(shift+i)%7]+'요일 '+tags.map(x=>x[1]).join(' ');
    return '<div class="date" aria-label="'+label+'"><span>'+d+'</span>'+tags.map(([,name,cls])=>'<small class="'+cls+'">'+(cls==='regular'?'정규':name)+'</small>').join('')+'</div>'
   }).join('')+'</div></section>'
  });
  const key=labels.map(([,name,cls])=>'<span class="'+cls+'">'+name+'</span>').join('');
  $('calendarMonths').innerHTML=[0,6].map(start=>'<div class="half"><div class="yearLine"><strong>'+year+'년 수업 달력</strong><b>'+(start+1)+'월 – '+(start+6)+'월</b><div class="legend">'+key+'</div></div><div class="months">'+months.slice(start,start+6).join('')+'</div>'+(holidayPending?'<p class="yearNote">발급 당시 확인되지 않은 공휴일은 표시되지 않을 수 있어요.</p>':'')+'</div>').join('');
  $('calendarDetails').hidden=false;
  const print=$('yearPrint');
  if(print){print.hidden=false;print.onclick=()=>window.print()}
 }catch{fail('달력을 불러올 수 없어요. 인터넷 연결을 확인하고 다시 열어 주세요.')}
})();
