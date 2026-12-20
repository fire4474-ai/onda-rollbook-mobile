'use strict';
(()=>{
 const install=document.getElementById('rollbookInstall'),share=document.getElementById('rollbookShare'),note=document.getElementById('rollbookInstallHelp'),message=document.getElementById('rollbookInstallMessage'),linkBox=document.getElementById('rollbookInstallLink');
 if(pcEdition()){install.hidden=true;share.hidden=true;return}
 const origin=new URL('/',location.origin).href;
 const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const actions=document.getElementById('rollbookShareActions');
 const ua=navigator.userAgent||'';
 const kakao=/KAKAOTALK/i.test(ua),ios=/iPad|iPhone|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const android=/Android/i.test(ua);
 let pending,opening;
 function help(text,showShare=false){
  note.hidden=false;message.textContent=text;actions.hidden=!showShare;
  if(showShare)linkBox.value=origin;
 }
 function manualKakao(){
  help(ios?'카톡 주소창을 눌러 Safari에서 열어 주세요.':'카톡 오른쪽 아래 ⋮ 메뉴에서 ‘다른 브라우저로 열기’를 선택해 주세요.')
 }
 function browserHelp(){
  if(ios)return help('Safari의 공유 메뉴에서 ‘홈 화면에 추가’를 누르세요.');
  if(android)return help('브라우저의 ⋮ 메뉴에서 ‘앱 설치’ 또는 ‘홈 화면에 추가’를 눌러 주세요.');
  help('주소창 옆 설치 아이콘이나 브라우저 메뉴에서 앱 설치를 선택하세요.');
 }
 function openExternal(){
  note.hidden=true;clearTimeout(opening);
  opening=setTimeout(()=>{if(!document.hidden)manualKakao()},1800);
  location.assign('kakaotalk://web/openExternal?url='+encodeURIComponent(origin));
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(opening)});
 window.addEventListener('pagehide',()=>clearTimeout(opening));
 if(standalone)install.hidden=true;
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pending=e});
 window.addEventListener('appinstalled',()=>{pending=null;install.hidden=true;note.hidden=true});
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/rollbook-sw.js',{scope:'/'}).catch(()=>{});
 install.onclick=async()=>{
  if(standalone)return;
  if(kakao)return openExternal();
  if(pending){
   const p=pending;pending=null;note.hidden=true;
   try{await p.prompt();await p.userChoice;return}catch{}
  }
  browserHelp()
 };
 share.onclick=async()=>{
  if(navigator.share){
   try{await navigator.share({title:'온다 출석부 · 선생님 로그인',url:origin});return}catch(e){if(e?.name==='AbortError')return}
  }
  try{await navigator.clipboard.writeText(origin);help('선생님 로그인 링크를 복사했어요. 카톡에 붙여넣어 보내세요.',true)}
  catch{help('주소를 복사해 선생님께 카톡으로 보내세요.',true);linkBox.focus();linkBox.select()}
 };
 document.getElementById('rollbookHelpClose').onclick=()=>{clearTimeout(opening);note.hidden=true};
 document.getElementById('rollbookCopyLink').onclick=async()=>{
  try{await navigator.clipboard.writeText(origin);message.textContent='출석부 주소를 복사했어요.'}
  catch{linkBox.focus();linkBox.select()}
 }
})();
