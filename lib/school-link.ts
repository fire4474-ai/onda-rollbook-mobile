// Only the label registered for this installation is public. No book, user,
// recovery data, installation secret or URL parameters enter the template.
export type SchoolLink={label:string;ready:boolean;tag?:string};
export const cardPath='/api/school-card.jpg';
export const legacyCard='/onda-rollbook-share-v1.jpg';
export const manifestPath='/rollbook.webmanifest';
export const cardVersion=2;
export const tagSchema='CREATE TABLE IF NOT EXISTS school_link_tag (school TEXT PRIMARY KEY,tag TEXT NOT NULL)';
export const cardSchema='CREATE TABLE IF NOT EXISTS school_link_card (school TEXT PRIMARY KEY,label TEXT NOT NULL,version INTEGER NOT NULL,jpeg TEXT NOT NULL)';

function escapeHtml(value:string){
 return value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll("'","&#39;")
}
export function brandedPage(source:string,origin:string,info:SchoolLink){
 const label=escapeHtml(info.label);
 const title=label+' 출석부';
 // Only a server-issued revision is added. Never reflect caller query strings.
 const tag=info.tag&&/^[0-9a-f]{16}$/.test(info.tag)?info.tag:'';
 const home=escapeHtml(origin+'/'+(tag?'?card='+tag:''));
 const image=escapeHtml(origin+cardPath+'?v='+cardVersion+(tag?'&card='+tag:''));
 const tags=[
  '<meta property="og:site_name" content="'+label+'">',
  '<meta property="og:title" content="'+title+'">',
  '<meta property="og:url" content="'+home+'">',
  '<meta name="twitter:title" content="'+title+'">',
  '<meta name="apple-mobile-web-app-title" content="'+title+'">',
  '<meta name="school-card" content="'+(info.ready?'ready':'pending')+'">',
  '<meta property="og:image" content="'+image+'">',
  '<meta property="og:image:type" content="image/jpeg">',
  '<meta property="og:image:width" content="1200">',
  '<meta property="og:image:height" content="600">',
  '<meta property="og:image:alt" content="'+title+'">',
  '<meta name="twitter:image" content="'+image+'">',
  '<meta name="twitter:image:alt" content="'+title+'">'
 ];
 return source.replace('<title>온다 출석부</title>',()=>'<title>'+title+'</title>')
  .replace('<b id="schoolName">온다</b>',()=>'<b id="schoolName">'+label+'</b>')
  .replace('<!-- school-link -->',()=>tags.join('\n'))
}

// Accept only a bounded, single JPEG with the canvas dimensions. Reject
// comments and EXIF, trailing bytes and multi-frame containers.
export function validCard(value:unknown):value is string{
 if(typeof value!=='string'||value.length<2048||value.length>180000||value.length%4)return false;
 let data:string;
 try{data=atob(value)}catch{return false}
 const at=(i:number)=>data.charCodeAt(i);
 const word=(i:number)=>at(i)*256+at(i+1);
 if(word(0)!==0xffd8||word(data.length-2)!==0xffd9)return false;
 let frame=false;
 for(let i=2;i<data.length-4;){
  if(at(i)!==255)return false;
  const marker=at(i+1),size=word(i+2);
  if(size<2||i+2+size>data.length-2)return false;
  if(marker===0xc0){
   if(frame||size!==17||at(i+4)!==8||word(i+5)!==600||word(i+7)!==1200||at(i+9)!==3)return false;
   frame=true
  }else if(marker===0xda){
   return frame&&size===12&&data.indexOf('\xff\xd9',i+2+size)===data.length-2
  }else if(![0xe0,0xe2,0xee,0xdb,0xc4,0xdd].includes(marker))return false;
  i+=2+size
 }
 return false
}
