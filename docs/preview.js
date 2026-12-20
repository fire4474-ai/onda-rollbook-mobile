'use strict';
// Local practice only. No storage, network access, login or backup file picker.
const $=s=>document.querySelector(s);
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const demo=false,cycle=0,account={school:'연습 학원',needsSetup:true,stamp:'preview',rev:0};
let selectedSub=-1,saving=false;
function archiveForm(){document.querySelector('.asError').textContent='연습 화면에서는 파일을 열지 않아요. 실제 설치 후 첫 단계에서 복원해 주세요.'}
async function rpc(action,values){return values}
function receive({courses,features}){
 for(const c of courses){const item=document.createElement('li');item.textContent=c.name+' · '+c.minutes+'분 · '+c.rooms.join(', ');$('#picked').append(item)}
 const labels=[features.video&&'화상수업',features.camp&&'특강 시간표',features.mail&&'선생님 메시지'].filter(Boolean);
 $('#chosen').textContent=labels.length?'선택한 기능　'+labels.join(' · '):'기본 기능만 사용해요.';
}
function render(){window.scrollTo(0,0)}
function toast(){}
function accountError(){return false}
academyStart.showIfNeeded();
