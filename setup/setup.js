'use strict';
const $=id=>document.getElementById(id),box=$('box');
const esc=x=>String(x??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const token=location.hash.slice(1);
const external=(href,label)=>'<a rel="noopener noreferrer" target="_blank" href="'+esc(href)+'">'+label+' ↗</a>';
const title=(k,h,p='')=>'<div class="eyebrow">'+k+'</div><h1>'+h+'</h1>'+(p?'<p>'+p+'</p>':'');
const art='<svg class="hero" viewBox="0 0 130 120" aria-hidden="true"><circle cx="65" cy="60" r="55" fill="#ecf5f1"/><rect x="12" y="23" width="88" height="81" rx="15" fill="#f0d092" transform="rotate(-12 56 65)"/><g transform="rotate(5 69 60)" stroke="#203d52" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><rect x="25" y="22" width="86" height="81" rx="15" fill="white"/><path d="M26 44H110M44 14V30M90 14V30"/><path d="M48 72l13 12 25-26" fill="none" stroke="#188261" stroke-width="7"/></g><path d="M112 7q0 10 11 11-11 1-11 11-1-10-12-11 11-1 12-11Z" fill="#c29951"/></svg>';
const icon=kind=>'<span class="ico"><svg aria-hidden="true" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">'+(kind==='online'?'<circle cx="13" cy="11" r="5"/><path d="M3 29v-3a9 8 0 0118 0v3H3ZM23 6a5 5 0 010 10m2 4c6 1 8 4 8 9h-7"/>':'<rect x="3" y="5" width="30" height="21" rx="3"/><path d="M18 26v5m-7 0h14M13 15l4 4 7-8"/>')+'</svg></span>';
const pick=(kind,label,desc,tag)=>'<button class="pick '+kind+'" data-do="'+kind+'">'+icon(kind)+'<span><strong>'+label+'</strong>'+(tag?'<span class="chip">'+tag+'</span>':'')+'<small>'+desc+'</small></span><span class="arrow">›</span></button>';
const row=(act,text,back='home',backText='처음으로')=>'<div class="row"><button class="secondary" type="button" data-do="'+back+'">'+backText+'</button><button class="primary" '+(act?'type="button" data-do="'+act+'"':'type="submit"')+'>'+text+'</button></div>';
const check=(key,label)=>'<label class="check"><input type="checkbox" name="'+key+'" required><span>'+label+'</span></label>';
const dash='https://dash.cloudflare.com/';
let current={},running=false,previousLabel='';
function render(s){
 current=s;
 const cloud=s.mode==='cloud',label=esc(s.label);
 const step=['home','account','connect'].includes(s.stage)?0:s.stage==='profile'?1:2;
 $('steps').innerHTML=['사용 방법','학원 정보',s.stage==='complete'?'설치 완료':'설치 확인'].map((x,i)=>'<span class="step '+(i===step?'current':i<step?'past':'')+'" '+(step===i?'aria-current="step"':'')+'><i>'+(i<step?'✓':i+1)+'</i>'+x+'</span>').join('<em></em>');
 const warn=s.error||s.warning;
 let html='';
 if(s.progress)html='<div role="status" class="center space"><span class="spinner"></span>'+title('설치 도우미','잠시만 기다려 주세요',esc(s.progress))+'</div>';
 else switch(s.stage){
  case 'home':
   html='<div class="titleRow"><div>'+title('우리 학원 전용 출석부','어떻게 사용하실까요?','원장님과 선생님 모두 ChatGPT 가입 없이 쓸 수 있어요.')+'</div>'+art+'</div>'+
    pick('online',s.hasOnline?'우리 학원 출석부 열기':'선생님과 함께 쓰기',s.hasOnline?'저장한 학원 주소로 연결해요.':'컴퓨터와 휴대폰에서 같이 봐요.<br>원장님의 Cloudflare 무료 계정이 필요해요.','여러 기기')+
    pick('local',s.hasLocal?'이 컴퓨터의 출석부 열기':'이 컴퓨터에서만 쓰기',s.hasLocal?'이전에 저장한 출석부를 이어서 사용해요.':'가입 없이 바로 시작해요.<br>자료는 이 컴퓨터에만 저장돼요.')+
    '<p class="note space">두 방식의 자료는 따로 보관해요. 다른 방식으로 옮기려면 학원 관리에서 백업 파일을 받아 새 출석부에 복원하세요.</p>';
   break;
  case 'connect':
   html=title('선생님과 함께 쓰기','학원에서 쓸 계정을 준비하세요','Cloudflare는 출석부와 기록을 저장할 곳이에요. 원장님 한 분만 가입하면 됩니다. 개발자 계정과 연결되지 않으며, 학원마다 별도 저장소를 만들어 사용해요.')+
    '<ol><li>'+external(dash+'sign-up','무료 계정 만들기')+'를 눌러 이메일 인증까지 마치세요. 이미 가입했다면 이 단계는 건너뛰세요.</li><li>'+external(dash,'관리 화면')+'에서 <b>Workers &amp; Pages</b>의 요금제가 <b>Free</b>인지 확인하세요. 별도 도메인 구매는 필요 없어요.</li><li>아래 연결 버튼을 누르고 새 탭에서 <b>Allow(허용)</b>를 누른 뒤 이 창으로 돌아오세요.</li></ol>'+
    '<div class="callout gold"><b>Workers Free(무료)로 설치할 수 있어요.</b><br>무료 한도를 넘으면 저장이나 조회가 제한될 수 있어요. 이 도우미는 결제하거나 요금제를 올리지 않아요.</div><p class="note">연결하면 이 컴퓨터에서 Cloudflare 공식 도구를 임시로 받아 계정 확인과 출석부 설치 권한을 요청해요. Cloudflare 비밀번호는 Cloudflare에서만 입력하세요.</p>'+row('login','Cloudflare 연결하기');break;
  case 'account':
   html=title('선생님과 함께 쓰기','설치할 계정을 확인하세요')+'<form data-form="address"><label>내 Cloudflare 계정<select required name="account"><option value="">계정을 선택하세요</option>'+s.accounts.map(a=>'<option value="'+a.id+'" '+(a.id===s.account?'selected':'')+'>'+esc(a.name)+'</option>').join('')+'</select></label>'+
    (s.account&&!s.error?'<div class="callout"><b>처음 한 번만 주소를 정해 주세요.</b><p>'+external(dash+s.account+'/workers/onboarding','주소 만들러 가기')+'에서 무료 주소 뒷부분을 정해요. 예를 들어 bomsom123을 고르면 끝이 bomsom123.workers.dev가 돼요. 이미 쓰는 이름이면 숫자를 붙이세요. 완료한 뒤 이 창에서 다시 확인해 주세요.</p></div>':'<p class="note">원장님이 관리하는 학원 계정을 골라 주세요.</p>')+row('','주소 확인하기')+'</form>';break;
  case 'profile':
   html=title(cloud?'선생님과 함께 쓰기':'이 컴퓨터에서만 쓰기','우리 학원 출석부를 만들어요','처음에는 학생이 한 명도 없는 빈 출석부가 열려요.')+
    (cloud?'<div class="callout green">연결한 계정 · '+esc(s.accountName)+'</div>':'')+
    '<form data-form="review"><label>학원 이름<input required maxlength="40" name="label" placeholder="예시  봄솔학원" value="'+esc(previousLabel)+'" autocomplete="organization"></label><label>원장님 비밀번호 <small>6자 이상</small><input required name="password" type="password" autocomplete="new-password" minlength="6" maxlength="128"></label><label>비밀번호 한 번 더<input required name="repeat" type="password" autocomplete="new-password" minlength="6" maxlength="128"></label><p class="note">원장님 아이디는 <b>director</b>(영문 소문자)예요. 학원마다 계정이 따로 만들어져요. 다른 곳에서 쓰지 않는 비밀번호로 정하세요.</p>'+row('','다음')+'</form>';break;
  case 'review':
   html=title('마지막 확인','복구 코드를 따로 보관하세요','비밀번호를 잊었을 때 이 코드로 새로 정할 수 있어요. 설치 후에는 다시 표시되지 않아요.')+
    '<div class="callout green"><strong>'+label+'</strong> · 아이디 director<span class="key" id="secret">'+esc(s.key)+'</span><button type="button" class="tiny" id="download">복구 코드 파일 받기</button></div><p class="note">복구 코드를 가진 사람은 원장님 비밀번호를 바꿀 수 있어요. 개인 보관함에 넣고 공용 컴퓨터에는 남기지 마세요.</p>'+
    (cloud?'<div class="callout"><b>'+esc(s.accountName)+'</b><p>'+external(dash+s.account+'/workers','무료 요금제 확인하러 가기')+'</p><p>설치 도우미는 요금제를 자동으로 확인할 수 없어요. 유료 계정은 사용하지 마세요.</p></div>':'')+
    '<form data-form="install">'+check('saved','복구 코드를 원장님만 볼 수 있는 곳에 보관했어요.')+
    (cloud?check('free','선택한 계정에 Workers Free라고 표시된 걸 확인했어요.')+check('publish','인터넷에 로그인 화면을 열게요. 학생 명단을 보려면 로그인이 필요해요. 학부모에게 따로 보낸 달력은 링크가 있으면 볼 수 있어요.'):'<p class="note">다른 컴퓨터나 휴대폰과 연결되지 않아요. 사용 중에는 실행 창을 열어 두세요.</p>')+row('',cloud?'우리 학원 출석부 설치':'이 컴퓨터에 만들기','edit','다시 입력')+'</form>';break;
  case 'pending':
   html=title('설치 확인 중','연결을 한 번 더 확인해 주세요')+'<div class="callout">Cloudflare에서 확인할 이름<br><b>'+esc(s.name)+'</b><p>'+external(dash+s.account+'/workers','설치 목록 확인')+'</p></div><p class="note">주소가 보이지 않으면 우선 이 컴퓨터에서 사용해도 돼요. 기록은 나중에 새 출석부에 복원할 수 있어요.</p>'+row('verify','다시 확인')+'<details class="help"><summary>설치 목록에 위 이름이 없어요</summary><p>같은 계정으로 다시 로그인해 주세요. 위 이름의 출석부가 없다고 확인될 때만 다시 만들어요. 이때 복구 코드도 새로 받아 주세요.</p><button type="button" data-do="retry">기존 설치 확인 후 다시 시작</button></details>';break;
  case 'complete':
   html=title(cloud?'여러 기기에서 사용':'이 컴퓨터에 저장',label+' 출석부가 준비됐어요','아래 버튼을 누르고 정해 두신 비밀번호로 로그인하세요.')+
    '<div class="callout green"><b>원장님 아이디 director</b>'+(cloud?'<span class="link">'+esc(s.url)+'/</span><button id="copy" type="button" class="tiny">출석부 주소 복사</button>':'')+'</div>'+
    (cloud?'<p>오늘부터 이 주소를 즐겨찾기에 저장하세요. 선생님은 <b>학원 관리 → 선생님 등록</b>에서 계정을 만든 뒤 초대하세요. 복구 코드와 원장님 비밀번호는 보내지 마세요.</p>':'<p>출석부를 쓰는 동안 <b>실행 창을 열어 두세요.</b> 다음에도 압축을 푼 폴더에서 ‘시작하기’를 누르면 돼요.</p>')+
    '<div class="row"><button data-do="home">처음으로</button><a id="launch" class="primary button" rel="noopener noreferrer" target="_blank" href="'+esc(s.url)+'/#start=director">출석부 열기 ↗</a></div><p class="note center">첫 로그인 후 과목 관리 → 학생 추가 순서로 시작하세요.</p>';break;
  default:html=title('온다 출석부','창을 닫아도 됩니다.')
 }
 box.innerHTML=html+(warn?'<div class="error" role="alert">'+esc(warn)+'</div>':'');
 if(!s.progress)box.focus({preventScroll:true});
 if($('download'))$('download').onclick=()=>{
  const body=['온다 출석부 · 원장님 전용','학원 이름  '+s.label,'아이디  director','복구 코드  '+s.key,'','로그인 화면에서 ‘비밀번호를 잊으셨나요?’를 여세요.','누구에게도 이 코드를 보내지 마세요. 백업 파일 비밀번호는 별도입니다.'].join('\r\n');
  const a=document.createElement('a');a.download='원장님전용_출석부복구코드.txt';a.href=URL.createObjectURL(new Blob(['\uFEFF',body],{type:'text/plain;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 };
 if($('copy'))$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(s.url+'/');$('copy').textContent='주소를 복사했어요'}catch{$('copy').textContent='위 주소를 길게 눌러 복사하세요'}}
}
async function send(input){
 if(running)return;
 running=true;
 try{
  if(input.action!=='status'){box.querySelectorAll('button').forEach(b=>b.disabled=true)}
  const r=await fetch('/install',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(input),cache:'no-store'});
  if(!r.ok)throw Error();
  const state=await r.json();
  if(state.progress!==current.progress||!state.progress)render(state);
  if(input.action!=='status')window.scrollTo(0,0);
  if(state.progress)setTimeout(()=>send({action:'status'}),550)
 }catch{box.innerHTML=title('연결 종료','시작하기를 다시 열어 주세요','설치 창을 닫았거나 오랫동안 사용하지 않아 연결이 끝났어요. 압축을 푼 폴더에서 다시 시작하면 돼요.')}
 finally{running=false}
}
box.onclick=e=>{const act=e.target.closest('[data-do]')?.dataset.do;if(act)send({action:act})};
box.onsubmit=e=>{
 e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));d.action=f.dataset.form;
 if(d.action==='review'){
  previousLabel=d.label;
  const short=Array.from(d.password.normalize('NFC').trim()).length<6;
  if(short||d.password!==d.repeat){
   const field=short?f.elements.password:f.elements.repeat;
   field.setCustomValidity(short?'비밀번호는 6자 이상으로 정해 주세요.':'두 비밀번호가 달라요. 같은 비밀번호를 다시 적어 주세요.');
   field.reportValidity();f.oninput=()=>field.setCustomValidity('');return
  }
 }
 if(d.action==='install')for(const k of ['saved','free','publish'])d[k]=d[k]==='on';
 send(d)
};
send({action:'status'});
