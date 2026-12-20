'use strict';
function pcEdition(){return location.hostname==='127.0.0.1'}
function independentGate(){
 const starter=new URLSearchParams(location.hash.slice(1)).get('start');
 if(starter==='director'||(starter&&/^[A-Z0-9]{3,8}$/.test(starter))){
  $('#loginName').value='director';
  history.replaceState(null,'',location.pathname+location.search)
 }
 $('#gate').insertAdjacentHTML('beforeend','<details id="ownerHelp"><summary>비밀번호를 잊으셨나요?</summary><p>선생님은 원장님께 변경을 요청하세요. 원장님은 설치할 때 저장한 복구 코드를 사용하세요.</p><form id="recoveryForm"><label>원장님 복구 코드<input type="password" autocomplete="off" required maxlength="66" id="recKey"></label><label>새 비밀번호 · 6자 이상<input type="password" required minlength="6" maxlength="128" autocomplete="new-password" id="recPass"></label><label>새 비밀번호 확인<input type="password" required minlength="6" maxlength="128" autocomplete="new-password" id="recRepeat"></label><button class="primary">비밀번호 변경</button><span id="recErr" role="alert"></span></form></details>');
 $('#recoveryForm').onsubmit=async e=>{
  e.preventDefault();const f=e.currentTarget,b=f.querySelector('button'),out=$('#recErr');
  if(Array.from($('#recPass').value.normalize('NFC').trim()).length<6){out.textContent='새 비밀번호는 6자 이상으로 정해 주세요.';return}
  if($('#recPass').value!==$('#recRepeat').value){out.textContent='새 비밀번호가 서로 달라요.';return}
  try{
   b.disabled=true;
   const result=await rpc('recoverOwner',{password:$('#recPass').value,recovery:$('#recKey').value});
   f.reset();$('#ownerHelp').open=false;$('#loginName').value=result.login;
   $('#password').value='';$('#authErr').textContent='비밀번호를 변경했어요. 새 비밀번호로 로그인하세요.';$('#password').focus()
  }catch(e){out.textContent=e.message}finally{b.disabled=false}
 }
}
async function archiveCipher(pass,buf,opening){
 const enc=new TextEncoder(),prefix=enc.encode('ONDA1');
 if(opening&&(buf.length<50||!prefix.every((x,i)=>buf[i]===x)))throw Error('독립판에서 받은 .onda 파일을 선택하세요.');
 const salt=opening?buf.slice(5,21):crypto.getRandomValues(new Uint8Array(16));
 const iv=opening?buf.slice(21,33):crypto.getRandomValues(new Uint8Array(12));
 const base=await crypto.subtle.importKey('raw',enc.encode(pass.normalize('NFC')),'PBKDF2',false,['deriveKey']);
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const spec={name:'AES-GCM',iv,additionalData:prefix};
 if(opening){
  try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await crypto.subtle.decrypt(spec,key,buf.slice(33))))}
  catch{throw Error('파일 비밀번호가 다르거나 파일이 손상됐어요.')}
 }
 return new Blob([prefix,salt,iv,await crypto.subtle.encrypt(spec,key,buf)],{type:'application/octet-stream'})
}
function archiveScreen(){
 show('백업 및 복원','<p>학생 명단, 시간표, 출결과 보강 기록을 한 파일에 담아요. 선생님 메시지와 확인 기록은 포함되지 않아요. 선생님 계정과 학부모 공유 링크는 새로 만들어 주세요.</p><button type="button" id="driveSettings" class="outline">구글 드라이브 자동 백업</button><div class="explain">직접 내려받은 파일은 자동으로 지워지지 않아요. 원장님만 접근할 수 있는 곳에 보관하고 오래된 파일은 직접 지워 주세요.</div><button class="primary" id="takeArchive" type="button">백업 파일 받기</button><button class="outline" type="button" id="openArchive">빈 출석부에 복원하기</button>');
 $('#driveSettings').onclick=()=>ondaDrive.open();
 $('#takeArchive').onclick=()=>archiveForm(false);
 if(account?.features)$('#openArchive').replaceWith(Object.assign(document.createElement('p'),{textContent:'기존 기록을 옮기려면 새로 설치한 출석부의 처음 설정 화면에서 ‘백업 파일로 복원’을 선택하세요. 이 학원의 기록은 덮어쓰지 않아요.'}));
 else $('#openArchive').onclick=()=>archiveForm(true)
}
function archiveForm(opening){
 const summary=opening?'<p>선생님과 수업을 등록하기 전, 새 출석부에서만 복원할 수 있어요. 복원할 파일을 골라 주세요.</p><label>백업 파일<input type="file" required id="arcFile" accept=".onda"></label>':'<p>파일을 열 때 쓸 비밀번호를 6자 이상으로 정해 주세요. 잊으면 파일을 열 수 없어요. 출석부 로그인 비밀번호와 다르게 정해 주세요.</p>';
 let busy=false;
 show(opening?'백업 파일 열기':'백업 파일 받기',summary+'<label>파일 비밀번호<input id="arcPassword" type="password" minlength="6" maxlength="128" required autocomplete="new-password"></label>'+(opening?'':'<label>비밀번호 확인<input id="arcConfirm" type="password" minlength="6" maxlength="128" required autocomplete="new-password"></label>'),async()=>{
  if(busy)return;
  const b=modal.querySelector('[type=submit]'),pass=$('#arcPassword').value;
  // Keep pre-existing encrypted files readable, including old UTF-16 passwords.
  if((opening?pass.trim().length:Array.from(pass.normalize('NFC').trim()).length)<6)return error('파일 비밀번호를 6자 이상 입력해 주세요.');
  if(!opening&&pass!==$('#arcConfirm').value)return error('두 비밀번호가 달라요. 같은 비밀번호를 다시 적어 주세요.');
  b.disabled=busy=true;error('파일을 확인하고 있어요.');
  try{
   if(opening){
    const file=$('#arcFile').files[0];
    if(!file||file.size>11998500)throw Error('12MB 미만의 .onda 파일을 선택하세요.');
    const archive=await archiveCipher(pass,new Uint8Array(await file.arrayBuffer()),true);
    const preview=await rpc('restore',{archive,rev:account.rev});
    if(!modal.open||!b.isConnected)return;
    show('복원 전 확인','<p><b>'+esc(preview.label)+'</b> · 수업 기록 '+preview.rows+'건</p><p>'+esc(new Date(preview.created).toLocaleString('ko-KR'))+'에 받은 파일이에요. 2년 보관 기준을 적용해요. 현재 학원명과 원장님 계정은 유지해요.</p>',async()=>{
     const ok=modal.querySelector('[type=submit]');ok.disabled=true;
     try{await rpc('restore',{archive,rev:preview.rev,confirm:true});try{if(!pcEdition())sessionStorage.setItem('openSchoolLink','1')}catch{}location.reload()}catch(e){if(ok.isConnected){error(e.message);ok.disabled=false}}
    },'이 출석부에 복원')
   }else{
    const bytes=new TextEncoder().encode(JSON.stringify(await rpc('backup')));
    if(bytes.length>11998000)throw Error('복원 가능한 크기를 넘었어요. 출석부를 그대로 두고 관리자에게 문의해 주세요.');
    const file=await archiveCipher(pass,bytes,false);
    if(!modal.open||!b.isConnected)return;
    const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='온다출석부_'+new Date(Date.now()+32400000).toISOString().slice(0,10)+'.onda';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);modal.close();toast('다운로드 폴더에 .onda 파일이 있는지 확인하세요.')
   }
  }catch(e){if(b.isConnected)error(e.message)}finally{b.disabled=busy=false}
 },opening?'파일 내용 확인':'암호화해서 받기')
}
