// Optional local PostgreSQL smoke test via @electric-sql/pglite. Synthetic data only.
const {PGlite}=require("@electric-sql/pglite");
const {readFileSync}=require("node:fs");
const {join}=require("node:path");
const assert=require("node:assert/strict");
async function main(){
  const db=new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; create schema storage;
      create table auth.users(id uuid primary key);
      create table public.kid_tokens(token text primary key);
      create table storage.buckets(id text primary key, name text, public bool, file_size_limit bigint, allowed_mime_types text[]);
      create table storage.objects(id int primary key, bucket_id text);
      alter table storage.objects enable row level security;
      grant usage on schema storage to anon,authenticated,service_role;
      grant all on storage.objects to anon,authenticated,service_role;
      create policy synthetic_open_policy on storage.objects using (true) with check (true);
      insert into storage.objects values (1,'kc-worksheets'),(2,'other-bucket');
    `);
    await db.exec(readFileSync(join(__dirname,"../supabase/worksheets.sql"),"utf8"));
    const bucket=(await db.query("select public,file_size_limit from storage.buckets where id='kc-worksheets'")).rows[0];
    assert.equal(bucket.public,false);assert.equal(Number(bucket.file_size_limit),2*1024*1024);
    await db.exec("set role authenticated");
    assert.deepEqual((await db.query("select id from storage.objects order by id")).rows,[{id:2}]);
    await assert.rejects(db.exec("insert into storage.objects values(4,'kc-worksheets')"), /row-level security/);
    await assert.rejects(db.exec("select id from public.worksheet_uploads"), /permission denied/);
    await assert.rejects(db.exec("select public.kc_reserve_worksheet(null,null,null,null)"), /permission denied/);
    await db.exec("set role anon");
    assert.deepEqual((await db.query("select id from storage.objects order by id")).rows,[{id:2}]);
    await db.exec("reset role");
    const owner="00000000-0000-0000-0000-000000000012";
    await db.query("insert into auth.users values ($1)",[owner]);
    await db.exec("set role service_role");
    for(let i=0;i<7;i++){
      const id="00000000-0000-0000-0001-"+String(i).padStart(12,"0");
      const result=await db.query("select public.kc_reserve_worksheet($1,$2,0::smallint,40) reserved",[id,owner]);
      assert.equal(result.rows[0].reserved,i<6);
      if(i<6)await db.query("update public.worksheet_uploads set state='deleted' where id=$1",[id]);
    }
    console.log("Passed: PostgreSQL migration, private Storage policy, database grants, and upload quota.");
  }finally{await db.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
