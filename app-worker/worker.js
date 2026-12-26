/* The app on the phone, always at the same address (an icon on the Home Screen keeps working).
   The computer's own address (a free Cloudflare quick tunnel) changes when it sleeps or restarts:
   this Worker finds the current one from the computer code and passes every request through.
   The computer asleep / off: a small page that waits for it (links pasted there start when it is back). */
const API = "https://nexus-api.noambens2013.workers.dev";
const YEAR = 365 * 86400;

function cookies(req) {
  const out = {};
  for (const p of (req.headers.get("Cookie") || "").split(/;\s*/)) { const i = p.indexOf("="); if (i > 0) out[p.slice(0, i)] = decodeURIComponent(p.slice(i + 1)); }
  return out;
}
let ENV = {};
async function lookup(code) {
  try {
    const r = ENV.API ? await ENV.API.fetch(`${API}/ytm/find/${code}`) : await fetch(`${API}/ytm/find/${code}`);
    if (!r.ok) return "";
    const u = (await r.json()).url || "";
    return /^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(u) ? u : "";
  } catch { return ""; }
}
async function pass(req, base, url) {
  const h = new Headers(req.headers);
  for (const k of ["host", "cf-connecting-ip", "x-forwarded-host", "x-real-ip"]) h.delete(k);
  h.set("X-Forwarded-Host", url.host);
  h.set("X-Forwarded-Proto", "https");
  const init = {method: req.method, headers: h, redirect: "manual"};
  if (!["GET", "HEAD"].includes(req.method)) init.body = await req.clone().arrayBuffer();
  try {
    const r = await fetch(base + url.pathname + url.search, init);
    if ([502, 530].includes(r.status) && /trycloudflare|cloudflare/i.test(r.headers.get("server") || "") && !(r.headers.get("content-type") || "").includes("json")) return null;   // the tunnel itself is gone
    return r;
  } catch { return null; }
}
function finish(r, url, base, code, extra = []) {
  const h = new Headers(r.headers);
  const loc = h.get("Location");
  if (loc && loc.startsWith(base)) h.set("Location", loc.slice(base.length) || "/");
  h.append("Set-Cookie", `ytc=${code}; Path=/; Max-Age=${YEAR}; Secure; SameSite=Lax`);
  h.append("Set-Cookie", `ytt=${encodeURIComponent(base)}; Path=/; Max-Age=${YEAR}; Secure; SameSite=Lax`);
  for (const c of extra) h.append("Set-Cookie", c);
  h.set("Cache-Control", h.get("Cache-Control") || "no-store");
  return new Response(r.body, {status: r.status, statusText: r.statusText, headers: h});
}
export default {
  async fetch(req, env) {
    ENV = env || {};
    const url = new URL(req.url), ck = cookies(req);
    const code = (url.searchParams.get("c") || ck.ytc || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    if (code.length !== 6) return Response.redirect("https://ytmp3mp4.noambens2013.workers.dev/c/", 302);
    if (url.pathname === "/__ping") { const b = await lookup(code); let on = false;
      if (b) { try { on = (await (await fetch(b + "/version")).json()).app === "ytmp3mp4"; } catch {} }
      return new Response(JSON.stringify({on}), {headers: {"Content-Type": "application/json", "Cache-Control": "no-store"}}); }
    let base = ck.ytc === code && /^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(ck.ytt || "") ? ck.ytt : "";
    let r = base ? await pass(req, base, url) : null;
    if (!r) { const nb = await lookup(code); if (nb && nb !== base) { base = nb; r = await pass(req, base, url); } }
    if (r) return finish(r, url, base, code);
    const nav = req.method === "GET" && (req.headers.get("Accept") || "").includes("text/html");
    if (!nav) return new Response(JSON.stringify({error: "offline"}), {status: 503, headers: {"Content-Type": "application/json", "Cache-Control": "no-store"}});
    return new Response(OFFLINE.replaceAll("__CODE__", code), {status: 200, headers: {"Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store",
      "Set-Cookie": `ytc=${code}; Path=/; Max-Age=${YEAR}; Secure; SameSite=Lax`}});
  },
};
const OFFLINE = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black"><meta name="apple-mobile-web-app-title" content="MP3 &amp; MP4">
<meta name="theme-color" content="#000"><link rel="apple-touch-icon" href="https://ytmp3mp4.noambens2013.workers.dev/img/logo.png"><title>MP3 &amp; MP4</title>
<style>body{margin:0;background:#000;color:#f3f4f8;font:16px -apple-system,system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center}
main{max-width:420px;padding:24px}img{width:84px;height:84px;border-radius:20px}h1{font-size:21px;margin:16px 0 6px}p{color:#a1a3ae;margin:0 0 18px}
.dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:#f5c542;margin-inline-end:8px;animation:p 1s infinite alternate}@keyframes p{to{opacity:.3}}
input{width:100%;box-sizing:border-box;background:#111;border:1px solid #333;color:#fff;border-radius:12px;padding:12px;font:inherit;margin:8px 0}
button{border:0;border-radius:999px;padding:11px 18px;font:inherit;font-weight:700;background:linear-gradient(90deg,#4a7cf7,#d9be6a);color:#fff;margin:4px}
button.s{background:#222}ul{list-style:none;padding:0;text-align:start;font-size:14px;color:#a1a3ae}li{border-top:1px solid #222;padding:6px 0;overflow-wrap:anywhere}</style></head>
<body><main><img src="https://ytmp3mp4.noambens2013.workers.dev/img/logo.png" alt=""><h1 id="t"></h1><p id="n"></p>
<div><span class="dot"></span><span id="w"></span></div><br><input id="l" inputmode="url" placeholder="https://youtube.com/…">
<button id="a3" type="button">MP3</button><button id="a4" class="s" type="button">MP4</button><ul id="q"></ul></main>
<script>
const he=/^he/.test(navigator.language),fr=/^fr/.test(navigator.language),L=(h,f,e)=>he?h:fr?f:e;if(he)document.documentElement.dir="rtl";
t.textContent=L("המחשב לא מחובר כרגע","L'ordinateur n'est pas connecté","The computer is not connected");
n.textContent=L("כנראה ישן או כבוי. האפליקציה תיפתח לבד כשהוא יחזור. אפשר להדביק קישורים: הם יורדו כשהוא יידלק.","Il est sans doute en veille ou éteint. L'app s'ouvrira toute seule à son retour. Tu peux coller des liens : ils seront téléchargés à son retour.","It's probably asleep or off. The app opens by itself when it's back. You can paste links: they download when it's on.");
w.textContent=L("בודק כל 10 שניות…","Nouvel essai toutes les 10 s…","Checking every 10 s…");
const Q=()=>JSON.parse(localStorage.getItem("waiting")||"[]"),draw=()=>{q.innerHTML=Q().map(x=>"<li>"+x.f.toUpperCase()+" · "+x.u.replace(/[<>&]/g,"")+"</li>").join("")};draw();
const add=f=>{const u=l.value.trim();if(!/^https?:\\/\\/\\S+$/.test(u))return;const a=Q();a.push({u,f});localStorage.setItem("waiting",JSON.stringify(a));l.value="";draw()};a3.onclick=()=>add("mp3");a4.onclick=()=>add("mp4");
async function ping(){try{const d=await(await fetch("/__ping?c=__CODE__",{cache:"no-store"})).json();if(d.on){const a=Q();localStorage.setItem("waiting","[]");location.replace("/?c=__CODE__"+(a.length?"&dl="+encodeURIComponent(JSON.stringify(a)):""));return}}catch{}setTimeout(ping,10000)}setTimeout(ping,10000);
</script></body></html>`;
