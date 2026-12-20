'use strict';
const $=s=>document.getElementById(s);let secret=null,recovery=null,copied=false,busy=false;
const repo=ondaInstall.confirmedRepo(location);
 // Manual reveal is available even when a remote browser reports clipboard success.
 const revealCode=document.createElement('button');
 revealCode.type='button';revealCode.id='revealCode';revealCode.className='outline';
 revealCode.textContent='설치 코드 직접 보기';revealCode.setAttribute('aria-controls','manual');revealCode.setAttribute('aria-expanded','false');
 $('copyCode').insertAdjacentElement('afterend',revealCode);
 function showManual(show){
  $('manual').hidden=!show;$('boot').value=show&&secret?secret:'';
  revealCode.textContent=show?'설치 코드 숨기기':'설치 코드 직접 보기';
  revealCode.setAttribute('aria-expanded',String(show));
 }
 revealCode.onclick=()=>{
  if(!secret||!$('savedRecovery').checked)return;
  const show=$('manual').hidden;showManual(show);
  if(show){$('boot').focus();$('boot').select();$('status').textContent='설치 코드를 전체 선택해 복사하고 Cloudflare의 ONDA_BOOT에 붙여 넣으세요.'}
 };
function render(stage){
 for(const [i,id] of ['prepare','registration','install','complete'].entries())$(id).hidden=id!==stage;
 const n=['prepare','registration','install','complete'].indexOf(stage)+1;
 for(let i=1;i<=3;i++){const s=$('step'+i);if(i===n)s.setAttribute('aria-current','step');else s.removeAttribute('aria-current')}
}
function enable(){
 $('copyCode').disabled=!$('savedRecovery').checked;revealCode.disabled=!$('savedRecovery').checked;if(!$('savedRecovery').checked)showManual(false);
 const ok=!!repo&&copied&&$('savedRecovery').checked;
 $('deploy').classList.toggle('disabled',!ok);$('deploy').setAttribute('aria-disabled',String(!ok));
 if(ok)$('deploy').href='https://deploy.workers.cloudflare.com/?url='+encodeURIComponent(repo);
 else $('deploy').removeAttribute('href');
}
function wipe(){secret=recovery=null;copied=false;$('boot').value='';$('recovery').textContent='';$('schoolText').textContent='';$('schoolCode').textContent='';$('savedRecovery').checked=false;showManual(false);$('status').textContent='';$('createForm').reset();enable()}
$('checkedFree').onchange=()=>$('next').disabled=!$('checkedFree').checked;
$('next').onclick=()=>{if($('checkedFree').checked)render('registration')};
$('back').onclick=()=>{if(!busy){wipe();render('prepare')}};
$('createForm').onsubmit=async e=>{
 e.preventDefault();if(busy)return;busy=true;$('generate').disabled=true;$('generate').textContent='암호화하고 있어요…';$('createError').textContent='';
 try{
  const result=await ondaInstall.makeBootstrap($('school').value,$('password').value,$('again').value);
  secret=JSON.stringify(result.boot);recovery=result.recovery;
  $('schoolText').textContent=result.boot.label;$('schoolCode').textContent=result.boot.code;$('recovery').textContent=recovery;
  $('password').value=$('again').value='';$('savedRecovery').checked=false;copied=false;enable();
  $('publishState').textContent=repo?'무료 서버 설치 화면은 Cloudflare에서 직접 열려요.':'아직 공개 배포 주소가 연결되지 않은 설치 안내입니다. 설치 코드 생성만 시험할 수 있어요.';
  render('install');
 }catch(e){$('createError').textContent=e.message||'설치 코드를 만들지 못했어요.'}finally{busy=false;$('generate').disabled=false;$('generate').textContent='설치 코드 만들기'}
};
$('savedRecovery').onchange=enable;
$('copyRecovery').onclick=async()=>{try{await navigator.clipboard.writeText(recovery);$('status').textContent='복구 코드를 복사했어요.'}catch{$('status').textContent='복구 코드를 길게 눌러 복사해 주세요.'}};
$('copyCode').onclick=async()=>{
 if(!secret||!$('savedRecovery').checked)return;
 try{await navigator.clipboard.writeText(secret);copied=true;$('status').textContent='설치 코드를 복사했어요. 붙여넣기가 안 되면 ‘설치 코드 직접 보기’를 누르세요.'}
 catch{showManual(true);$('boot').focus();$('boot').select();copied=false;$('status').textContent='직접 전체 선택 및 복사 후 설치를 진행해 주세요.'}
 enable()
};
$('manualCopied').onclick=()=>{if(secret&&$('savedRecovery').checked){copied=true;$('status').textContent='설치 코드를 직접 복사했어요. Cloudflare에서 붙여 넣으세요.';enable()}};
$('deploy').onclick=e=>{if(!repo||!copied||!$('savedRecovery').checked)e.preventDefault()};
$('clear').onclick=()=>{wipe();render('complete')};
$('restart').onclick=()=>{wipe();$('checkedFree').checked=false;$('next').disabled=true;render('prepare')};
window.addEventListener('pagehide',()=>{wipe()});
