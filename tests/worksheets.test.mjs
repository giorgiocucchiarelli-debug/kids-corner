import test from "node:test";
import assert from "node:assert/strict";
import { worksheetHandler, MAX_BYTES } from "../supabase/functions/worksheets/core.mjs";

const origin = "https://kids.example.test", now = 1800000000000;
const id = "7606d526-3544-4c20-a05f-3d16fa019174";
const proof = {method:"totp",timestamp: now / 1000 - 15};
const token = "a".repeat(64);
const tiny = new Uint8Array([255,216,255,217]);
function setup() {
  let state, row, bytes, deny = false;
  const db = {
    child: async key => key === token ? {owner:"family",kid:1,last_used:new Date(now).toISOString()} : null,
    user: async jwt => ({
      adult:{id:"family",claims:{aal:"aal2",amr:[proof]}},
      other:{id:"unrelated",claims:{aal:"aal2",amr:[proof]}},
      unverified:{id:"family",claims:{aal:"aal1",amr:[]}},
      old:{id:"family",claims:{aal:"aal2",amr:[{...proof,timestamp:now/1000-601}]}},
    })[jwt],
    family: async owner => owner ? {kids:[{},{pin:"configured"},{}]} : null,
    reserve: async data => { if (deny) return false;row=data;state="pending";return true; },
    upload: async (_path,file) => { bytes=file; },
    state: async (_owner,_id,s) => {state=s;},
    list: async owner => owner === row?.owner && state === "ready" ? [row] : [],
    find: async (owner,id) => owner === row?.owner && id === row.id && state === "ready" ? row : null,
    download: async () => bytes,
    remove: async () => {bytes=null;},
  };
  const handler = worksheetHandler(db,{origin,now:()=>now,makeId:()=>id});
  function go(query, {jwt, child, body, method="GET", headers={}}={}) {
    return handler(new Request("https://backend.example.test/worksheets?"+query,{
      method,body,headers:{origin,...(jwt?{authorization:"Bearer "+jwt}:{}),
        ...(child?{"x-kc-child-token":child}:{}),...(body?{"content-type":"image/jpeg"}:{}),...headers}
    }));
  }
  const submit = () => go("action=upload&kid=3",{method:"POST",child:token,body:tiny});
  return {db,go,submit,stop:()=>{deny=true;},get state(){return state;}};
}

test("child submission derives its family and profile from the server token", async()=>{
  const f=setup();assert.equal((await f.submit()).status,201);
  const list=await f.go("action=list",{jwt:"adult"});
  assert.equal(list.headers.get("cache-control"),"private, no-store");
  assert.equal((await list.json())[0].kid,1);
  const download=await f.go("action=view&id="+id,{jwt:"adult"});
  assert.equal(download.headers.get("content-type"),"image/jpeg");
  assert.deepEqual(new Uint8Array(await download.arrayBuffer()),tiny);
});

test("no anonymous, child, stale MFA, or basic account session can browse the inbox", async()=>{
  const f=setup();await f.submit();
  assert.equal((await f.go("action=list")).status,401);
  assert.equal((await f.go("action=list",{child:token})).status,401);
  assert.equal((await f.go("action=view&id="+id,{child:token,jwt:"adult"})).status,401);
  assert.equal((await f.go("action=list",{jwt:"unverified"})).status,403);
  assert.equal((await f.go("action=list",{jwt:"old"})).status,403);
});

test("even verified parents cannot read or delete another family's object", async()=>{
  const f=setup();await f.submit();
  assert.deepEqual(await (await f.go("action=list",{jwt:"other"})).json(),[]);
  assert.equal((await f.go("action=view&id="+id,{jwt:"other"})).status,404);
  assert.equal((await f.go("action=delete&id="+id,{method:"DELETE",jwt:"other"})).status,404);
  assert.equal(f.state,"ready");
});

test("parent deletion removes the object and hides its inbox record", async()=>{
  const f=setup();await f.submit();
  assert.equal((await f.go("action=delete&id="+id,{method:"DELETE",jwt:"adult"})).status,200);
  assert.equal(f.state,"deleted");
  assert.equal((await f.go("action=view&id="+id,{jwt:"adult"})).status,404);
});

test("invalid, oversized, wrong-origin, and over-quota submissions are rejected", async()=>{
  const f=setup();
  const upload=(body,headers)=>f.go("action=upload",{method:"POST",child:token,body,headers});
  assert.equal((await upload(tiny,{"content-type":"image/png"})).status,415);
  assert.equal((await upload(new Uint8Array([1,2,3,4]))).status,400);
  assert.equal((await upload(new Uint8Array(MAX_BYTES+1))).status,413);
  assert.equal((await upload(tiny,{origin:"https://other.test"})).status,403);
  f.stop();assert.equal((await f.submit()).status,429);
  assert.equal(f.state,undefined);
});

test("failed storage upload is neither acknowledged nor left ready", async()=>{
  const f=setup();f.db.upload=async()=>{throw Error("mock offline");};
  assert.equal((await f.submit()).status,503);
  assert.equal(f.state,"failed");
  assert.deepEqual(await (await f.go("action=list",{jwt:"adult"})).json(),[]);
});
