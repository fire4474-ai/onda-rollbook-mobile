'use strict';
// A week is anchored on Monday in the rollbook's date-only calendar.
// Project the regular timetable alone, without mutating lessons or counting attendance.
const weeklyView=(()=>{
 const monday=d=>shift(d,-((wd(d)+6)%7));
 const short=d=>+d.slice(5,7)+'/'+ +d.slice(8);
 function range(a,b){
  return a.slice(0,4)+'년 '+short(a)+' – '+(b.slice(0,4)===a.slice(0,4)?'':b.slice(0,4)+'년 ')+short(b)
 }
 function project(d,sub){
  const start=monday(d),columns=[];
  let low=24,high=-1;
  for(let n=0;n<7;n++){
   const date=shift(start,n),cells=new Map();
   if(allowSubject(sub))for(const r of db){
    if(r.sub!==sub||r.once||r.camp||!valid(r,date))continue;
    const begin=regular(r,date);
    if(!Number.isInteger(begin)||begin<0||begin>=1440)continue;
    const room=typeof classrooms!=='undefined'?classrooms.label(r,date,false):'';
    const missing=typeof classrooms!=='undefined'&&!!account&&!demo&&!room;
    const name=studentName(r)+(room?' · '+room:''),end=Math.min(begin+duration(r),1440);
    // One entry per lesson hour. A 50-minute lesson at 3:40 is a single entry.
    for(let time=begin;time<end;time+=60){
     const h=Math.floor(time/60);
     if(!cells.has(h))cells.set(h,[]);
     cells.get(h).push({name,room,missing,begin,time,end,continued:time>begin});
     low=Math.min(low,h);high=Math.max(high,h)
    }
   }
   if(n<5||cells.size)columns.push({date,cells})
  }
  return {columns,low,high,range:range(start,columns.at(-1).date)}
 }
 function entry(x){
  const minute=!x.continued&&x.begin%60;
  const tag=minute?'<b>'+(Math.floor(x.begin/60)%12||12)+':'+pad(x.begin%60)+'</b> ':'';
  return '<span class="'+(x.continued?'wkFlow':minute?'wkExact':'')+'" title="'+fmt(x.begin)+' – '+fmt(x.end)+'">'+(x.continued?'↳ ':tag)+esc(x.name)+(x.missing?' <small class="wkMissing">· 미배정</small>':'')+'</span>'
 }
 function draw(){
  if(!allowSubject(selectedSub))selectedSub=subjects.findIndex((_,i)=>allowSubject(i));
  const data=project(day,selectedSub),cols=data.columns,subject=subjects[selectedSub]||'';
  const header='<div class="wkHeading"><h2><em>'+esc(subject)+'</em> 주간 시간표</h2><span>'+data.range+'</span></div>';
  const head=cols.map(({date})=>'<th scope="col" class="wkD'+wd(date)+'">'+week[wd(date)]+'<span>요일</span><small>'+short(date)+'</small></th>').join('');
  let rows='';
  for(let h=data.low;h<=data.high;h++){
   rows+='<tr><th scope="row">'+(h===data.low||h===12?'<small>'+(h<12?'오전':'오후')+'</small>':'')+(h%12||12)+'시</th>';
   for(const {cells} of cols){
    const entries=cells.get(h)||[];
    // Continuing lessons first, then group by classroom (numeric order).
    // Unassigned classrooms follow assigned ones; keep time/name order within a group.
    entries.sort((a,b)=>Number(b.continued)-Number(a.continued)||
     Number(!a.room)-Number(!b.room)||a.room.localeCompare(b.room,'ko',{numeric:true})||
     a.time-b.time||a.name.localeCompare(b.name,'ko'));
    rows+='<td><div class="wkNames">'+entries.map(entry).join('')+'</div></td>'
   }
   rows+='</tr>'
  }
  if(!rows)rows='<tr><td colspan="'+(cols.length+1)+'" class="wkEmpty">'+(selectedSub<0?'표시할 과목이 없어요.':'이 주에 배정된 정규 수업이 없어요.')+'</td></tr>';
  return '<section class="wkPlan">'+header+'<div class="wkScroll"><table aria-label="'+esc(subject)+' 주간 시간표" class="wkTable'+(cols.length>5?' wkWeekend':'')+'"><thead><tr><th scope="col">시간</th>'+head+'</tr></thead><tbody>'+rows+'</tbody></table></div>'+
   '<div class="wkNote"><strong>↳ 앞 시간부터 이어지는 수업</strong><span>정규 배정 기준 · 휴원, 결석, 보강, 특강과 하루만 변경한 시간은 반영하지 않아요.</span></div></section>'
 }
 return {draw,monday,project}
})();
