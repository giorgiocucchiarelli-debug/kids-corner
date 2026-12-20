export const MAX_BYTES = 2 * 1024 * 1024;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const childKey = /^[0-9a-f]{64}$/;
const kidNumber = (kid) => Number.isInteger(kid) && kid >= 0 && kid <= 3;
const oneWeek = 7 * 24 * 60 * 60 * 1000;

class Rejected extends Error {
  constructor(status, code) { super(code); this.status = status; }
}

export function recentParentFactor(claims, now) {
  if (claims?.aal !== "aal2" || !Array.isArray(claims.amr)) return false;
  const seconds = now / 1000;
  return claims.amr.some(({method, timestamp} = {}) =>
    method === "totp" && Number.isFinite(timestamp) &&
    timestamp <= seconds + 30 && timestamp >= seconds - 600);
}

async function jpeg(req) {
  if (req.headers.get("content-type")?.split(";")[0].trim() !== "image/jpeg") {
    throw new Rejected(415, "jpeg_required");
  }
  const declared = req.headers.get("content-length");
  if (declared && (!/^\d+$/.test(declared) || Number(declared) > MAX_BYTES)) {
    throw new Rejected(413, "too_large");
  }
  if (!req.body) throw new Rejected(400, "invalid_image");
  const reader = req.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const read = await reader.read();
    if (read.done) break;
    total += read.value.length;
    if (total > MAX_BYTES) {
      await reader.cancel();
      throw new Rejected(413, "too_large");
    }
    chunks.push(read.value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  if (total < 4 || bytes[0] !== 255 || bytes[1] !== 216 ||
      bytes[2] !== 255 || bytes[total - 2] !== 255 || bytes[total - 1] !== 217) {
    throw new Rejected(400, "invalid_image");
  }
  return bytes;
}

export function worksheetHandler(db, {origin, now = Date.now, makeId = () => crypto.randomUUID()} = {}) {
  return async (req) => {
    const headers = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "apikey, authorization, content-type, x-kc-child-token",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Vary": "Origin",
    };
    const result = (status, data) => new Response(JSON.stringify(data),
      {status, headers: {...headers, "Content-Type": "application/json"}});
    try {
      if (req.headers.get("origin") && req.headers.get("origin") !== origin) {
        return result(403, {error: "origin_not_allowed"});
      }
      if (req.method === "OPTIONS") return new Response(null, {status: 204, headers});
      const query = new URL(req.url).searchParams;
      const token = req.headers.get("x-kc-child-token");
      const bearer = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
      if (req.method === "POST" && query.get("action") === "upload") {
        let owner, kid;
        if (token) {
          if (!childKey.test(token)) throw new Rejected(401, "sign_in");
          const child = await db.child(token);
          if (!child || !kidNumber(child.kid) ||
              !(Date.parse(child.last_used) >= now() - oneWeek)) {
            throw new Rejected(401, "sign_in");
          }
          ({owner, kid} = child);
          const family = await db.family(owner);
          if (!family?.kids?.[kid]?.pin) throw new Rejected(403, "child_pin_required");
        } else {
          const user = bearer && await db.user(bearer);
          const wanted = query.get("kid");
          if (!user || !/^[0-3]$/.test(wanted || "")) throw new Rejected(401, "sign_in");
          owner = user.id;
          kid = Number(wanted);
          const family = await db.family(owner);
          if (!family?.kids?.[kid]) throw new Rejected(403, "family_required");
        }
        const bytes = await jpeg(req);
        const id = makeId();
        if (!await db.reserve({id, owner, kid, bytes: bytes.length})) {
          throw new Rejected(429, "upload_limit");
        }
        const path = owner + "/" + id + ".jpg";
        try {
          await db.upload(path, bytes);
          await db.state(owner, id, "ready");
        } catch {
          // Do not remove the recovery record if either cleanup operation fails.
          try { await db.remove(path); await db.state(owner, id, "failed"); } catch {}
          throw new Rejected(503, "upload_failed");
        }
        return result(201, {ok: true});
      }

      // Child tokens never grant a mailbox operation, even on a shared browser.
      if (token || !bearer) throw new Rejected(401, "parent_sign_in");
      const user = await db.user(bearer);
      if (!user) throw new Rejected(401, "parent_sign_in");
      // This returns only the signed-in account's count, not photo data.
      if (req.method === "GET" && query.get("action") === "summary") {
        return result(200, {unreviewed: await db.unreviewed(user.id)});
      }
      if (!recentParentFactor(user.claims, now())) throw new Rejected(403, "parent_mfa");
      const owner = user.id;
      const family = await db.family(owner);
      if (!Array.isArray(family?.kids)) throw new Rejected(403, "family_required");

      const action = query.get("action");
      if (req.method === "GET" && action === "list") return result(200, await db.list(owner));
      const id = query.get("id") ?? "";
      const download = req.method === "GET" && action === "view";
      const deletion = req.method === "DELETE" && action === "delete";
      const sendToJack = req.method === "POST" && action === "send-to-jack";
      const reviewed = req.method === "POST" && action === "reviewed";
      if (!(download || deletion || reviewed || sendToJack) || !uuid.test(id)) throw new Rejected(404, "not_found");
      const row = await db.find(owner, id);
      if (!row) throw new Rejected(404, "not_found");
      const path = owner + "/" + id + ".jpg";
      if (sendToJack) {
        const crop = await jpeg(req);
        if (crop.length > 512*1024) throw new Rejected(413, "too_large");
        const queued = await db.queueForJack(owner, id, crop);
        if (queued === "upload_limit") throw new Rejected(429, queued);
        if (queued === "not_found") throw new Rejected(404, queued);
        if (!(queued === "queued" || queued === "already_queued")) throw new Error("unexpected_queue_result");
        return result(202, {queued: true, alreadyQueued: queued === "already_queued"});
      }
      if (reviewed) {
        await db.markReviewed(owner, id);
        return result(200, {ok: true});
      }
      if (deletion) {
        await db.remove(path);
        await db.state(owner, id, "deleted");
        return result(200, {ok: true});
      }
      const object = await db.download(path);
      return new Response(object, {headers: {...headers, "Content-Type": "image/jpeg",
        "Content-Security-Policy": "default-src 'none'; sandbox"}});
    } catch (error) {
      return error instanceof Rejected ? result(error.status, {error: error.message})
        : result(503, {error: "service_unavailable"});
    }
  };
}
