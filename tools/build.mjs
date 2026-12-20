import {build} from 'esbuild';
import {mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
mkdirSync('dist',{recursive:true});
const schema=readdirSync('drizzle').filter(n=>n.endsWith('.sql')).sort().map(n=>readFileSync('drizzle/'+n,'utf8').replaceAll('--> statement-breakpoint','')).join('\n');
writeFileSync('dist/tables.sql',schema);
await build({entryPoints:['worker.ts'],outfile:'dist/worker.mjs',format:'esm',bundle:true,target:'es2022',platform:'browser',define:{ONDA_SCHEMA:JSON.stringify(schema),ONDA_MESSAGE_SQL:JSON.stringify(readFileSync('drizzle/0007_teacher_messages.sql','utf8').replaceAll('--> statement-breakpoint','')),ONDA_REVIEW_SQL:JSON.stringify(readFileSync('drizzle/0006_reviews.sql','utf8').replaceAll('--> statement-breakpoint',''))},legalComments:'inline',minify:true});
