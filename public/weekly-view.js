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
    const name=studentName(r),end=Math.min(begin+duration(r),1440);
    // One entry per lesson hour. A 50-minute lesson at 3:40 is a single entry.
    for(let time=begin;time<end;time+=60){
     const h=Math.floor(time/60);
     if(!cells.has(h))cells.set(h,[]);
     cells.get(h).push({name,room,missing,begin,time,end,continued:time>begin});
     low=Math.min(low,h);high=Math.max(high,h)
    }
   }
   if(n<5||cells.size){
    const rooms=typeof classrooms!=='undefined'&&classrooms.weeklyRooms?classrooms.weeklyRooms(sub,date):[];
    columns.push({date,cells,rooms})
   }
  }
  return {columns,low,high,range:range(start,columns.at(-1).date)}
 }
 function entry(x){
  const minute=!x.continued&&x.begin%60;
  const tag=minute?'<b>'+(Math.floor(x.begin/60)%12||12)+':'+pad(x.begin%60)+'</b> ':'';
  const css=(x.continued?'wkFlow':minute?'wkExact':'')+(Array.from(x.name).length>4?' wkLong':'');
  return '<span class="'+css+'" title="'+fmt(x.begin)+' – '+fmt(x.end)+'">'+(x.continued?'↳ ':tag)+esc(x.name)+'</span>'
 }
 // Keep a room in the same column for the full day, even when it is empty.
 // A null key is reserved for unassigned lessons. Demo entries have no room.
 function dayColumns({date,cells,rooms}){
  const groups=new Map(rooms.map(name=>[name,new Map()]));
  const missing=new Map();
  for(const [h,entries] of cells)for(const x of entries){
   if(!x.missing&&!groups.has(x.room))groups.set(x.room,new Map());
   const hours=x.missing?missing:groups.get(x.room);
   if(!hours.has(h))hours.set(h,[]);
   hours.get(h).push(x)
  }
  if(missing.size)groups.set(null,missing);
  if(!groups.size)groups.set('',new Map());
  const slots=Array.from(groups,([name,hours],i)=>({
   name:name??'미배정',hours,
   css:(i===0?' wkStart':'')+(name===null?' wkUnassigned':' wkTone'+i%3)
  }));
  return {date,slots,labels:slots.length>1||missing.size>0}
 }
 function tableHead(days){
  const show=days.some(d=>d.labels),span=show?' rowspan="2"':'';
  let titles='<th scope="col" class="wkTime"'+span+'>시간</th>',labels='';
  for(const {date,slots,labels:split} of days){
   const attrs=split?'scope="colgroup" colspan="'+slots.length+'"':'scope="col"'+span;
   titles+='<th '+attrs+' class="wkDay wkD'+wd(date)+'">'+week[wd(date)]+'<span>요일</span><small>'+short(date)+'</small></th>';
   if(split)for(const {name,css} of slots)labels+='<th scope="col" class="wkRoomLabel'+css+'">'+esc(name)+'</th>'
  }
  return '<thead><tr>'+titles+'</tr>'+(show?'<tr>'+labels+'</tr>':'')+'</thead>'
 }
 function hourRow(slots,h){
  let html='<tbody class="wkHour" data-hour="'+h+'"><tr><th scope="row"><small>'+(h<12?'오전':'오후')+'</small>'+(h%12||12)+'시</th>';
  for(const {hours,css} of slots){
   const list=hours.get(h)||[];
   list.sort((a,b)=>Number(b.continued)-Number(a.continued)||a.time-b.time||a.name.localeCompare(b.name,'ko'));
   html+='<td class="wkCell'+css+'"><div class="wkNames">'+list.map(entry).join('')+'</div></td>'
  }
  return html+'</tr></tbody>'
 }
 function draw(){
  if(!allowSubject(selectedSub))selectedSub=subjects.findIndex((_,i)=>allowSubject(i));
  const data=project(day,selectedSub),days=data.columns.map(dayColumns),subject=subjects[selectedSub]||'';
  const slots=days.flatMap(d=>d.slots),width=slots.length;
  const header='<div class="wkHeading"><h2><em>'+esc(subject)+'</em> 주간 시간표</h2><span>'+data.range+'</span></div>';
  const label=esc(subject)+' 주간 시간표';
  let rows='';
  for(let h=data.low;h<=data.high;h++)rows+=hourRow(slots,h);
  if(!rows)rows='<tbody><tr><td colspan="'+(width+1)+'" class="wkEmpty">'+(selectedSub<0?'표시할 과목이 없어요.':'이 주에 배정된 정규 수업이 없어요.')+'</td></tr></tbody>';
  return '<section class="wkPlan">'+header+'<div class="wkScroll" role="region" aria-label="'+label+'" tabindex="0">'+
   '<table aria-label="'+label+'" class="wkTable'+(width>5?' wkWide':'')+'" style="--columns:'+width+'">'+tableHead(days)+rows+'</table></div>'+
   '<div class="wkNote"><strong>↳ 앞 시간부터 이어지는 수업</strong><span>정규 배정 기준 · 휴원, 결석, 보강, 특강과 하루만 변경한 시간은 반영하지 않아요.</span></div></section>'
 }
 return {draw,monday,project}
})();
