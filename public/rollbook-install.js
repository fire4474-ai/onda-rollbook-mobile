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
 const openLink=document.getElementById('schoolOpen'),card=document.getElementById('schoolCard');
 const heading=document.getElementById('schoolLinkTitle'),send=document.getElementById('schoolSend');
 const meta=document.querySelector('meta[name="school-card"]');
 const label=document.querySelector('meta[property="og:site_name"]')?.content;
 const imageURL=document.querySelector('meta[property="og:image"]')?.content;
 let publishing;
 if(meta?.content==='pending')share.hidden=true;
 // A fresh, detached canvas draws only the registered name, never page pixels.
 function drawCard(name){
  const canvas=document.createElement('canvas');
  canvas.width=1200;canvas.height=600;
  const c=canvas.getContext('2d',{alpha:false});
  const bg=c.createLinearGradient(0,0,1200,600);
  bg.addColorStop(0,'#132d47');bg.addColorStop(1,'#105754');
  c.fillStyle=bg;c.fillRect(0,0,1200,600);
  const path=(d,color)=>{c.fillStyle=color;c.fill(new Path2D(d))};
  path('M0 535 C300 465 620 690 1200 412V600H0Z','#ffffff0d');
  path('M0 590 C420 445 720 705 1200 495V600H0Z','#ffffff0f');
  const box=(x,y,w,h,r,fill)=>{
   c.fillStyle=fill;
   if(!c.roundRect){c.fillRect(x,y,w,h);return}
   c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
  };
  c.save();c.translate(959,297);c.rotate(0.09);
  box(-142,-128,284,274,38,'#06293666');
  box(-142,-142,284,274,38,'#fcf9f0');
  box(-142,-142,284,82,[38,38,0,0],'#efca83');
  for(const x of [-77,55])box(x,-170,22,60,11,'#fff6dd');
  c.lineWidth=27;c.lineCap='round';c.lineJoin='round';c.strokeStyle='#107761';
  c.stroke(new Path2D('M-60 30 L-15 72 L64 -10'));
  c.restore();
  path('M1111 353Q1116 405 1164 409Q1116 413 1111 463Q1106 413 1058 409Q1106 405 1111 353','#f0cb87');
  const font=(size,weight=700)=>{c.font=weight+' '+size+'px -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",sans-serif'};
  const letters=typeof Intl.Segmenter==='function'
   ?Array.from(new Intl.Segmenter('ko').segment(name),x=>x.segment):Array.from(name);
  let lines,size;
  for(size=96;size>=30;size-=2){
   font(size);lines=[''];
   for(const ch of letters){
    const i=lines.length-1;
    if(lines[i]&&c.measureText(lines[i]+ch).width>690)lines.push(ch);
    else lines[i]+=ch
   }
   if(lines.length<=2&&lines.length*size<=156)break
  }
  if(lines.length===2){
   // Prefer a balanced break between words for longer names.
   let best=Infinity;
   for(let i=1;i<letters.length;i++){
    const a=letters.slice(0,i).join('').trim(),b=letters.slice(i).join('').trim();
    const w=c.measureText(a).width,h=c.measureText(b).width;
    if(!w||!h||Math.max(w,h)>690)continue;
    const score=Math.abs(w-h)+(/\s/u.test(letters[i-1]+letters[i])?0:600);
    if(score<best){best=score;lines=[a,b]}
   }
  }
  c.fillStyle='#fffdf8';c.textBaseline='middle';
  lines.forEach((line,i)=>c.fillText(line.trim(),78,219-(lines.length-1-i)*size*1.16,690));
  font(102);c.fillStyle='#f1ce8e';c.fillText('출석부',76,345);
  font(34,500);c.fillStyle='#d2e8e6';c.fillText('오늘 수업과 보강 일정을 한눈에',81,463);
  for(const quality of [.92,.8,.65]){
   const jpeg=canvas.toDataURL('image/jpeg',quality);
   if(jpeg.startsWith('data:image/jpeg;base64,')&&jpeg.length<180000)return jpeg.split(',')[1]
  }
  throw Error('card')
 }
 async function prepare(){
  if(meta?.content==='ready')return true;
  if(!meta||!label||!account||demo||account.role!=='director'||account.school!==label)return false;
  if(!publishing)publishing=(async()=>{
   try{
    const result=await rpc('saveSchoolCard',{label,jpeg:drawCard(label)});
    if(result.ready){meta.content='ready';share.hidden=false}
    return !!result.ready
   }catch{return false}
  })().finally(()=>{publishing=null});
  return publishing
 }
 const title=()=>(label||account?.school||'학원')+' 출석부';
 function showLink(){
  openLink.href=origin;heading.textContent=title();linkBox.value=origin;
  send.hidden=typeof navigator.share!=='function';
  help('우리 학원 출석부 링크',true);
  note.scrollIntoView({block:'nearest'});
  prepare().then(ready=>{
   if(ready&&imageURL){
    card.onload=()=>{card.hidden=false};
    card.onerror=()=>{card.hidden=true};
    card.src=imageURL
   }else if(!note.hidden&&!actions.hidden&&meta){
    message.textContent='주소는 바로 쓸 수 있어요. 그림은 원장님 로그인 후 다시 확인해 주세요.'
   }
  })
 }
 window.showSchoolLink=showLink;
 window.prepareSchoolLink=()=>{
  if(!account||demo||account.role!=='director')return;
  share.hidden=false;
  try{
   if(!account.needsSetup&&sessionStorage.getItem('openSchoolLink')==='1'){
    sessionStorage.removeItem('openSchoolLink');showLink();return
   }
  }catch{}
  void prepare()
 };
 if(typeof account!=='undefined'&&account)window.prepareSchoolLink();
 share.onclick=showLink;
 send.onclick=async()=>{
  try{await navigator.share({title:title(),url:origin})}
  catch(e){if(e?.name!=='AbortError'){message.textContent='주소를 복사해 선생님께 보내세요.';linkBox.select()}}
 };
 document.getElementById('rollbookHelpClose').onclick=()=>{clearTimeout(opening);note.hidden=true};
 document.getElementById('rollbookCopyLink').onclick=async()=>{
  try{await navigator.clipboard.writeText(origin);message.textContent='출석부 주소를 복사했어요.'}
  catch{linkBox.focus();linkBox.select()}
 }
})();
