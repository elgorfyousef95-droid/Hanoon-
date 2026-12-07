const CACHE_NAME = "mas-shell-v5";
const DB_NAME = "lames-offline-library";
const DB_VERSION = 1;
const STORE = "packages";
const packages = [
 {id:"ludo",title:"لودو",subtitle:"رقعة بأربع ألوان وغرف اللعب",icon:"L",cover:"https://www.abeectoys.com/cdn/shop/files/AMZ-1246-Image-6_700x700.jpg?v=1686926255",files:["/games/ludo.html","/supabase.js"],assets:["https://www.abeectoys.com/cdn/shop/files/AMZ-1246-Image-6_700x700.jpg?v=1686926255","https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm","https://esm.sh/@supabase/supabase-js@2"]},
 {id:"domino",title:"الدومينو",subtitle:"طاولة اللعب والقطع والغرف",icon:"D",cover:"https://i.tgrthaber.com/images/2025/3/24/domino-nedir-ve-nasil-oynanir-domino-oyunu-toplam-kacta-biter-3209914_202503241741_4.jpg",files:["/games/domino.html","/games/domino.js","/supabase.js"],assets:["https://i.tgrthaber.com/images/2025/3/24/domino-nedir-ve-nasil-oynanir-domino-oyunu-toplam-kacta-biter-3209914_202503241741_4.jpg","https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm","https://esm.sh/@supabase/supabase-js@2"]},
 {id:"chess",title:"الشطرنج",subtitle:"اللعب المحلي وغرف الشطرنج أونلاين",icon:"C",cover:"https://images.unsplash.com/photo-1586165368502-1bad197a6461?auto=format&fit=crop&w=1400&q=85",files:["/games/chess.html","/games/chess-online.js","/supabase.js"],assets:["https://images.unsplash.com/photo-1586165368502-1bad197a6461?auto=format&fit=crop&w=1400&q=85","https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm","https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm","https://esm.sh/@supabase/supabase-js@2"]},
 {id:"millionaire",title:"من سيربح المليار",subtitle:"اللعبة والأسئلة وملفات الجولات",icon:"M",cover:"https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1400&q=85",files:["/games/millionaire.html","/games/millionaire-offline.html","/games/millionaire-room.html","/games/millionaire-play.html","/games/millionaire-result.html","/games/millionaire-rules.html","/supabase.js"],assets:["https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1400&q=85","https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm","https://esm.sh/@supabase/supabase-js@2"]},
 {id:"detective",title:"المحقق والقضايا",subtitle:"ملفات القضايا والتحقيقات والأدلة",icon:"I",cover:"/assets/case-files-museum-bg.webp",files:["/cases.html","/case-dossier.html","/case-board.html","/case-lab.html","/case-interrogation.html","/case-camera.html","/case-rooms.html","/supabase.js","/assets/case-files-museum-bg.webp"],assets:["https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm","https://esm.sh/@supabase/supabase-js@2","https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1800&q=85","https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=1800&q=85","https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1800&q=85","https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1800&q=85","https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1800&q=85","https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1800&q=85","https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1800&q=85"]},
 {id:"arena",title:"ساحة الألعاب",subtitle:"مكتبة الألعاب والواجهة الرئيسية",icon:"A",cover:"https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1400&q=85",files:["/games.html","/home.html","/manifest.webmanifest","/style.css","/lames-pwa.svg"],assets:["https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1400&q=85","https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm","https://esm.sh/@supabase/supabase-js@2"]}
];
const $=id=>document.getElementById(id);
function openDb(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE,{keyPath:"id"})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function readAll(){const db=await openDb();return new Promise((resolve,reject)=>{const req=db.transaction(STORE).objectStore(STORE).getAll();req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error)})}
async function saveRecord(record){const db=await openDb();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).put(record);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}
async function deleteRecord(id){const db=await openDb();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}
async function cachePage(path,cache){const response=await fetch(path,{cache:"reload",credentials:"same-origin"});if(!response.ok)throw new Error("تعذر تنزيل "+path+" ("+response.status+")");await cache.put(path,response.clone());return Number(response.headers.get("content-length")||0)}
async function cacheExternal(url,cache){const request=new Request(url,{mode:"no-cors",credentials:"omit"});const cached=await cache.match(request);if(cached)return 0;const response=await fetch(request,{cache:"reload"});if(!(response.ok||response.type==="opaque"))throw new Error("تعذر تنزيل الصورة الخارجية");await cache.put(request,response.clone());return Number(response.headers.get("content-length")||0)}
function setStatus(s){$("status").textContent=s}
function formatBytes(n){if(n<1024)return n+" B";if(n<1048576)return (n/1024).toFixed(1)+" KB";return (n/1048576).toFixed(1)+" MB"}
async function refresh(){const saved=await readAll();$("savedCount").textContent=saved.length;$("savedSize").textContent=formatBytes(saved.reduce((a,x)=>a+(x.bytes||0),0));$("connection").textContent=navigator.onLine?"متصل":"أوفلاين";$("downloadedList").innerHTML=saved.length?saved.map(x=>'<div class="item"><div><strong>'+x.title+'</strong><small>آخر تنزيل: '+new Date(x.savedAt).toLocaleString("ar-EG")+' · '+formatBytes(x.bytes||0)+'</small></div><button class="btn" data-remove="'+x.id+'">إزالة</button></div>').join(""):'<div style="font-size:10px;color:#a9b0c5">لسه مفيش حزم محفوظة. اختار لعبة واضغط تحميل.</div>';$("downloadedList").querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>removePackage(b.dataset.remove));document.querySelectorAll("[data-download]").forEach(b=>{const exists=saved.some(x=>x.id===b.dataset.download);b.textContent=exists?"تحديث الحزمة":"تحميل الحزمة";const st=document.querySelector('[data-state="'+b.dataset.download+'"]');if(st){st.textContent=exists?"محفوظة على جهازك":"غير محمّلة";st.classList.toggle("done",exists)}})}
async function downloadCaseArchive(){
  const {supabase}=await import("./supabase.js");
  const queries=await Promise.all([
    supabase.from("lames_cases").select("*").eq("status","published").order("sort_order"),
    supabase.from("lames_case_chapters").select("*").order("chapter_no"),
    supabase.from("lames_case_locations").select("*").order("sort_order"),
    supabase.from("lames_case_evidence").select("*").order("sort_order"),
    supabase.from("lames_case_suspects").select("*").order("sort_order"),
    supabase.from("lames_case_puzzles").select("*").order("sort_order"),
    supabase.from("lames_case_interviews").select("*").order("sort_order")
  ]);
  for(const result of queries)if(result.error)throw result.error;
  const [cases,chapters,locations,evidence,suspects,puzzles,interviewsData]=queries.map(x=>x.data||[]);
  const archive={cases,chapters,locations,evidence,suspects,puzzles,interviewsData,at:Date.now()};
  localStorage.setItem("lames-case-archive-cache",JSON.stringify(archive));
  const images=new Set();
  for(const row of [...cases,...locations]){
    for(const key of ["cover_path","hero_path","background_path"]){
      const value=row?.[key];
      if(typeof value==="string"&&/^https:\/\//i.test(value))images.add(value);
    }
  }
  return {images:[...images],bytes:new Blob([JSON.stringify(archive)]).size};
}
async function downloadPackage(id,button){
  const pack=packages.find(x=>x.id===id);if(!pack)return;
  button.disabled=true;const card=button.closest(".pack"),progress=card.querySelector(".progress"),bar=progress.querySelector("i");
  progress.classList.add("show");setStatus("بدأ تنزيل حزمة "+pack.title+"…");
  let bytes=0,done=0,files=[...pack.files],assets=[...pack.assets];
  try{
    if(!("serviceWorker"in navigator))throw new Error("المتصفح لا يدعم التخزين دون اتصال");
    await navigator.serviceWorker.register("/sw.js");await navigator.serviceWorker.ready;
    const cache=await caches.open(CACHE_NAME);
    if(id==="detective"){
      setStatus("جاري تنزيل ملفات القضايا والأدلة من قاعدة البيانات…");
      const archive=await downloadCaseArchive();bytes+=archive.bytes;assets=[...assets,...archive.images];
      setStatus("تم حفظ "+archive.images.length+" خلفية وصورة خاصة بالقضايا.");
    }
    const total=files.length+assets.length;
    for(const path of files){bytes+=await cachePage(path,cache);done++;bar.style.width=Math.round(done/total*100)+"%";setStatus("جاري حفظ ملفات "+pack.title+" ("+done+"/"+total+")")}
    for(const url of assets){bytes+=await cacheExternal(url,cache);done++;bar.style.width=Math.round(done/total*100)+"%";setStatus("جاري حفظ الصور والخلفيات ("+done+"/"+total+")")}
    await saveRecord({id:pack.id,title:pack.title,bytes,savedAt:Date.now(),files,assets});
    setStatus("اكتمل تنزيل "+pack.title+". المحتوى والبيانات المتاحة محفوظة على جهازك.");await refresh();
  }catch(e){setStatus("التحميل لم يكتمل: "+(e.message||e)+" — اتأكد من الاتصال وجرب مرة تانية.")}
  finally{button.disabled=false;setTimeout(()=>progress.classList.remove("show"),700)}
}
async function removePackage(id){const records=await readAll();const target=records.find(x=>x.id===id);if(!target)return;const others=records.filter(x=>x.id!==id);const keep=new Set(others.flatMap(x=>[...(x.files||[]),...(x.assets||[])]));const cache=await caches.open(CACHE_NAME);for(const path of [...(target.files||[]),...(target.assets||[])])if(!keep.has(path))await cache.delete(path);await deleteRecord(id);setStatus("تمت إزالة الحزمة من قائمة التنزيلات.");await refresh()}
function render(){ $("packages").innerHTML=packages.map(p=>'<article class="pack" style="--cover:url(&quot;'+p.cover+'&quot;)"><div class="pack-top"><span class="pack-icon">'+p.icon+'</span><span class="state" data-state="'+p.id+'">غير محمّلة</span></div><h3>'+p.title+'</h3><p>'+p.subtitle+'</p><div class="actions"><button class="btn primary" data-download="'+p.id+'">تحميل الحزمة</button><a class="btn" href="'+(p.id==="detective"?"/cases.html":p.id==="arena"?"/games.html":p.id==="ludo"?"/games/ludo.html":p.id==="domino"?"/games/domino.html":p.id==="chess"?"/games/chess.html":"/games/millionaire.html")+'" style="display:grid;place-items:center">فتح</a></div><div class="progress"><i></i></div></article>').join("");$("packages").querySelectorAll("[data-download]").forEach(b=>b.onclick=()=>downloadPackage(b.dataset.download,b))}
if("serviceWorker"in navigator)navigator.serviceWorker.register("/sw.js").catch(()=>{});render();refresh().catch(e=>setStatus("تعذر قراءة المكتبة: "+e.message));window.addEventListener("online",refresh);window.addEventListener("offline",refresh);
