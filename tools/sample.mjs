// Fixed, synthetic workload shared by the local pilot and benchmark only.
import {createHash} from 'node:crypto';
export const today='2026-12-15',cut='2024-12-15';
export const shift=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);
export const newRow=(i,key,who,sub,w,day,time)=>({id:i,name:who,sub,w,duration:50,once:false,start:day,end:null,times:{[day]:time},special:{},marks:{},countDay:1,family:'class-'+sub+'-'+key.slice(-12),studentKey:key});
export function generate(book,n,until=today){
 const days=[[1,2,3,4,5],[1,3,5]];
 const first='2024-12-16',cId='00000000-0000-4000-a000-000000000001';
 const camp={id:cId,title:'겨울 특강',teacher:'연습 교사',from:'2026-01-05',to:'2026-01-23',sub:0,slots:[{days:[1,2,3,4,5],start:600,length:60,limit:n}],makeup:'none',changes:[]};
 book.camps=[camp];book.enrollmentEvents=[];
 const cd=[];for(let d=camp.from;d<=camp.to;d=shift(d,1))if(camp.slots[0].days.includes(new Date(d).getUTCDay()))cd.push(d);
 for(let i=1;i<=n;i++){
  const sid=createHash('sha256').update('sample'+i).digest('hex');
  const key=sid.slice(0,8)+'-'+sid.slice(8,12)+'-4'+sid.slice(13,16)+'-a'+sid.slice(17,20)+'-'+sid.slice(20,32);
  const who='연습'+String(i).padStart(3,'0');
  for(const [sub,weekly] of days.entries()){
   book.enrollmentEvents.push({name:who,studentKey:key,sub,day:first,firstOn:first,kind:sub?'add':'new'});
   for(const w of weekly){
    const start=shift(first,w-1),r=newRow(book.db.length+1,key,who,sub,w,start,sub?1020:840);
    let last='';
    for(let d=start;d<until;d=shift(d,7)){
     r.marks[d]='p';
     if(w===1&&!sub&&d.slice(0,7)!==last&&+d.slice(8)>=16){
      (r.notes??={})[d]='가족 일정으로 결석했습니다';last=d.slice(0,7);r.marks[d]='x';
      if(+d.slice(5,7)%3===0){
       book.bookings.push({id:r.id,name:who,sub,from:d,date:shift(d,1),start:960,length:50});r.marks[d]='o'
      }
     }
    }
    if(!sub&&i<=20&&w===Math.ceil(i/4))r.alerts=[{id:'demo-video-'+i,kind:'video',start:900+60*((i-1)%4),text:'개별 일정',offset:-5,sound:true,from:'2026-12-14'}];
    book.db.push(r)
   }
  }
  const c=newRow(book.db.length+1,key,who,0,1,cd[0],600);
  c.duration=60;c.end=shift(cd.at(-1),1);c.camp={key:cId,slot:0,dates:cd,mode:'keep'};
  for(const d of cd)c.marks[d]='p'; book.db.push(c)
 }
 return book
}
