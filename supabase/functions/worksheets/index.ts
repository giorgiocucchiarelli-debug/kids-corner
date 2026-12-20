import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { worksheetHandler } from "./core.mjs";

const url = Deno.env.get("SUPABASE_URL")!;
const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const origin = Deno.env.get("WORKSHEETS_ORIGIN") ?? "https://kids.cucchiarelli.com";
const supabase = createClient(url, key, {auth:{persistSession:false, autoRefreshToken:false}});
const storage = supabase.storage.from("kc-worksheets");
function ok<T>({data,error}: {data:T;error:unknown}): T {
  if (error) throw error;
  return data;
}
Deno.serve(worksheetHandler({
  async child(token: string) {
    return ok(await supabase.from("kid_tokens").select("owner,kid,last_used")
      .eq("token",token).gte("kid",0).maybeSingle());
  },
  async user(token: string) {
    // getUser validates the supplied JWT with this project's Auth server.
    const {data,error} = await supabase.auth.getUser(token);
    if (error || !data.user || data.user.is_anonymous) return null;
    const payload = token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");
    const claims = JSON.parse(atob(payload));
    return claims.sub === data.user.id ? {id:data.user.id, claims} : null;
  },
  async family(owner: string) {
    return ok(await supabase.from("kv").select("data").eq("user_id",owner)
      .eq("key","family").maybeSingle())?.data ?? null;
  },
  async reserve(row: {id:string;owner:string;kid:number;bytes:number}) {
    return ok(await supabase.rpc("kc_reserve_worksheet",
      {p_id:row.id,p_owner:row.owner,p_kid:row.kid,p_bytes:row.bytes}));
  },
  async upload(path: string, bytes: Uint8Array) {
    const file = new Blob([new Uint8Array(bytes)],{type:"image/jpeg"});
    ok(await storage.upload(path,file,{contentType:"image/jpeg",upsert:false,cacheControl:"0"}));
  },
  async state(owner: string, id: string, state: string) {
    ok(await supabase.from("worksheet_uploads").update({state}).eq("owner",owner).eq("id",id));
  },
  async list(owner: string) {
    return ok(await supabase.from("worksheet_uploads").select("id,kid,created_at,bytes")
      .eq("owner",owner).eq("state","ready").order("created_at",{ascending:false}).limit(100));
  },
  async queueForJack(owner: string, id: string, crop: Uint8Array) {
    const hex = Array.from(crop, n => n.toString(16).padStart(2,"0")).join("");
    return ok(await supabase.rpc("kc_queue_crop_for_jack",
      {p_owner:owner,p_source:id,p_crop:"\\x"+hex}));
  },
  async unreviewed(owner: string) {
    const {count,error} = await supabase.from("worksheet_uploads").select("id",{count:"exact",head:true})
      .eq("owner",owner).eq("state","ready").is("reviewed_at",null);
    if (error) throw error;
    return count ?? 0;
  },
  async markReviewed(owner: string, id: string) {
    ok(await supabase.from("worksheet_uploads").update({reviewed_at:new Date().toISOString()})
      .eq("owner",owner).eq("id",id).eq("state","ready").is("reviewed_at",null));
  },
  async find(owner: string, id: string) {
    return ok(await supabase.from("worksheet_uploads").select("id").eq("owner",owner)
      .eq("id",id).eq("state","ready").maybeSingle());
  },
  async download(path: string) { return ok(await storage.download(path)); },
  async remove(path: string) { ok(await storage.remove([path])); },
},{origin}));
