'use strict';
// Keep authenticated pages, APIs and private links out of offline storage.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||event.request.mode!=='navigate'||url.origin!==self.location.origin||url.pathname!=='/')return;
 event.respondWith(fetch(event.request).catch(()=>new Response('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>온다 출석부</title><h1>인터넷 연결을 확인해 주세요</h1><p>출석부 기록을 보거나 저장하려면 인터넷이 필요해요.</p><a href="/">다시 열기</a></html>',{
  status:503,headers:{'Content-Type':'text/html; charset=UTF-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'}
 })))
});
