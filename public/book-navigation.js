'use strict';
// Browser history contains only a position. The open student's selection stays
// in this tab's memory. History navigation never calls commit or changes marks.
const bookNavigation=(()=>{
 let user=null,views=[],pos=0,restoring=false,resetting=false,writing=false;
 let timer=0,typing=false,armed=false,disabled=false;
 const capture=()=>({day,monthly,weeklyMode,selectedSub,viewTime,calendar:monthly?monthCalendar.snapshot():null,audit:monthly?lessonAudit.snapshot():null});
 const identity=()=>account&&[account.stamp,account.role,account.mask,demo].join('/');
 const entry=n=>({rollbookView:n});
 const off=()=>{clearTimeout(timer);$('#bookSheet')?.remove();document.body.classList.remove('printingBook','lessonPrinting','printParent');user=null;views=[];armed=typing=resetting=false;pos=0};
 function set(n,push){
  try{
   if(push)history.pushState(entry(n),'');
   else history.replaceState(entry(n),'')
  }catch{disabled=true;off()}
 }
 function arm(){
  if(armed||disabled||!account)return;
  clearTimeout(timer);
  if(history.state?.rollbookView!==-1)set(-1,false);
  set(0,true);armed=true;pos=0
 }
 function start(){
  off();user=identity();views=[capture()];
  if(history.state?.rollbookView===0){armed=true;return}
  arm()
 }
 function sync(){
  if(disabled||!account||restoring||resetting)return;
  if(identity()!==user){start();return}
  if(!armed)arm();
  const view=capture();
  if(JSON.stringify(view)===JSON.stringify(views[pos]))return;
  // Background sync, edits and time changes are not navigation steps.
  if(!writing||saving||pos>=48||typing&&writing==='search'){
   views[pos]=view;return
  }
  typing=writing==='search';
  views.length=pos+1;views.push(view);set(++pos,true)
 }
 function watch(e){
  if(!account||saving||disabled)return;
  if(!armed)arm();
  const search=e.type==='input'&&e.target.id==='findStudent';
  if(!search&&e.type==='input')return;
  if(!search)typing=false;
  writing=search?'search':'nav';
  setTimeout(()=>{writing=false},0)
 }
 function home(){
  if(!account||disabled||user!==identity()||!pos)return;
  views=[capture()];resetting=true;typing=false;
  history.go(-pos)
 }
 function dismiss(){
  for(const dlg of [$('#alertPopup'),modal])if(dlg.open){
   if(dlg.dispatchEvent(new Event('cancel',{cancelable:true})))dlg.close();
   return true
  }
  if(!$('#rollbookInstallHelp').hidden){$('#rollbookHelpClose').click();return true}
  if($('#reviewToggle').getAttribute('aria-expanded')==='true'&&!$('#reviewPanel').hidden){$('#reviewToggle').click();return true}
  if(typeof todayBoard!=='undefined'&&todayBoard.close())return true;
  if($('#teacherDashboard').open){$('#teacherDashboard').open=false;return true}
  return false
 }
 function restore(view){
  restoring=true;
  try{
   day=view.day;monthly=view.monthly;weeklyMode=!!view.weeklyMode;viewTime=view.viewTime;
   selectedSub=(view.selectedSub===-1&&!isTeacher()||allowSubject(view.selectedSub))?view.selectedSub:firstCourse();
   monthCalendar.restore(view.calendar);lessonAudit.restore(view.audit);
   render();
   const target=view.audit?$('#lessonAudit'):monthly?$('#studentBox'):$('#date');
   if(target.getBoundingClientRect().top<0||target.getBoundingClientRect().top>innerHeight*.75)target.scrollIntoView({block:'start'})
  }finally{restoring=false}
 }
 function pop(e){
  if(!account||disabled||identity()!==user)return;
  const n=e.state?.rollbookView;
  if(!Number.isInteger(n))return;
  writing=typing=false;
  if(resetting){pos=0;resetting=false;set(0,false);return}
  if(n<pos&&(saving||dismiss())){
   set(pos,true);
   if(saving)toast('저장 중이에요. 잠시 후 다시 눌러 주세요.');
   return
  }
  if(n<0){
   // Leave the native exit available on a second Back. Never loop on exit.
   pos=0;armed=false;
   if(demo){switchMode();return}
   if(weeklyMode||monthly||day!==now()||selectedSub!==firstCourse()){
    $('#rollbookHome').click();return
   }
   toast('뒤로가기를 한 번 더 누르면 출석부를 나가요.');
   clearTimeout(timer);timer=setTimeout(()=>{
    if(account&&!armed&&!document.hidden&&history.state?.rollbookView===-1)arm()
   },3500);
   return
  }
  if(!views[n]){set(pos,false);return}
  armed=true;pos=n;restore(views[n])
 }
 for(const name of ['click','change','input'])window.addEventListener(name,watch,true);
 window.addEventListener('popstate',pop);
 window.addEventListener('pageshow',e=>{if(e.persisted&&account)refreshShared(true)});
 return {sync,off,home}
})();
