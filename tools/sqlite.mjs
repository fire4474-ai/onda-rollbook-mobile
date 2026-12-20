// Local SQLite adapter used by the offline trial and integration tests.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
export function database(path=':memory:'){
 const sql=new DatabaseSync(path);
 sql.exec('PRAGMA foreign_keys=ON;PRAGMA busy_timeout=3000');
 const stats={read:0,writes:0,queries:0};
 const size=()=>sql.prepare('pragma page_count').get().page_count*sql.prepare('pragma page_size').get().page_size;
 const db={
  prepare(text){
   function stmt(args){
    return {bind:(...values)=>stmt(values),
     first(){stats.queries++;const row=sql.prepare(text).get(...args);if(row)stats.read++;return row??null},
     all(){stats.queries++;const results=sql.prepare(text).all(...args);stats.read+=results.length;return {results,meta:{size_after:size()}}},
     run(){stats.queries++;const m=sql.prepare(text).run(...args);stats.writes+=Number(m.changes);return {meta:{changes:Number(m.changes),size_after:size()}}}
    }
   }
   return stmt([])
  },
  async batch(ops){
   sql.exec('BEGIN IMMEDIATE');
   try{const result=ops.map(q=>q.run());sql.exec('COMMIT');return result}
   catch(e){sql.exec('ROLLBACK');throw e}
  }
 };
 const init=()=>sql.exec(readFileSync(new URL('../dist/tables.sql',import.meta.url),'utf8'));
 return {sql,db,stats,size,init}
}
