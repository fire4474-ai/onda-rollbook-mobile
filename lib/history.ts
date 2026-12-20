// Version 1.0 pages are objects. Only cold monthly pages can be encoded as arrays.
// SQLite's existing json_valid(body) constraint and atomic revision stay intact.
const utf8=new TextEncoder();
const tag='onda-month-gzip-1';
export const maxPage=1_800_000;
export function boundary(now:number){
 const local=new Date(now+9*3600000);
 const year=local.getUTCFullYear(),month=local.getUTCMonth()-3;
 const day=Math.min(local.getUTCDate(),new Date(Date.UTC(year,month+1,0)).getUTCDate());
 return new Date(Date.UTC(year,month,day)).toISOString().slice(0,10)
}
function base64(bytes:Uint8Array){
 let binary='';
 for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
 return btoa(binary)
}
function verify(ok:unknown):asserts ok{if(!ok)throw Error('Damaged monthly attendance data')}
async function transform(input:Uint8Array,expand:boolean,limit:number){
 const stream=expand?new DecompressionStream('gzip'):new CompressionStream('gzip');
 const writer=stream.writable.getWriter(),reader=stream.readable.getReader();
 const feed=(async()=>{await writer.write(input);await writer.close()})();
 const drain=(async()=>{
  const chunks:Uint8Array[]=[];
  let size=0;
  for(;;){
   const chunk=await reader.read();
   if(chunk.done)break;
   size+=chunk.value.length;
   if(size>limit){await reader.cancel();throw Error('Monthly data limit exceeded')}
   chunks.push(chunk.value)
  }
  const result=new Uint8Array(size);
  let at=0;
  for(const chunk of chunks){result.set(chunk,at);at+=chunk.length}
  return result
 })();
 return (await Promise.all([drain,feed]))[0]
}
export async function unpack(key:string,body:string){
 if(body.startsWith('{'))return body;
 const data=JSON.parse(body);
 verify(Array.isArray(data)&&data.length===4&&data[0]===tag&&data[1]===key&&/^\d+\/\d{4}-\d{2}$/.test(key));
 const n=data[2];
 verify(Number.isSafeInteger(n)&&n>0&&n<=maxPage&&typeof data[3]==='string'&&data[3].length<=maxPage);
 const binary=atob(data[3]),bytes=new Uint8Array(binary.length);
 for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 const plain=await transform(bytes,true,n);
 verify(plain.length===n&&plain[0]===123);
 return new TextDecoder('utf-8',{fatal:true,ignoreBOM:false}).decode(plain)
}
export async function pack(key:string,body:string){
 const plain=utf8.encode(body);
 if(plain.length<180||plain.length>maxPage)return body;
 const encoded=JSON.stringify([tag,key,plain.length,base64(await transform(plain,false,maxPage+65536))]);
 if(encoded.length>=plain.length)return body;
 // Verify the exact UTF-8 round trip before scheduling the SQL update.
 verify(await unpack(key,encoded)===body);
 return encoded
}
