'use strict';
(function(root){
 const encoder=new TextEncoder();
 const bytes=n=>crypto.getRandomValues(new Uint8Array(n));
 const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
 // Same wire format as the independent edition's existing password verifier.
 async function makeBootstrap(label,password,repeat){
  label=String(label||'').normalize('NFC').trim();
  if(!label||label.length>40||/[<>\x00-\x1f]/.test(label))throw Error('학원 이름을 40자 이내로 적어 주세요.');
  if(typeof password!=='string'||Array.from(password.normalize('NFC').trim()).length<6||password.length>128)throw Error('원장님 비밀번호를 6자 이상 128자 이하로 입력해 주세요.');
  if(password!==repeat)throw Error('두 비밀번호가 달라요. 같은 비밀번호를 다시 적어 주세요.');
  if(!crypto.subtle||!crypto.randomUUID)throw Error('보안 연결이 필요해요. HTTPS 설치 안내를 브라우저에서 다시 열어 주세요.');
  const salt=crypto.randomUUID();
  let key=encoder.encode(password.normalize('NFC'));
  for(let i=0;i<6;i++){
   const k=await crypto.subtle.importKey('raw',key,'PBKDF2',false,['deriveBits']);
   key=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encoder.encode(salt+':'+i),iterations:100000},k,256));
  }
  const recovery=hex(bytes(20)).toUpperCase();
  const code=hex(bytes(3)).toUpperCase();
  const boot={label,code,login:'director',hash:'v1$'+salt+'$'+btoa(String.fromCharCode(...key)),marker:hex(bytes(16)),recovery:hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(recovery))))};
  return {boot,recovery:recovery.match(/.{8}/g).join('-')};
 }
 function confirmedRepo(location){
  // Only a project's published GitHub Pages origin can activate the deployment.
  // No user-supplied URL or password-bearing URL parameters.
  const m=location.hostname.match(/^([a-z0-9][a-z0-9-]*)\.github\.io$/i);
  const r=location.pathname.split('/').filter(Boolean)[0];
  if(location.protocol!=='https:'||!m||!r||!/^[-a-zA-Z0-9_.]+$/.test(r)||r==='.'||r==='..')return null;
  return 'https://github.com/'+m[1]+'/'+r;
 }
 root.ondaInstall={makeBootstrap,confirmedRepo};
})(globalThis);
