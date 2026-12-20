'use strict';
const ondaDrive=(()=>{
 // Drop the single-use OAuth parameters before any ordinary app navigation.
 const query=new URLSearchParams(location.search);
 let response=(query.get('state')||'').startsWith('onda-')?
  {state:query.get('state'),code:query.get('code')||''}:null;
 if(response){history.replaceState(null,'','/');query.delete('code');query.delete('state')}
 let checked=0,session='',serial=0;
 const title='구글 드라이브 자동 백업';
 const owner=()=>account?.role==='director'&&!account.needsSetup&&!demo;
 const local=()=>location.hostname==='127.0.0.1';
 const hint=()=>local()?'이 컴퓨터의 출석부 프로그램이 실행 중일 때 저장해요. 꺼져 있었다면 다음 실행 때 백업해요.':'휴대폰을 꺼 두어도 매일 밤 12시 10분에 학원 서버가 백업해요.';
 const when=x=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(x);
 const btn=(id,t)=>'<button type="button" class="outline" id="'+id+'">'+t+'</button>';
 const ext=(url,text)=>'<a target="_blank" rel="noreferrer noopener" href="'+url+'">'+text+' ↗</a>';
 const terms='<p>출석 기록은 기존대로 2년간 보관해요. 자동 백업은 오늘을 포함한 최근 30일분을 보관해요. 새 파일이 확인되면 30일이 지난 자동 사본만 영구 삭제해요. 직접 받은 파일은 그대로 둬요.</p>';
 const facts='<details><summary>백업 범위와 복원 방법</summary>'+'<p>학생 명단·시간표·출결·보강을 암호화해서 저장해요. 선생님 계정과 메시지, 확인 기록, 공유 링크는 제외해요.</p><p>드라이브에서 .onda 파일을 내려받고 새 출석부의 첫 설정에서 ‘백업 파일로 복원’을 선택하세요. 파일 비밀번호가 필요해요.</p></details>';
 function draw(body,fn,cta){
  const n=++serial;
  show(title,'<section class="drv">'+body+'</section>',fn?async()=>{
   const form=modal.querySelector('form'),submit=form.querySelector('[type=submit]');
   if(submit.disabled)return;
   submit.disabled=true;error('');
   try{await fn()}catch(e){if(n===serial&&modal.contains(form))error(e.message)}
   finally{submit.disabled=false}
  }:null,cta);
  modal.scrollTop=0
 }
 function reset(){checked=0;session='';serial++;const w=$('#driveWarning');w.hidden=true;w.textContent='';w.onclick=null}
 function banner(s){
  const el=$('#driveWarning');el.hidden=!s.warning||!owner();
  el.textContent=el.hidden?'':'자동 백업 확인 · '+s.warning;
  el.onclick=()=>open()
 }
 async function notice(){
  if(!owner()){if(session)reset();return}
  if(session===account.stamp&&Date.now()-checked<30*60000)return;
  session=account.stamp;checked=Date.now();
  const who=session;
  try{const s=await rpc('driveStatus');if(owner()&&who===account.stamp)banner(s)}
  catch{if(owner()&&who===account.stamp)banner({warning:'백업 상태를 확인하지 못했어요. 다시 확인하려면 여기를 누르세요.'})}
 }
 async function task(action,args={},msg='연결을 확인하고 있어요.'){
  if(!owner())return;
  draw('<p role="status">'+msg+'</p>');
  const n=serial,valid=()=>n===serial&&owner()&&modal.open&&modal.querySelector('.drv');
  try{
   const s=await rpc(action,args);
   if(!valid())return;
   banner(s);
   if(s.review)return confirmDrive(s);
   status(s,action==='driveDisconnect'?(s.revoked?'자동 백업을 껐어요.':'자동 백업을 껐어요. 구글 계정에서도 연결 권한을 확인하세요.'):'')
  }catch(e){if(valid()){draw('<p>'+esc(e.message)+'</p>'+btn('drvRetryStatus','상태 다시 확인'));$('#drvRetryStatus').onclick=()=>open()}}
 }
 function open(){return task('driveStatus')}
 function returned(){
  if(!response||!owner())return;
  const res=response;response=null;
  if(!res.code){task('driveCancel',{},'연결을 취소했어요.');return}
  task('driveFinish',res,'구글 계정을 확인하고 있어요. 아직 파일을 올리지 않았어요.')
 }
 function status(s,message){
  let out=message?'<p class="drvInfo">'+message+'</p>':'';
  if(!s.enabled)out+='<b>매일 한 번, 내 구글 드라이브에</b><p>'+hint()+'</p>'+terms+btn('drvSetup','자동 백업 설정하기')+facts+
   '<p class="drvFine">처음 한 번 학원 전용 구글 연결 파일이 필요해요. 구글 드라이브의 남은 용량을 사용해요.</p>';
  else out+='<div class="drvInfo"><b>'+esc(s.email)+'</b><p>매일 00시 10분 · 한국 시간</p>마지막 저장<br><b>'+(s.last?when(s.last):'아직 저장되지 않았어요')+'</b></div>'+
   (s.warning?'<p class="drvError" role="alert">'+esc(s.warning)+'</p>':'')+
   (s.busy?'<p>작업이 진행 중이에요.</p>':s.warning?btn('drvRun','다시 시도'):'')+
   (s.folder?ext('https://drive.google.com/drive/folders/'+encodeURIComponent(s.folder),'백업 폴더 열기'):'')+
   (local()?'<p>'+hint()+'</p>':'')+'<p>출석 기록 2년 · 자동 사본 최근 30일</p>'+facts+btn('drvRefresh','상태 새로고침')+
   '<details'+(s.warning?' open':'')+'><summary>연결 관리</summary>'+btn('drvSetup','같은 계정 다시 연결')+btn('drvUnlink','자동 백업 끄기')+'</details>';
  draw(out+btn('drvHome','백업 및 복원으로'));
  $('#drvHome').onclick=archiveScreen;$('#drvSetup').onclick=()=>setup(s.enabled);
  if($('#drvRefresh'))$('#drvRefresh').onclick=()=>open();
  if($('#drvRun'))$('#drvRun').onclick=()=>task('driveRetry',{},'백업을 저장하고 확인하고 있어요.');
  if($('#drvUnlink'))$('#drvUnlink').onclick=()=>draw('<b>자동 백업을 끌까요?</b><p>'+esc(s.email)+' 연결 정보를 지워요. 이미 저장한 파일은 남고, 이 폴더의 30일 자동 정리도 멈춰요. 원본 출석부는 그대로예요.</p>',()=>task('driveDisconnect',{confirm:true}),'연결 해제')
 }
 function setup(reconnect){
  const base='https://console.cloud.google.com/';
  draw('<b>1. 우리 학원 전용 연결 파일 준비</b><p>학원 소유 구글 계정으로 처음 한 번 설정하세요. 휴대폰에서는 크롬이나 사파리로 열어 주세요.</p>'+
   '<details '+(reconnect?'':'open')+'><summary>연결 파일 만드는 순서</summary><ol>'+
   '<li>'+ext(base+'projectcreate','무료 프로젝트 만들기')+'에서 학원 전용 프로젝트를 만들고, 아래 링크마다 같은 프로젝트를 선택해요.</li>'+
   '<li>'+ext(base+'apis/library/drive.googleapis.com','Google Drive API')+'에서 ‘사용’을 누르세요.</li>'+
   '<li>'+ext(base+'auth/overview','Google 인증 플랫폼')+'에서 앱 이름과 연락처를 입력하세요. 개인 구글 계정은 ‘외부’를 선택하고 데이터 액세스 권한은 <code>drive.file</code>만 사용해요.</li>'+
   '<li>외부 앱을 테스트할 때는 대상에 본인 이메일을 추가하세요. 테스트 모드는 연결이 보통 7일 뒤 만료돼요. 지속해서 쓰려면 구글 요건을 확인하고 프로덕션으로 전환하세요.</li>'+
   '<li>'+ext(base+'auth/clients','클라이언트 만들기')+'에서 <b>'+(local()?'데스크톱 앱':'웹 애플리케이션')+'</b>을 선택하세요.'+
    (local()?'':" 아래 주소를 ‘승인된 리디렉션 URI’에 정확히 추가하세요."+'<input id="drvUri" aria-label="리디렉션 주소" readonly value="'+esc(location.origin+'/')+'">'+btn('drvCopy','주소 복사'))+
    '</li><li>만든 직후 JSON 파일을 다운로드하세요. 이 파일은 학원 출석부에서만 열고 공유하지 마세요.</li></ol></details>'+
   '<label>구글 연결 파일 (.json)<input id="drvJson" type="file" accept=".json,application/json" required></label>'+
   '<p>연결 정보는 우리 학원의 저장소에 암호화해 보관해요. 기본 무료 등급을 유지하세요. 카드 등록이나 유료 업그레이드를 요구하면 중단하세요.</p>'+
   '<label class="drvCheck"><input type="checkbox" required>학원 전용 프로젝트의 결제 미연결과 드라이브 여유 공간을 확인했어요.</label>',async()=>{
    const file=$('#drvJson').files[0];let conf;
    try{if(file.size>32768)throw Error();conf=JSON.parse(await file.text())[local()?'installed':'web']}catch{}
    if(!conf?.client_id||!conf.client_secret)return error('구글에서 받은 '+(local()?'데스크톱 앱':'웹 애플리케이션')+'용 JSON 파일을 선택하세요.');
    if(!local()&&!conf.redirect_uris?.includes(location.origin+'/'))return error('학원 주소가 다른 파일이에요. 승인된 리디렉션 URI에 마지막 /까지 등록하고 파일을 다시 받으세요.');
    const {url}=await rpc('driveBegin',{client:conf.client_id,secret:conf.client_secret,free:true});
    if(new URL(url).origin!=='https://accounts.google.com')throw Error('구글 로그인 주소를 확인하세요.');
    if(modal.open&&$('#drvJson')?.files[0]===file)location.assign(url)
   },'구글 계정 선택하기');
  if($('#drvCopy'))$('#drvCopy').onclick=async e=>{
   const b=e.currentTarget;try{await navigator.clipboard.writeText($('#drvUri').value);b.textContent='복사했어요'}catch{$('#drvUri').select();b.textContent='선택한 주소를 복사해 주세요'}
  }
 }
 const b64=arr=>btoa(String.fromCharCode(...arr));
 async function credentials(pass){
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass.normalize('NFC')),'PBKDF2',false,['deriveBits']);
  const raw=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},base,256);
  return {salt:b64(salt),key:b64(new Uint8Array(raw))}
 }
 function confirmDrive(s){
  draw('<b>2. 저장할 계정을 확인하세요</b><div class="drvInfo">'+esc(s.review)+'</div>'+
   (s.enabled?'<p>기존 파일 비밀번호와 폴더를 유지해요.</p>':
    '<label>자동 백업 파일 비밀번호<input id="drvPw" type="password" minlength="12" maxlength="128" autocomplete="new-password" required></label>'+
    '<label>비밀번호 확인<input id="drvPw2" type="password" minlength="12" maxlength="128" autocomplete="new-password" required></label>'+
    '<p>로그인과 다른 12자 이상을 정하고 따로 보관하세요. 잊으면 복원할 수 없어요. 학원 서버에는 자동 암호화에 필요한 키를 보호해 보관해요.</p>')+
   terms+'<label class="drvCheck"><input type="checkbox" required>이 계정에 매일 저장하고 30일이 지난 자동 사본은 삭제하는 데 동의해요.</label>'+btn('drvCancel','취소'),async()=>{
    const args={consent:true,reviewId:s.reviewId};
    if(!s.enabled){
     const pass=$('#drvPw').value;
     if(Array.from(pass.normalize('NFC').trim()).length<12)return error('파일 비밀번호를 12자 이상 입력하세요.');
     if(pass!==$('#drvPw2').value)return error('두 비밀번호가 달라요.');
     const n=serial;
     Object.assign(args,await credentials(pass));
     if(n!==serial||!modal.open||!$('#drvPw'))return
    }
    return task('driveEnable',args,'첫 파일을 저장하고 드라이브에서 확인하고 있어요.')
   },s.enabled?'연결 갱신하기':'지금 첫 백업 시작하기');
  $('#drvCancel').onclick=()=>task('driveCancel')
 }
 return {open,returned,notice,reset}
})();
