'use strict';
// Published almanac dates, with officially confirmed 2026 additions.
// Sundays are not listed by default: only named holidays can close a scheduled weekend lesson.
const krHolidaySources={
 2026:'https://www.kasa.go.kr/prog/plcyBrf/brief/kor/sub01_01_04/view.do?plcyBrfNo=202',
 2027:'https://www.kasa.go.kr/prog/plcyBrf/brief/kor/sub01_01_04/view.do?plcyBrfNo=431'
};
const krHolidays={
 2026:[
  ['01-01','새해 첫날'],['02-16','설 연휴'],['02-17','설날'],['02-18','설 연휴'],
  ['03-01','3·1절'],['03-02','3·1절 대체공휴일'],
  ['05-01','노동절'],['05-05','어린이날'],['05-24','부처님오신날'],['05-25','부처님오신날 대체공휴일'],
  ['06-03','전국동시지방선거일'],['06-06','현충일'],['07-17','제헌절'],
  ['08-15','광복절'],['08-17','광복절 대체공휴일'],
  ['09-24','추석 연휴'],['09-25','추석'],['09-26','추석 연휴'],
  ['10-03','개천절'],['10-05','개천절 대체공휴일'],['10-09','한글날'],['12-25','성탄절']
 ],
 2027:[
  ['01-01','새해 첫날'],['02-06','설 연휴'],['02-07','설날'],['02-08','설 연휴'],['02-09','설날 대체공휴일'],
  ['03-01','3·1절'],
  ['05-01','노동절'],['05-03','노동절 대체공휴일'],['05-05','어린이날'],['05-13','부처님오신날'],
  ['06-06','현충일'],['07-17','제헌절'],['07-19','제헌절 대체공휴일'],
  ['08-15','광복절'],['08-16','광복절 대체공휴일'],['09-14','추석 연휴'],['09-15','추석'],['09-16','추석 연휴'],
  ['10-03','개천절'],['10-04','개천절 대체공휴일'],['10-09','한글날'],['10-11','한글날 대체공휴일'],
  ['12-25','성탄절'],['12-27','성탄절 대체공휴일']
 ]
};
const officialHolidayCache=new Map(),officialHolidayRequests=new Map();
function publishedHolidays(year){
 if(year>=2028)return (officialHolidayCache.get(year)?.holidays||[]).map(({date,label})=>({start:date,end:date,label}));
 return (krHolidays[year]||[]).map(([md,label])=>{const d=year+'-'+md;return {start:d,end:d,label}})
}
function effectiveLessonClosures(year,sub,manual,openDays){
 const exceptions=new Set(openDays);
 return [...manual.filter(c=>c.sub===undefined||c.sub===sub),...publishedHolidays(year).filter(c=>!exceptions.has(c.start))]
}

function lessonHolidayStatus(year){
 if(krHolidaySources[year])return '';
 if(year<2028)return '이 연도의 공휴일 자동 자료는 제공하지 않아요.';
 if(demo)return '예시 화면에서는 공식 공휴일을 불러오지 않아요.';
 const record=officialHolidayCache.get(year);
 if(!record)return '공식 공휴일을 확인하고 있어요.';
 if(record.status==='ready')return record.stale?'공식 정보를 다시 확인하는 동안 마지막으로 확인한 공휴일을 보여드려요.':'';
 if(record.status==='not_configured')return '공휴일 자동 연동을 위한 공공데이터 인증키 연결을 기다리고 있어요.';
 if(record.status==='unavailable')return '공식 공휴일을 지금 확인할 수 없어요. 잠시 후 다시 열면 확인해요.';
 return '이 연도의 공식 공휴일 자료는 아직 확인되지 않았어요.'
}
function loadOfficialHolidays(year){
 if(year<2028||demo||!account)return null;
 if(officialHolidayRequests.has(year))return officialHolidayRequests.get(year);
 if((officialHolidayCache.get(year)?.until||0)>Date.now())return null;
 const request=rpc('officialHolidays',{year}).then(data=>{
  const holidays=Array.isArray(data.holidays)?data.holidays.filter(h=>typeof h.date==='string'&&h.date.startsWith(year+'-')&&/^\d{4}-\d{2}-\d{2}$/.test(h.date)&&typeof h.label==='string'&&h.label.length<=120):[];
  officialHolidayCache.set(year,{...data,holidays,until:Date.now()+(data.status==='ready'?1800000:60000)})
 }).catch(()=>{
  const prior=officialHolidayCache.get(year);
  officialHolidayCache.set(year,{...prior,status:prior?.holidays?.length?'ready':'unavailable',stale:true,until:Date.now()+60000})
 }).finally(()=>officialHolidayRequests.delete(year));
 officialHolidayRequests.set(year,request);
 return request
}
