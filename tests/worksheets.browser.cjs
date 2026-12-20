// Run with Node and Playwright/Chromium available. No external calls or real data.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const {join}=require("node:path");
async function main(){
  const root = join(__dirname,"..");
  const {worksheetHandler}=await import("../supabase/functions/worksheets/core.mjs");
  const id="7606d526-3544-4c20-a05f-3d16fa019174", child="a".repeat(64), family={kids:[{name:"Test child",age:9,pin:"demo"}]};
  let row,image,state,origin,handler,calls=0;
  const server=http.createServer(async(req,res)=>{
    try {
      const url=new URL(req.url,origin);
      if(url.pathname==="/functions/v1/worksheets"){
        calls++;
        const packets=[];for await(const chunk of req)packets.push(chunk);
        const response=await handler(new Request(url,{method:req.method,headers:req.headers,
          ...(packets.length?{body:Buffer.concat(packets)}:{})}));
        res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
      }
      const pathname=url.pathname.slice(1);
      if(!/^[\w.-]+$/.test(pathname)){res.writeHead(404).end();return;}
      const ext=pathname.split(".").pop();
      let content=pathname==="config.js"
        ? "window.KC_CONFIG="+JSON.stringify({url:origin,key:"mock-public-key",worksheetUploads:url.searchParams.get("disabled")!== "true"})
        :fs.readFileSync(join(root,pathname));
      if(pathname==="family.js"){
        content=content.toString()+String.raw`
          FAM.ready=async()=>{if(location.pathname==="/parent.html") FAM.sb={
            auth:{mfa:{listFactors:async()=>({data:{all:[],totp:[{id:"fake-factor"}]}}),
            challengeAndVerify:async ({code})=>code==="123456"?{data:{access_token:"parent-session"}}:{error:true}}},
            from:()=>({select:()=>({eq:()=>({order:async()=>({data:[]})})})})
          };};
          FAM.get=()=>({kids:[{name:"Test child",age:9}]});
          FAM.pull=async()=>{};FAM.tok=()=>"`+child+String.raw`";
        `;
      }
      res.writeHead(200,{"content-type":({js:"text/javascript",css:"text/css",html:"text/html"})[ext]||"text/plain"});res.end(content);
    } catch {res.writeHead(500).end();}
  });
  try {
    await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
    origin="http://127.0.0.1:"+server.address().port;
    handler=worksheetHandler({
      child:async key=>key===child?{owner:"family",kid:0,last_used:new Date().toISOString()}:null,
      user:async jwt=>jwt==="parent-session"?{id:"family",claims:{aal:"aal2",amr:[{method:"totp",timestamp:Math.floor(Date.now()/1000)}]}}:null,
      family:async()=>family,
      reserve:async metadata=>{row={...metadata,created_at:new Date().toISOString()};return true;},
      upload:async(_path,bytes)=>{image=bytes;},state:async(_o,_i,next)=>{state=next;},
      list:async()=>state==="ready"?[row]:[],find:async()=>state==="ready"?row:null,
      download:async()=>image,remove:async()=>{image=null;},
    },{origin,makeId:()=>id});
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",args:["--no-sandbox"]});
    try {
      const layout=await browser.newContext({viewport:{width:390,height:820},isMobile:true,hasTouch:true});
      await layout.route("**/*",route=>route.request().url().startsWith(origin)
        ?route.continue():route.abort());
      await layout.addInitScript(()=>{
        localStorage.setItem("kc-me",JSON.stringify({kid:0,t:Date.now()}));
        localStorage.setItem("parent-pin-v1","fixture");
        sessionStorage.setItem("parent-ok","1");
      });
      const page=await layout.newPage(), errors=[];
      page.on("pageerror",e=>errors.push(e.message));
      await page.goto(origin+"/index.html");
      await page.getByRole("button",{name:/Foto vom Arbeitsblatt/}).click();
      const img64=await page.evaluate(()=>{
        const c=document.createElement("canvas");c.width=120;c.height=80;
        const ctx=c.getContext("2d");ctx.fillStyle="navy";ctx.fillRect(0,0,120,80);
        return c.toDataURL().split(",")[1];
      });
      await page.locator("#worksheet-file").setInputFiles({name:"synthetic.png",mimeType:"image/png",buffer:Buffer.from(img64,"base64")});
      await page.getByRole("button",{name:/Send to parents/}).click();
      await page.getByText("Für deine Eltern gespeichert.",{exact:false}).waitFor();
      assert.equal(state,"ready");
      await page.goto(origin+"/parent.html");
      await page.getByRole("button",{name:"Open worksheet inbox"}).click();
      await page.getByLabel("Authenticator code").fill("123456");
      await page.getByRole("button",{name:"Verify",exact:true}).click();
      await page.getByRole("button",{name:"Review photo"}).click();
      await page.waitForFunction(()=>document.getElementById("worksheet-inbox-preview").naturalWidth===120);
      await page.getByLabel("Left (%)").fill("25");
      await page.getByLabel("Right (%)").fill("75");
      await page.getByRole("button",{name:"Make cropped copy"}).click();
      await page.waitForFunction(()=>document.getElementById("worksheet-crop-preview").naturalWidth===60);
      assert.equal(await page.locator("#worksheet-crop-preview").evaluate(e=>e.naturalHeight),80);
      page.once("dialog",d=>d.accept());
      await page.getByRole("button",{name:"Delete original"}).click();
      await page.getByText("No worksheet photos yet.").waitFor();
      assert.equal(state,"deleted");
      await page.getByRole("button",{name:"Lock",exact:true}).click();
      assert.equal(await page.locator("#worksheet-photo").isVisible(),false);
      assert.equal(errors.length,0,errors.join("\n"));
      assert.equal(calls,5);
      console.log("Passed: child uploads synthetic photo from mobile layout; parent verifies, reviews, crops, and deletes it.");
    }finally{await browser.close();}
  }finally{server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
