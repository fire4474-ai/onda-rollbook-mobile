'use strict';
(()=>{
 const install=document.getElementById('rollbookInstall'),share=document.getElementById('rollbookShare'),note=document.getElementById('rollbookInstallHelp'),message=document.getElementById('rollbookInstallMessage'),linkBox=document.getElementById('rollbookInstallLink');
 if(pcEdition()){install.hidden=true;share.hidden=true;return}
 const home=new URL('/',location.origin).href;
 const og=name=>document.querySelector('meta[property="og:'+name+'"]');
 const initialTag=new URL(og('url')?.content||home).searchParams.get('card')||'';
 let tag=/^[0-9a-f]{16}$/.test(initialTag)?initialTag:'';
 const linkFor=()=>home+(tag?'?card='+tag:'');
 const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const actions=document.getElementById('rollbookShareActions');
 const ua=navigator.userAgent||'';
 const kakao=/KAKAOTALK/i.test(ua),ios=/iPad|iPhone|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const android=/Android/i.test(ua);
 let pending,opening;
 function help(text,showShare=false){
  note.hidden=false;message.textContent=text;actions.hidden=!showShare;
  if(showShare)linkBox.value=linkFor();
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
  location.assign('kakaotalk://web/openExternal?url='+encodeURIComponent(home));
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
 let label=og('site_name')?.content;
 let imageURL=og('image')?.content;
 let publishing;
 if(meta?.content==='pending')share.hidden=true;
 // A fresh, detached canvas draws only the registered name, never page pixels.
 async function drawCard(name){
  const bg=new Image();
  await new Promise((resolve,reject)=>{
   bg.onload=resolve;bg.onerror=reject;
   bg.src='/school-calendar-ivory.jpg'
  });
  const canvas=document.createElement('canvas');
  canvas.width=1200;canvas.height=600;
  const c=canvas.getContext('2d',{alpha:false});
  c.drawImage(bg,0,0,1200,600);
  const font=(size,weight=900)=>{c.font=weight+' '+size+'px -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",sans-serif'};
  const width=s=>c.measureText(s).width;
  const paint=(text,center,limit)=>{
   const m=c.measureText(text);
   c.fillText(text,62,center+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,limit)
  };
  c.fillStyle='#142d46';
  const title=name+' 출석부',max=718;
  font(108);
  const size=Math.min(108,Math.floor(108*max/width(title)));
  if(size>=66){
   font(size);
   paint(title,254,max)
  }else{
   // Keep the suffix together and prefer a natural space near the midpoint.
   const letters=typeof Intl.Segmenter==='function'
    ?Array.from(new Intl.Segmenter('ko').segment(name),x=>x.segment):Array.from(name);
   font(82);
   let best=Infinity,top=name,bottom='출석부';
   for(let i=1;i<=letters.length;i++){
    const a=letters.slice(0,i).join('').trim(),b=(letters.slice(i).join('')+' 출석부').trim();
    if(!a)continue;
    const w=width(a),h=width(b);
    const penalty=i===letters.length||/\s/u.test(letters[i-1]+letters[i])?0:84;
    const score=Math.max(w,h)+penalty;
    if(score<best){best=score;top=a;bottom=b}
   }
   const fit=Math.min(82,Math.floor(82*max/Math.max(width(top),width(bottom))));
   font(fit);
   paint(top,241-fit*0.63,max);paint(bottom,241+fit*0.63,max)
  }
  c.fillStyle='#203950';font(size>=66?52:44,500);
  paint('오늘 수업과 보강 일정을 한눈에',size>=66?357:395,704);
  for(const quality of [.92,.8,.65]){
   const jpeg=canvas.toDataURL('image/jpeg',quality);
   if(jpeg.startsWith('data:image/jpeg;base64,')&&jpeg.length<180000)return jpeg.split(',')[1]
  }
  throw Error('card')
 }
 // Changing the displayed name never changes the school's permanent address.
 window.schoolShareURL=linkFor;
 window.prepareRenameCard=async(previous,name)=>{
  if(!meta||label!==previous)throw Error('새로고침 후 학원 이름을 다시 확인해 주세요.');
  const expected=tag;
  try{return {tag:expected,jpeg:await drawCard(name)}}
  catch{throw Error('새 공유 그림을 만들지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.')}
 };
 window.applySchoolLink=info=>{
  if(!meta||!info.label||!/^(?:[0-9a-f]{16})?$/.test(info.tag))return;
  tag=info.tag;label=info.label;
  const image=new URL(imageURL);
  if(tag)image.searchParams.set('card',tag);else image.searchParams.delete('card');
  imageURL=image.href;
  const caption=label+' 출석부';
  meta.content=info.ready?'ready':'pending';
  og('url').content=linkFor();og('image').content=imageURL;og('site_name').content=label;
  og('title').content=caption;og('image:alt').content=caption;
  for(const key of ['twitter:title','apple-mobile-web-app-title','twitter:image:alt','twitter:image']){
   const el=document.querySelector('meta[name="'+key+'"]');
   if(el)el.content=key==='twitter:image'?imageURL:caption
  }
  card.hidden=true;card.removeAttribute('src');card.alt=caption;
  openLink.href=linkFor();linkBox.value=linkFor();heading.textContent=caption;
  if(!note.hidden&&!actions.hidden)showLink()
 };
 let refreshing;
 window.syncSchoolLink=()=>{
  if(!meta||!account||demo||label===account.school||refreshing)return;
  const expected=account.school;
  refreshing=rpc('schoolLink').then(info=>{
   if(!demo&&account?.school===expected&&info.label===expected)window.applySchoolLink(info)
  }).catch(()=>{}).finally(()=>{refreshing=null})
 };
 async function prepare(){
  if(meta?.content==='ready')return true;
  if(!meta||!label||!account||demo||account.role!=='director'||account.school!==label)return false;
  if(!publishing)publishing=(async()=>{
   try{
    const current=label,revision=tag,jpeg=await drawCard(current);
    if(!account||demo||account.role!=='director'||account.school!==current||current!==label||revision!==tag)return false;
    const result=await rpc('saveSchoolCard',{label:current,jpeg});
    if(current!==label||revision!==tag)return false;
    if(result.ready){meta.content='ready';share.hidden=false}
    return !!result.ready
   }catch{return false}
  })().finally(()=>{publishing=null});
  return publishing
 }
 const title=()=>(label||account?.school||'학원')+' 출석부';
 function showLink(){
  const requested=linkFor();
  openLink.href=requested;heading.textContent=title();linkBox.value=requested;
  send.hidden=typeof navigator.share!=='function';
  help('우리 학원 출석부 링크',true);
  note.scrollIntoView({block:'nearest'});
  prepare().then(ready=>{
   if(requested!==linkFor())return;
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
  try{await navigator.share({title:title(),url:linkFor()})}
  catch(e){if(e?.name!=='AbortError'){message.textContent='주소를 복사해 선생님께 보내세요.';linkBox.select()}}
 };
 document.getElementById('rollbookHelpClose').onclick=()=>{clearTimeout(opening);note.hidden=true};
 document.getElementById('rollbookCopyLink').onclick=async()=>{
  try{await navigator.clipboard.writeText(linkFor());message.textContent='출석부 주소를 복사했어요.'}
  catch{linkBox.focus();linkBox.select()}
 }
})();
