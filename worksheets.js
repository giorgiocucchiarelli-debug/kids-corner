(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const MAX = 2 * 1024 * 1024;
  const D = window.FAM;
  const config = window.KC_CONFIG;
  if (config?.worksheetUploads !== true) return;
  const factorName = "Kids’ Corner worksheets";
  const message = {
    sign_in: "Bitte melde dich noch einmal an. / Please sign in again.",
    child_pin_required: "Ein Elternteil muss zuerst deine PIN einrichten. / Ask a parent to set your PIN.",
    family_required: "Use the Kids’ Corner family account.",
    parent_sign_in: "Sign in with the family account first.",
    parent_mfa: "Verify your authenticator code to open the inbox.",
    upload_limit: "Too many photos. Ask a parent to clear the inbox or try again later.",
    invalid_image: "Please try another picture.", too_large: "The image is too large.",
    upload_failed: "The upload could not be confirmed. Check the Parents inbox before retrying.",
    service_unavailable: "Worksheet service is unavailable. Try again later.",
    not_found: "This worksheet is no longer available.",
  };
  async function api(action, {method = "GET", file, kid, id, childToken, jwt} = {}) {
    if (!config?.url || !config?.key) throw Error(message.service_unavailable);
    const endpoint = new URL(config.url + "/functions/v1/worksheets");
    endpoint.searchParams.set("action", action);
    if (kid !== undefined) endpoint.searchParams.set("kid", kid);
    if (id) endpoint.searchParams.set("id", id);
    const headers = {apikey:config.key};
    if (childToken) headers["X-KC-Child-Token"] = childToken;
    if (jwt) headers.Authorization = "Bearer " + jwt;
    if (file) headers["Content-Type"] = "image/jpeg";
    const res = await fetch(endpoint,{method,headers,body:file,cache:"no-store",credentials:"omit"});
    if (!res.ok) {
      const failure = await res.json().catch(() => ({}));
      const error = Error(message[failure.error] || message.service_unavailable);
      error.status = res.status;
      throw error;
    }
    return action === "view" ? res.blob() : res.json();
  }
  const jpeg = (canvas, quality) => new Promise((ok, fail) =>
    canvas.toBlob((blob) => blob ? ok(blob) : fail(Error("Could not read this photo.")), "image/jpeg", quality));
  async function optimized(file) {
    if (!file.type.startsWith("image/") || file.size > 30 * 1024 * 1024) {
      throw Error("Choose a photo under 30 MB.");
    }
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (!img.naturalWidth || !img.naturalHeight) throw Error("Could not read this photo.");
      const scale = Math.min(1, 1900 / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext("2d", {alpha:false});
      ctx.fillStyle = "#fff";ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.88, 0.72, 0.52]) {
        const file = await jpeg(canvas,quality);
        if (file.size <= MAX) return file;
      }
      throw Error("The photo is too large. Try a closer photo of the exercise.");
    } finally { URL.revokeObjectURL(url); }
  }
  if ($("worksheet-entry")) {
    D?.ready().then(() => { $("worksheet-entry").hidden = !!D.guest; });
    const panel = $("worksheet-submit"), image = $("worksheet-preview"), btn = $("worksheet-send");
    const status = $("worksheet-upload-status");
    let photo, previewURL, activeKid, revision = 0, busy = false;
    function clear() {
      revision++;
      photo = null;
      if (previewURL) URL.revokeObjectURL(previewURL);
      previewURL = null;
      image.removeAttribute("src"); image.hidden = true; btn.disabled = true;
    }
    $("worksheet-entry").onclick = () => {
      panel.hidden = !panel.hidden;
      if (panel.hidden) clear();
      else {status.textContent = ""; $("worksheet-camera").focus();}
    };
    $("switch")?.addEventListener("click", () => { clear(); panel.hidden = true; });
    window.addEventListener("pageshow", (ev) => { if (ev.persisted) { clear(); panel.hidden = true; } });
    for (const id of ["worksheet-camera","worksheet-file"]) {
      $(id).onchange = async (e) => {
        const file = e.currentTarget.files[0];e.currentTarget.value = "";
        if (!file || busy) return;
        clear();
        const current = revision;
        activeKid = D?.me();
        status.textContent = "Foto wird vorbereitet … / Preparing photo…";
        try {
          const prepared = await optimized(file);
          if (revision !== current) return;
          photo = prepared;previewURL = URL.createObjectURL(photo);
          image.src = previewURL;image.hidden = false;btn.disabled = false;
          status.textContent = "";
        } catch (error) {
          if (revision === current) status.textContent = error.message;
        }
      };
    }
    btn.onclick = async () => {
      if (!photo || busy || activeKid == null || activeKid !== D?.me() || D.guest) return;
      busy = true; btn.disabled = true;
      const started = revision;
      status.textContent = "Wird gesendet … / Sending…";
      try {
        const childToken = D.tok(activeKid);
        const jwt = childToken ? null : (await D.sb?.auth.getSession())?.data?.session?.access_token;
        if (!childToken && !jwt) throw Error(message.sign_in);
        if (started !== revision || D.me() !== activeKid) return;
        await api("upload",{method:"POST",file:photo,kid:activeKid,childToken,jwt});
        if (started === revision) {
          clear();
          status.textContent = "Für deine Eltern gespeichert. / Sent to your parents.";
        }
      } catch (error) {
        if (started === revision) {
          status.textContent = error.message;
          btn.disabled = false;
        }
      } finally { busy = false; }
    };
  }

  if ($("worksheet-inbox")) {
    $("worksheet-inbox").hidden = false;
    let factor, signed, openURL, cropURL, cropCanvas, selected, timer, operation = 0, cropRevision = 0;
    const status = $("worksheet-inbox-status"), img = $("worksheet-inbox-preview");
    const setText = (s) => { status.textContent = s; };
    let countRequest = 0;
    const countLabel = $("worksheet-new-count"), dash = $("dash");
    async function updatePhotoCount() {
      if (!D?.sb || D.guest || document.hidden || dash?.classList.contains("hidden")) return;
      const current = ++countRequest;
      try {
        const jwt = (await D.sb.auth.getSession())?.data?.session?.access_token;
        if (!jwt) { countLabel.hidden = true; return; }
        const {unreviewed} = await api("summary",{jwt});
        if (current !== countRequest) return;
        countLabel.textContent = unreviewed === 1 ? "1 new worksheet photo" :
          unreviewed > 1 ? unreviewed + " new worksheet photos" : "No new worksheet photos";
        countLabel.hidden = false;
      } catch { if (current === countRequest) countLabel.hidden = true; }
    }
    if (dash) new MutationObserver(updatePhotoCount).observe(dash,{attributes:true,attributeFilter:["class"]});
    document.addEventListener("visibilitychange",updatePhotoCount);
    window.addEventListener("focus",updatePhotoCount);
    window.setInterval(updatePhotoCount,30000);
    const familySignIn = $("worksheet-family-signin");
    D?.ready().then(() => {
      if (D.client && !D.sb && !D.guest) {
        familySignIn.hidden = false;
        $("worksheet-inbox-open").hidden = true;
      } else updatePhotoCount();
    });
    familySignIn.onclick = async () => {
      familySignIn.disabled = true;
      try {
        const session = await D.loginUI({cancel:true, existingOnly:true, title:"Sign in to Kids’ Corner", sub:"Use your existing Kids’ Corner family email and password, not the parent PIN."});
        if (session) location.reload();
      } catch (error) { setText(error.message); }
      finally { familySignIn.disabled = false; }
    };
    const copy = $("worksheet-copy"), copyStatus = $("worksheet-copy-status"), sendJack = $("worksheet-send-jack");
    function clearCropOutput() {
      $("worksheet-cropped-link").hidden = true;
      $("worksheet-crop-preview").hidden = true;
      $("worksheet-crop-preview").removeAttribute("src");
      if (cropURL) URL.revokeObjectURL(cropURL);
      cropURL = cropCanvas = null;
      copy.hidden = true;
      sendJack.hidden = true;
      copyStatus.textContent = "";
    }
    const cropIDs = ["worksheet-left","worksheet-top","worksheet-right","worksheet-bottom"];
    function cropValues() { return cropIDs.map((id) => Math.min(100,Math.max(0,Number($(id).value)))); }
    function showCrop() {
      cropRevision++;
      const [l,t,r,b] = cropValues();
      $("worksheet-crop-rect").style.inset = t+"% "+(100-r)+"% "+(100-b)+"% "+l+"%";
      $("worksheet-crop-save").disabled = r <= l || b <= t;
      clearCropOutput();
    }
    function closePhoto() {
      if (openURL) URL.revokeObjectURL(openURL);
      clearCropOutput();
      openURL = selected = null;
      img.removeAttribute("src");
      $("worksheet-photo").hidden = true;
      $("worksheet-cropped-link").removeAttribute("href");
      $("worksheet-cropped-link").hidden = true;
      $("worksheet-crop-preview").hidden = true;
      $("worksheet-crop-preview").removeAttribute("src");
    }
    function closeInbox(announce = true) {
      operation++;
      signed = null;clearTimeout(timer);closePhoto();factor = null;
      $("worksheet-rows").replaceChildren();
      $("worksheet-mfa").hidden = true;
      $("worksheet-mfa-qr").removeAttribute("src");$("worksheet-mfa-qr").hidden = true;
      $("worksheet-mfa-code").value = "";
      $("worksheet-inbox-open").disabled = false;
      $("worksheet-inbox-close").hidden = true;
      if (announce) setText("Inbox closed.");
    }
    const auth = () => {
      if (!D?.sb || D.guest) throw Error(message.parent_sign_in);
      return D.sb.auth;
    };
    $("worksheet-inbox-open").onclick = async () => {
      closeInbox(false);
      const op = operation;
      $("worksheet-inbox-open").disabled = true;
      $("worksheet-inbox-close").hidden = false;
      try {
        const me = auth();
        const factors = await me.mfa.listFactors();
        if (op !== operation) return;
        if (factors.error) throw factors.error;
        factor = factors.data.totp[0]?.id;
        if (!factor) {
          // Resume an incomplete enrollment rather than create unlimited factors.
          for (const old of factors.data.all.filter(f => f.factor_type === "totp" && f.status === "unverified" && f.friendly_name === factorName)) {
            const removal = await me.mfa.unenroll({factorId:old.id});
            if (op !== operation) return;
            if (removal.error) throw removal.error;
          }
          const enrollment = await me.mfa.enroll({factorType:"totp",friendlyName:factorName});
          if (op !== operation) return;
          if (enrollment.error) throw enrollment.error;
          factor = enrollment.data.id;
          $("worksheet-mfa-qr").src = enrollment.data.totp.qr_code;
          $("worksheet-mfa-qr").hidden = false;
          setText("On your own device, scan this QR code with your authenticator app, then enter its six-digit code.");
        } else setText("Enter the six-digit code from your authenticator app.");
        $("worksheet-mfa").hidden = false;
        $("worksheet-mfa-code").focus();
      } catch (e) {
        if (op === operation) { closeInbox(false);setText(e.message); }
      }
    };
    async function load() {
      const op = operation;
      const rows = await api("list",{jwt:signed});
      if (op !== operation || !signed) return;
      const initials = D.get().kids;
      $("worksheet-rows").replaceChildren(...rows.map((row) => {
        const li = document.createElement("li");
        const time = document.createElement("span");
        time.textContent = (initials[row.kid]?.name || "Child") + " · " + new Date(row.created_at).toLocaleString();
        const open = document.createElement("button");
        open.type = "button";open.textContent = "Review photo";
        open.onclick = async () => {
          const op = ++operation;
          closePhoto();
          setText("Opening photo…");
          try {
            const blob = await api("view",{id:row.id,jwt:signed});
            if (op !== operation || !signed) return;
            openURL = URL.createObjectURL(blob);img.src = openURL;selected = row.id;
            cropIDs.forEach((id,i) => {$(id).value = i < 2 ? 0 : 100;});
            $("worksheet-photo").hidden = false;showCrop();
            setText("Crop to the exercise before sharing.");
            api("reviewed",{method:"POST",id:row.id,jwt:signed}).then(updatePhotoCount).catch(()=>{});
          } catch (e) { if (op === operation) setText(e.message); }
        };
        li.append(time,open);return li;
      }));
      setText(rows.length ? "Choose a photo to review." : "No worksheet photos yet.");
    }
    $("worksheet-mfa").onsubmit = async (event) => {
      event.preventDefault();
      const op = ++operation;
      const verify = $("worksheet-mfa-verify");verify.disabled = true;
      try {
        if (!factor) return;
        const code = $("worksheet-mfa-code").value.trim();
        const result = await auth().mfa.challengeAndVerify({factorId:factor,code});
        if (op !== operation) return;
        if (result.error || !result.data.access_token) throw Error("That code could not be verified. Try again.");
        signed = result.data.access_token;
        $("worksheet-mfa").hidden = true;
        $("worksheet-mfa-qr").removeAttribute("src");
        $("worksheet-mfa-qr").hidden = true;
        $("worksheet-mfa-code").value = "";
        timer = setTimeout(() => {closeInbox(false);setText("For privacy, the inbox locked. Open it again to continue.");}, 9*60000);
        await load();
      } catch (e) {
        if (op === operation) {
          if (signed) closeInbox(false);
          setText(e.message);
        }
      } finally {verify.disabled = false;}
    };
    $("worksheet-inbox-close").onclick = () => closeInbox();
    $("lock")?.addEventListener("click", () => closeInbox(false));
    $("signout")?.addEventListener("click", () => closeInbox(false));
    window.addEventListener("pagehide", () => closeInbox(false));
    cropIDs.forEach(id => $(id).addEventListener("input",showCrop));
    const box = $("worksheet-cropper");
    let drag;
    const setEdges = (values) => {
      cropIDs.forEach((id,i) => { $(id).value = values[i]; });
      showCrop();
    };
    function point(event) {
      const r = img.getBoundingClientRect();
      return [Math.round(Math.min(1,Math.max(0,(event.clientX-r.left)/r.width))*100),
        Math.round(Math.min(1,Math.max(0,(event.clientY-r.top)/r.height))*100)];
    }
    function drawCrop(event) {
      if (!drag || drag.id !== event.pointerId ||
          Math.abs(event.clientX-drag.x) < 6 || Math.abs(event.clientY-drag.y) < 6) return false;
      const [x,y] = point(event), [sx,sy] = drag.point;
      if (x === sx || y === sy) return false;
      setEdges([Math.min(x,sx),Math.min(y,sy),Math.max(x,sx),Math.max(y,sy)]);
      drag.changed = true;
      return true;
    }
    box.onpointerdown = (event) => {
      if (!img.naturalWidth || !event.isPrimary || event.button !== 0) return;
      drag = {id:event.pointerId,x:event.clientX,y:event.clientY,point:point(event),prior:cropValues(),changed:false};
      box.setPointerCapture(event.pointerId);
    };
    box.onpointermove = drawCrop;
    function cancelDrag(event) {
      if (!drag || drag.id !== event.pointerId) return;
      if (drag.changed) setEdges(drag.prior);
      drag = null;
    }
    box.onpointercancel = cancelDrag;
    box.onlostpointercapture = cancelDrag;
    box.onpointerup = (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      if (!drawCrop(event)) cancelDrag(event);
      else {
        drag = null;
        void makeCroppedCopy();
      }
    };
    $("worksheet-crop-reset").onclick = () => {
      drag = null;
      setEdges([0,0,100,100]);
      setText("Crop reset. Press and drag to select the exercise.");
    };
    async function makeCroppedCopy() {
      if (!img.naturalWidth || !signed) return;
      const op = operation;
      const revision = cropRevision;
      const [l,t,r,b] = cropValues();
      const x = Math.floor(img.naturalWidth * l/100), y = Math.floor(img.naturalHeight * t/100);
      const w = Math.floor(img.naturalWidth*r/100)-x, h = Math.floor(img.naturalHeight*b/100)-y;
      if (w < 10 || h < 10) { setText("Select a larger area."); return; }
      const canvas = document.createElement("canvas");
      canvas.width = w;canvas.height = h;canvas.getContext("2d").drawImage(img,x,y,w,h,0,0,w,h);
      try {
        const cropped = await jpeg(canvas,0.9);
        if (op !== operation || revision !== cropRevision || !signed) return;
        if (cropURL) URL.revokeObjectURL(cropURL);
        cropURL = URL.createObjectURL(cropped);
        const link = $("worksheet-cropped-link");
        link.href = cropURL;link.hidden = false;
        $("worksheet-crop-preview").src = cropURL;$("worksheet-crop-preview").hidden = false;
        cropCanvas = canvas;
        copy.hidden = !(navigator.clipboard?.write && typeof ClipboardItem === "function");
        sendJack.disabled = false;
        sendJack.hidden = false;
        copyStatus.textContent = "Check the preview before sending. Only this cropped copy is sent to Jack.";
        setText("Cropped preview ready.");
      } catch (e) { if (op === operation) setText(e.message); }
    }
    $("worksheet-crop-save").onclick = makeCroppedCopy;
    copy.onclick = async () => {
      if (!cropCanvas || !signed) return;
      const op = operation, revision = cropRevision, canvas = cropCanvas;
      const png = () => new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error("Could not copy the photo.")), "image/png"));
      try {
        await navigator.clipboard.write([new ClipboardItem({"image/png":png()})]);
        if (op === operation && revision === cropRevision) copyStatus.textContent = "Copied. Paste it where you want to share it.";
      } catch {
        if (op === operation && revision === cropRevision) copyStatus.textContent = "Couldn’t copy in this browser. Use Download cropped photo instead.";
      }
    };
    sendJack.onclick = async () => {
      if (!cropCanvas || !signed || !selected || sendJack.disabled) return;
      const op = operation, rev = cropRevision, id = selected, jwt = signed, canvas = cropCanvas;
      sendJack.disabled = true;
      copyStatus.textContent = "Sending the cropped copy…";
      try {
        let crop;
        for (const quality of [.90,.76,.60,.46,.32,.20]) {
          crop = await jpeg(canvas,quality);
          if (crop.size <= 512*1024) break;
        }
        if (!crop || crop.size > 512*1024) throw Error("Select a smaller area to send to Jack.");
        if (op !== operation || rev !== cropRevision) return;
        const response = await api("send-to-jack",{method:"POST",id,jwt,file:crop});
        if (op === operation && rev === cropRevision) {
          copyStatus.textContent = response.alreadyQueued ? "This photo is already in Jack’s queue." :
            "Sent to Jack. Look for the exercises in your private ChatGPT chat.";
        }
      } catch (error) {
        if (op === operation && rev === cropRevision) {
          copyStatus.textContent = error.message;
          sendJack.disabled = false;
        }
      }
    };
    $("worksheet-delete").onclick = async () => {
      if (!selected || !signed || !confirm("Delete this original worksheet photo from Kids’ Corner?")) return;
      const op = ++operation;
      try {
        await api("delete",{method:"DELETE",id:selected,jwt:signed});
        if (op !== operation) return;
        closePhoto();await load();updatePhotoCount();
      } catch (e) { if (op === operation) setText(e.message); }
    };
  }
})();
