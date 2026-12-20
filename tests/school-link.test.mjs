import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {brandedPage,validCard} from '../lib/school-link.ts';
import {apiKit} from './kit.mjs';
import {Miniflare} from 'miniflare';
import '../docs/install-code.js';

test('school link uses only the registered name, escapes HTML and has no static preview',()=>{
 const template=readFileSync('public/index.html','utf8');
 const school='A & "B" <test> $& 학원';
 const html=brandedPage(template,'https://example.test',{label:school,ready:true});
 assert.ok(html.includes('<title>A &amp; &quot;B&quot; &lt;test&gt; $&amp; 학원 출석부</title>'));
 assert.ok(!html.includes('<test>'));
 assert.ok(!html.includes('온다학원'));
 assert.equal(html.match(/property="og:image"/g).length,1);
 assert.ok(html.includes('property="og:image" content="https://example.test/api/school-card.jpg?v=2"'));
 assert.ok(html.includes('property="og:description" content="오늘 수업과 보강 일정을 한눈에"'));
 assert.ok(html.includes('property="og:title" content="A &amp; &quot;B&quot; &lt;test&gt; $&amp; 학원 출석부"'));
 assert.equal(validCard('not an image'),false);
 assert.equal(validCard('x'.repeat(190000)),false);
});
test('only an authenticated director may prepare a preview and invalid uploads do not change the book',async()=>{
 const kit=apiKit(), d=await kit.director(), pass=crypto.randomUUID();
 await d('issue',{label:'선생님',login:'teacher',password:pass,mask:1});
 const teacher=await kit.login({login:'teacher',pass});
 await teacher('read');
 const before=await d('read');
 const input={label:before.school,jpeg:'<svg></svg>'};
 await kit.client()('saveSchoolCard',input,401);
 await teacher('saveSchoolCard',input,403);
 await d('saveSchoolCard',{...input,stamp:'old'},403);
 await d('saveSchoolCard',input,422);
 assert.deepEqual((await d('read')).book,before.book);
});
test('independent installations expose only their own school title to logged-out visitors',async()=>{
 for(const label of ['가상 수학학원','작은 독서교실']){
  const pw=crypto.randomUUID(),{boot}=await globalThis.ondaInstall.makeBootstrap(label,pw,pw);
  const mf=new Miniflare({modules:true,cf:false,script:readFileSync('dist/worker.mjs','utf8'),
   compatibilityDate:'2026-05-01',bindings:{ONDA_BOOT:JSON.stringify(boot)},
   serviceBindings:{ASSETS:async req=>new Response(readFileSync('public'+new URL(req.url).pathname))},
   durableObjects:{LEDGER:{className:'SchoolLedger',useSQLite:true}}});
  try{
   const get=path=>mf.dispatchFetch('https://academy.test'+path);
   const html=await (await get('/?code=private-value')).text();
   assert.ok(html.includes('<title>'+label+' 출석부</title>'));
   assert.ok(html.includes('property="og:url" content="https://academy.test/"'));
   for(const secret of [boot.marker,boot.hash,boot.recovery,boot.code,pw,'private-value'])assert.ok(!html.includes(secret));
   assert.equal((await (await get('/rollbook.webmanifest')).json()).name,label+' 출석부');
   for(const p of ['/api/school-card.jpg','/onda-rollbook-share-v1.jpg'])assert.equal((await get(p)).status,404);
   assert.equal((await get('/api/book')).status,403);
  }finally{await mf.dispose()}
 }
});
