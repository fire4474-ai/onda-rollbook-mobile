import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {brandedPage,validCard} from '../lib/school-link.ts';
import {apiKit,generate} from './kit.mjs';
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
 assert.ok(html.includes('property="og:description" content="출석부 열기"'));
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

test('only the current director can rename the same school without touching records or credentials',async()=>{
 const kit=apiKit(),owner=await kit.director(),pass=crypto.randomUUID();
 await owner('issue',{label:'수업 담당',login:'teacher',password:pass,mask:1});
 const teacher=await kit.login({login:'teacher',pass});await teacher('read');
 await kit.mutate(book=>generate(book,2));
 const before=await owner('read'),head=kit.head(),record=await kit.fetchBook();
 assert.ok(record.db.length&&record.bookings.length&&Object.keys(record.db[0].marks).length);
 const change={previous:before.school,label:'  세봄수학학원  '};
 await kit.client()('renameSchool',change,401);
 await teacher('renameSchool',change,403);
 await owner('renameSchool',{...change,stamp:'expired'},403);
 for(const label of [' ','<b>학원','수'.repeat(41),before.school,'학\u202e원','학\n원'])
  await owner('renameSchool',{...change,label},422);
 assert.deepEqual(kit.head(),head);
 assert.equal((await owner('renameSchool',change)).label,'세봄수학학원');
 await owner('renameSchool',{...change,label:'이전 기기의 입력'},409);
 assert.deepEqual({...kit.head()},{...head,label:'세봄수학학원'});
 assert.deepEqual(await kit.fetchBook(),record);
 const now=await owner('read');
 assert.deepEqual(now.book,before.book);
 assert.equal(now.school,'세봄수학학원');
 assert.equal((await teacher('read')).school,now.school);
 assert.equal((await (await kit.director())('read')).school,now.school);
});
test('a school revision refreshes the link and the JPEG together',()=>{
 const base=readFileSync('public/index.html','utf8'),label='세봄수학학원';
 const page=tag=>brandedPage(base,'https://school.test',{label,ready:true,tag});
 const html=page('abcd1234abcd1234');
 assert.ok(html.includes('property="og:url" content="https://school.test/?card=abcd1234abcd1234"'));
 assert.ok(html.includes('property="og:image" content="https://school.test/api/school-card.jpg?v=2&amp;card=abcd1234abcd1234"'));
 assert.ok(html.includes('property="og:title" content="세봄수학학원 출석부"'));
 assert.ok(!page('not-a-revision').includes('?card='));
});
