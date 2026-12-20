import {randomBytes,randomUUID,pbkdf2Sync} from 'node:crypto';
const quote=x=>"'"+String(x).replaceAll("'","''")+"'";
function hash(pass){
 const salt=randomUUID();
 let key=Buffer.from(pass.normalize('NFC'));
 for(let i=0;i<6;i++)key=pbkdf2Sync(key,salt+':'+i,100000,32,'sha256');
 return 'v1$'+salt+'$'+key.toString('base64')
}
// Credentials are generated separately on each install. Never ship a shared
// initial password, a hosted service key, or a publicly claimable owner role.
export function setup(label,code,login='director',legacyFixture=false){
 if(!/^[A-Z0-9]{3,8}$/.test(code)||!label.trim()||label.length>40||!/^[-a-z0-9_가-힣]{3,24}$/.test(login))throw Error('학원 이름, 코드, 아이디를 확인해 주세요.');
 const b=legacyFixture?{db:[],bookings:[],settings:['영어 랩실','수학','리드인','기타'].map((name,i)=>({name,limit:0,duration:i===0?50:60,open:780,close:1140}))}:{db:[],bookings:[],settings:[],needsSetup:true};
 const pass=randomBytes(18).toString('base64url'),id=randomUUID(),uid='local:'+id,school=code.toLowerCase(),stamp=randomUUID(),now=Date.now();
 const add=(table,cols,vals)=>'INSERT INTO '+table+'('+cols+') VALUES('+vals.map(quote).join(',')+');';
 const commands=[
  add('schools','id,label,book,updated',[school,label.trim(),JSON.stringify(b),now]),
  add('members','id,email,uid,school,role,mask,label,stamp,created',[id,uid,uid,school,'director',15,'원장님',stamp,now]),
  add('logins','member,handle,digest',[id,code+'/'+login,hash(pass)])
 ];
 return {code,login,pass,sql:commands.join('\n')}
}

import {createHash} from 'node:crypto';
export function ownerSpec(input){
 const label=String(input.label||'').normalize('NFC').trim(),code=String(input.code||'').trim().toUpperCase(),login='director';
 if(!label||label.length>40||/[<>\x00-\x1f]/.test(label))throw Error('label');
 if(!/^[A-Z0-9]{3,8}$/.test(code))throw Error('code');
 const password=input.password;
 if(typeof password!=='string'||Array.from(password.normalize('NFC').trim()).length<6||password.length>128||password!==input.repeat)throw Error('password');
 const key=randomBytes(20).toString('hex').toUpperCase().match(/.{8}/g).join('-');
 const recovery=createHash('sha256').update(key.replaceAll('-','')).digest('hex');
 return {key,boot:{label,code,login,hash:hash(password),recovery,marker:randomBytes(16).toString('hex')}}
}
