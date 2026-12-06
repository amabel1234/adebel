const API_BASE = "";
const TOKEN_KEY = "nixx_admin_token";
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
let currentRole = null;
let scriptItems = [];
let editingScriptId = "";

function getToken(){ return sessionStorage.getItem(TOKEN_KEY) || ""; }
function setToken(token){ sessionStorage.setItem(TOKEN_KEY, token); }
function clearToken(){ sessionStorage.removeItem(TOKEN_KEY); }
function escapeHtml(value){ return String(value ?? "").replace(/[&<>'"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c])); }
function formatDate(value){ const d = new Date(value); return Number.isNaN(d.getTime()) ? "-" : d.toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short"}); }
async function apiJson(response){ const text = await response.text(); let data; try{ data = JSON.parse(text); }catch{ throw new Error(`API bukan JSON (HTTP ${response.status})`); } if(!response.ok) throw new Error(data.message || data.error || `HTTP ${response.status}`); return data; }
async function apiFetch(path, options={}){ const headers = new Headers(options.headers || {}); const token = getToken(); if(token) headers.set("Authorization", `Bearer ${token}`); return fetch(`${API_BASE}${path}`, {...options, headers, cache: options.cache || "no-store"}); }
function showLogin(show=true){ $("#loginScreen").classList.toggle("hidden", !show); $("#adminApp").classList.toggle("hidden", show); }
async function verifyAdmin(token){ const r = await fetch(`${API_BASE}/api/role`, {headers:{Authorization:`Bearer ${token}`},cache:"no-store"}); const data = await apiJson(r); if(data.role !== "admin") throw new Error("Token bukan ADMIN_TOKEN."); return data; }

async function boot(){ const token=getToken(); if(!token){showLogin(true);return;} try{ const data=await verifyAdmin(token); enterAdmin(data.role); }catch(error){ clearToken(); showLogin(true); $("#loginError").textContent=error.message || "Token tidak valid."; } }
function enterAdmin(role){ currentRole=role; showLogin(false); $("#roleBadge").textContent=String(role).toUpperCase(); $("#settingsRole").textContent=String(role).toUpperCase(); loadDashboard(); }

$("#loginForm")?.addEventListener("submit", async e=>{ e.preventDefault(); const token=$("#loginToken").value.trim(); if(!token) return; const btn=e.currentTarget.querySelector("button"); $("#loginError").textContent="Memeriksa token..."; btn.disabled=true; try{ const data=await verifyAdmin(token); setToken(token); $("#loginToken").value=""; $("#loginError").textContent=""; enterAdmin(data.role); }catch(error){ $("#loginError").textContent=error.message || "Token invalid."; }finally{btn.disabled=false;} });
$("#logoutBtn")?.addEventListener("click",()=>{clearToken();currentRole=null;showLogin(true);$("#loginToken").value="";$("#loginError").textContent="";});

const pageInfo={dashboard:["Dashboard","Kontrol utama NIXX VIP."],licenses:["License Database","Generate, lihat, dan hapus license key."],scripts:["Script Products","Upload dan kelola produk SC yang tampil di storefront."],features:["Pusat Fitur","Atur slot fitur yang tampil di halaman utama."],app:["Nixx Music App","Versi, ukuran, catatan rilis, dan statistik unduhan APK."],announcement:["Announcement","Atur banner pengumuman storefront."],testimonials:["Testimoni","Tambah dan kelola ulasan pembeli di storefront."],settings:["Settings","Info session dan konfigurasi panel."]};
function goPage(page){ const info=pageInfo[page]||pageInfo.dashboard; $$(".admin-nav button").forEach(b=>b.classList.toggle("active",b.dataset.page===page)); $$(".admin-page").forEach(p=>p.classList.toggle("active",p.id===`page-${page}`)); $("#pageTitle").textContent=info[0];$("#pageSubtitle").textContent=info[1];$("#adminSidebar").classList.remove("open"); }
$$(".admin-nav button").forEach(b=>b.addEventListener("click",()=>goPage(b.dataset.page)));
$$("[data-goto]").forEach(b=>b.addEventListener("click",()=>goPage(b.dataset.goto)));
$("#mobileToggle")?.addEventListener("click",()=>$("#adminSidebar").classList.toggle("open"));

function renderLicenses(items){ const list=$("#licenseList"); if(!items.length){list.innerHTML='<div class="item-card">Belum ada license.</div>';return;} list.innerHTML=items.map(x=>`<article class="item-card"><div class="item-head"><strong>${escapeHtml(x.key)}</strong><span class="tag">${escapeHtml(String(x.status||"unknown").toUpperCase())}</span></div><div class="item-meta"><span>Pembeli<b>${escapeHtml(x.customer||"-")}</b></span><span>Paket<b>${escapeHtml(x.planDays||"-")} Hari</b></span><span>Dibuat<b>${escapeHtml(formatDate(x.createdAt))}</b></span><span>Expired<b>${escapeHtml(formatDate(x.expiresAt))}</b></span></div><div class="form-actions">${currentRole==="admin"?`<button class="button button-danger delete-license" data-key="${escapeHtml(x.key)}" type="button">Delete</button>`:""}</div></article>`).join(""); list.querySelectorAll(".delete-license").forEach(b=>b.addEventListener("click",()=>deleteLicense(b.dataset.key,b))); }
async function loadLicenses(){ const list=$("#licenseList"); if(!list)return; list.innerHTML='<div class="item-card">Mengambil license...</div>'; try{const data=await apiJson(await apiFetch(`/api/licenses/list?ts=${Date.now()}`)); renderLicenses(Array.isArray(data.licenses)?data.licenses:[]); $("#statLicenses").textContent=Array.isArray(data.licenses)?data.licenses.length:0; $("#statActive").textContent=(data.licenses||[]).filter(x=>String(x.status).toLowerCase()==="active").length;}catch(e){list.innerHTML=`<div class="item-card">${escapeHtml(e.message)}</div>`;}}
async function deleteLicense(key,button){ if(!confirm(`Hapus key ${key}?`))return;button.disabled=true; try{await apiJson(await apiFetch("/api/licenses/delete",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({key})}));loadLicenses();}catch(e){alert(e.message);}finally{button.disabled=false;} }
$("#refreshKeys")?.addEventListener("click",loadLicenses);

$("#issueForm")?.addEventListener("submit",async e=>{e.preventDefault();const btn=e.currentTarget.querySelector("button[type=submit]");btn.disabled=true;btn.textContent="Generating...";try{const data=await apiJson(await apiFetch("/api/licenses/issue",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({customer:$("#customer").value.trim(),days:Number($("#days").value)})}));$("#generatedKey").textContent=data.key;$("#result").hidden=false;$("#sendWhatsapp").href=`https://wa.me/6283182791150?text=${encodeURIComponent(`Halo, ini license key NIXX VIP kamu: ${data.key}. Paket: ${data.planDays} hari.`)}`;$("#customer").value="";loadLicenses();loadDashboard();}catch(e){alert(e.message);}finally{btn.disabled=false;btn.textContent="Generate Key ↗";}});
$("#copyKey")?.addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("#generatedKey").textContent.trim());$("#copyKey").textContent="Copied ✓";setTimeout(()=>$("#copyKey").textContent="Copy Key",1500);}catch{alert("Clipboard tidak tersedia.");}});

function fileToDataUrl(file){ return new Promise((resolve,reject)=>{ if(!file)return resolve("");const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(file);}); }
function imageToDataUrl(file){
  return new Promise((resolve,reject)=>{
    if(!file)return resolve("");
    if(file.size>8_000_000)return reject(new Error("Cover maksimal 8 MB sebelum dikompres."));
    const reader=new FileReader();
    reader.onerror=reject;
    reader.onload=()=>{
      const image=new Image();
      image.onerror=()=>reject(new Error("Cover tidak bisa dibaca."));
      image.onload=()=>{
        const maxSide=1600, scale=Math.min(1,maxSide/Math.max(image.naturalWidth,image.naturalHeight));
        const canvas=document.createElement("canvas");
        canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
        canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
        canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);
        resolve(canvas.toDataURL("image/jpeg",.82));
      };
      image.src=String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
function uniqueScriptProducts(items){
  const seen=new Set();
  return (Array.isArray(items)?items:[]).filter(item=>{
    const key=[item.title,item.price,item.badge,item.version,item.category,item.description,item.orderLabel,item.orderUrl,item.featured?"featured":"standard",...(Array.isArray(item.features)?item.features:[])].map(value=>String(value??"").trim().toLowerCase()).join("|");
    if(seen.has(key))return false;
    seen.add(key);
    return true;
  });
}
function resetScriptForm(keepStatus=false){
  const form=$("#scriptUploadForm");
  form?.reset();
  editingScriptId="";
  $("#scriptEditId").value="";
  $("#scriptFormTitle").textContent="Upload Produk SC";
  $("#scriptSubmitButton").textContent="Publish Produk SC ↗";
  $("#cancelScriptEdit").classList.add("hidden");
  $("#scriptCoverPreview").classList.add("hidden");
  $("#scriptCoverPreview").removeAttribute("src");
  if(!keepStatus)$("#scriptUploadStatus").textContent="";
}
function startEditScript(id){
  const item=scriptItems.find(x=>x.id===id);
  if(!item)return;
  editingScriptId=id;
  $("#scriptEditId").value=id;
  $("#scriptTitle").value=item.title||"";
  $("#scriptPrice").value=item.price||"";
  $("#scriptBadge").value=item.badge||"";
  $("#scriptVersion").value=item.version||"";
  $("#scriptCategory").value=item.category||"";
  $("#scriptOrderLabel").value=item.orderLabel||"Order Sekarang";
  $("#scriptOrderUrl").value=item.orderUrl||"";
  $("#scriptDescription").value=item.description||"";
  $("#scriptFeatures").value=Array.isArray(item.features)?item.features.join("\n"):"";
  $("#scriptFeatured").checked=Boolean(item.featured);
  $("#scriptFile").value="";
  $("#scriptCover").value="";
  if(item.imageUrl){$("#scriptCoverPreview").src=item.imageUrl;$("#scriptCoverPreview").classList.remove("hidden");}
  $("#scriptFormTitle").textContent=`Edit Produk: ${item.title||"SC"}`;
  $("#scriptSubmitButton").textContent="Simpan Perubahan ↗";
  $("#cancelScriptEdit").classList.remove("hidden");
  $("#scriptUploadStatus").textContent="Mode edit aktif. File boleh dikosongkan jika tidak ingin menggantinya.";
  goPage("scripts");
  $("#scriptTitle").focus();
  window.scrollTo({top:0,behavior:"smooth"});
}
function renderScripts(items){
  scriptItems=uniqueScriptProducts(items);
  items=scriptItems;
  const list=$("#scriptAdminList");
  $("#statScripts").textContent=items.length;
  if(!items.length){list.innerHTML='<div class="item-card">Belum ada produk SC.</div>';return;}
  list.innerHTML=items.map(x=>`<article class="item-card"><div class="item-head"><div style="display:flex;gap:12px;align-items:center"><img class="admin-product-thumb" src="${escapeHtml(x.imageUrl||"")}" alt="" loading="lazy" onerror="this.classList.add('hidden')"><strong>${escapeHtml(x.title)}</strong></div><span class="tag">${escapeHtml(x.price||"HARGA")}</span></div><div class="item-meta"><span>Badge<b>${escapeHtml(x.badge||"-")}</b></span><span>Versi<b>${escapeHtml(x.version||"Latest")}</b></span><span>Kategori<b>${escapeHtml(x.category||"Script Roblox")}</b></span><span>Diperbarui<b>${escapeHtml(formatDate(x.updatedAt||x.createdAt))}</b></span></div><p class="admin-muted" style="margin-top:10px">${escapeHtml(x.description||"")}</p><div class="form-actions"><button class="button button-secondary edit-script" data-id="${escapeHtml(x.id)}" type="button">Edit Produk</button><button class="button button-danger delete-script" data-id="${escapeHtml(x.id)}" type="button">Hapus Produk</button></div></article>`).join("");
  list.querySelectorAll(".edit-script").forEach(button=>button.addEventListener("click",()=>startEditScript(button.dataset.id)));
  list.querySelectorAll(".delete-script").forEach(button=>button.addEventListener("click",()=>deleteScript(button.dataset.id,button)));
}
async function loadScripts(){const list=$("#scriptAdminList");if(!list)return;list.innerHTML='<div class="item-card">Mengambil produk SC...</div>';try{const data=await apiJson(await apiFetch(`/api/scripts?ts=${Date.now()}`));renderScripts(Array.isArray(data.scripts)?data.scripts:[]);}catch(e){list.innerHTML=`<div class="item-card">${escapeHtml(e.message)}</div>`;}}
async function deleteScript(id,button){if(!confirm("Hapus produk SC dari storefront?"))return;button.disabled=true;try{await apiJson(await apiFetch("/api/scripts",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})}));if(editingScriptId===id)resetScriptForm();await loadScripts();}catch(e){alert(e.message);}finally{button.disabled=false;}}
$("#scriptCover")?.addEventListener("change",e=>{const f=e.target.files?.[0],img=$("#scriptCoverPreview");if(!f){img.classList.add("hidden");img.removeAttribute("src");return;}if(!/^image\/(?:jpeg|png|webp)$/i.test(f.type))return alert("Cover harus JPG, PNG, atau WebP.");img.src=URL.createObjectURL(f);img.classList.remove("hidden");});
$("#refreshScripts")?.addEventListener("click",loadScripts);
$("#cancelScriptEdit")?.addEventListener("click",resetScriptForm);
$("#scriptUploadForm")?.addEventListener("submit",async e=>{
  e.preventDefault();
  const form=e.currentTarget,btn=$("#scriptSubmitButton"),script=$("#scriptFile").files?.[0],cover=$("#scriptCover").files?.[0],isEdit=Boolean(editingScriptId);
  if(!isEdit&&(!script||!cover))return alert("Produk baru wajib memilih cover dan file SC.");
  if(script&&!/\.(lua|txt)$/i.test(script.name))return alert("File script harus .lua atau .txt.");
  btn.disabled=true;btn.textContent=isEdit?"Menyimpan...":"Publishing...";$("#scriptUploadStatus").textContent=isEdit?"Menyimpan perubahan produk...":"Mengupload produk SC...";
  try{
    const [scriptBase64,imageBase64]=await Promise.all([fileToDataUrl(script),imageToDataUrl(cover)]);
    const features=$("#scriptFeatures").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    const payload={id:editingScriptId,title:$("#scriptTitle").value.trim(),price:$("#scriptPrice").value.trim(),badge:$("#scriptBadge").value.trim(),version:$("#scriptVersion").value.trim(),category:$("#scriptCategory").value.trim(),description:$("#scriptDescription").value.trim(),features,orderLabel:$("#scriptOrderLabel").value.trim(),orderUrl:$("#scriptOrderUrl").value.trim(),featured:$("#scriptFeatured").checked,scriptBase64,scriptName:script?.name||"",imageBase64,imageName:cover?.name||"cover.jpg"};
    const data=await apiJson(await apiFetch("/api/scripts",{method:isEdit?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}));
    const message=`✓ ${data.message||"Produk berhasil disimpan."}`;
    resetScriptForm(true);$("#scriptUploadStatus").textContent=message;await loadScripts();loadDashboard();window.dispatchEvent(new CustomEvent("nixx:script-published",{detail:data.script||null}));
  }catch(error){$("#scriptUploadStatus").textContent=error.message||"Gagal menyimpan produk.";}finally{btn.disabled=false;btn.textContent=editingScriptId?"Simpan Perubahan ↗":"Publish Produk SC ↗";}
});

async function loadAnnouncement(){try{const data=await apiJson(await fetch(`/api/announcement?ts=${Date.now()}`,{cache:"no-store"}));const a=data.announcement||{};$("#announcementText").value=a.text||"";$("#announcementType").value=a.type||"info";$("#announcementEnabled").checked=Boolean(a.enabled);$("#statAnnouncement").textContent=a.enabled?"ON":"OFF";}catch{}}
$("#announcementForm")?.addEventListener("submit",async e=>{e.preventDefault();const status=$("#announcementStatus");status.textContent="Menyimpan...";try{await apiJson(await apiFetch("/api/announcement",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:$("#announcementText").value.trim(),type:$("#announcementType").value,enabled:$("#announcementEnabled").checked})}));status.textContent="✓ Announcement tersimpan.";$("#statAnnouncement").textContent=$("#announcementEnabled").checked?"ON":"OFF";}catch(e){status.textContent=e.message;}});

let appShots=[];
function renderAppShots(shots){
  appShots=Array.isArray(shots)?shots:[];
  const box=$("#appShots"); if(!box)return;
  if(!appShots.length){box.innerHTML='<div class="item-card" style="grid-column:1/-1">Belum ada screenshot. Halaman memakai tampilan bawaan.</div>';return;}
  box.innerHTML=appShots.map((s,i)=>`<figure style="margin:0;border:1px solid var(--admin-border);border-radius:12px;overflow:hidden;background:var(--a-soft)"><img src="${escapeHtml(s.url)}" alt="" loading="lazy" style="width:100%;aspect-ratio:9/16;object-fit:cover;display:block;background:#0b0c13"><figcaption style="padding:7px 8px;font-size:11px;color:var(--a-muted)">${escapeHtml(s.caption||"Tampilan "+(i+1))}</figcaption><button class="button button-danger del-shot" data-id="${escapeHtml(s.id)}" type="button" style="width:calc(100% - 16px);margin:0 8px 8px">Hapus</button></figure>`).join("");
  box.querySelectorAll(".del-shot").forEach(b=>b.addEventListener("click",()=>removeShot(b.dataset.id,b)));
}
async function removeShot(id,button){
  if(!confirm("Hapus screenshot ini?"))return;
  button.disabled=true;
  try{
    const data=await apiJson(await apiFetch("/api/app-info",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({removeScreenshot:id})}));
    renderAppShots(data.app?.screenshots);
    $("#shotStatus").textContent="Screenshot dihapus.";
  }catch(e){alert(e.message);}finally{button.disabled=false;}
}
async function loadApkStatus(){
  const notice=$("#apkBlobNotice"); if(!notice)return;
  try{
    const data=await apiJson(await fetch("/api/apk-upload",{cache:"no-store"}));
    if(data.configured){notice.style.display="none";return;}
    notice.style.display="block";
    notice.innerHTML="⚠ Upload langsung belum aktif. "+escapeHtml(data.message||"")+"<br><br>Sementara itu kamu tetap bisa mengisi <b>Link unduhan</b> di form atas (Google Drive, Telegram, atau hosting lain).";
  }catch{notice.style.display="none";}
}
async function loadAppInfo(){
  const status=$("#appInfoStatus");
  try{
    const data=await apiJson(await apiFetch(`/api/app-info?ts=${Date.now()}`));
    const app=data.app||{};
    $("#appVersion").value=app.version||"";
    $("#appSize").value=app.sizeMb??"";
    $("#appMinAndroid").value=app.minAndroid||"";
    $("#appDownloadUrl").value=app.downloadUrl||"";
    $("#appChangelog").value=Array.isArray(app.changelog)?app.changelog.join("\n"):"";
    $("#statDownloads").textContent=Number(data.downloads||0).toLocaleString("id-ID");
    $("#statDownloadsToday").textContent=Number(data.downloadsToday||0).toLocaleString("id-ID");
    $("#statAppVersion").textContent=app.version?`v${app.version}`:"-";
    $("#statAppSize").textContent=app.sizeMb?`${app.sizeMb} MB`:"-";
    renderAppShots(app.screenshots);
    if(status)status.textContent="";
  }catch(error){if(status)status.textContent=error.message||"Gagal memuat info app.";}
  loadApkStatus();
}
$("#refreshAppInfo")?.addEventListener("click",loadAppInfo);
$("#appInfoForm")?.addEventListener("submit",async e=>{
  e.preventDefault();
  const status=$("#appInfoStatus");
  if(status)status.textContent="Menyimpan...";
  try{
    const changelog=$("#appChangelog").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    const data=await apiJson(await apiFetch("/api/app-info",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({version:$("#appVersion").value.trim(),sizeMb:Number($("#appSize").value),minAndroid:$("#appMinAndroid").value.trim(),downloadUrl:$("#appDownloadUrl").value.trim(),changelog})}));
    const app=data.app||{};
    if(status)status.textContent="✓ Info app tersimpan.";
    $("#statAppVersion").textContent=app.version?`v${app.version}`:"-";
    $("#statAppSize").textContent=app.sizeMb?`${app.sizeMb} MB`:"-";
  }catch(error){if(status)status.textContent=error.message||"Gagal menyimpan info app.";}
});

$("#shotForm")?.addEventListener("submit",async e=>{
  e.preventDefault();
  const file=$("#shotFile").files?.[0],status=$("#shotStatus"),btn=$("#shotSubmit");
  if(!file)return alert("Pilih gambar dulu.");
  if(!/^image\/(?:jpeg|png|webp)$/i.test(file.type))return alert("Gambar harus JPG, PNG, atau WebP.");
  btn.disabled=true;status.textContent="Mengompres gambar...";
  try{
    const imageBase64=await imageToDataUrl(file);
    if(!imageBase64)throw new Error("Gambar tidak bisa dibaca.");
    status.textContent="Mengunggah screenshot...";
    const data=await apiJson(await apiFetch("/api/app-info",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({screenshot:{imageBase64,imageName:file.name||"screen.jpg",caption:$("#shotCaption").value.trim(),note:$("#shotNote").value.trim()}})}));
    renderAppShots(data.app?.screenshots);
    $("#shotFile").value="";$("#shotCaption").value="";$("#shotNote").value="";
    status.textContent="✓ Screenshot tersimpan.";
  }catch(error){status.textContent=error.message||"Gagal upload gambar.";}
  finally{btn.disabled=false;}
});

$("#iconForm")?.addEventListener("submit",async e=>{
  e.preventDefault();
  const file=$("#iconFile").files?.[0];const status=$("#shotStatus");const btn=$("#iconSubmit");
  if(!file)return alert("Pilih gambar ikon dulu.");
  if(!/^image\/(?:jpeg|png|webp)$/i.test(file.type))return alert("Ikon harus JPG, PNG, atau WebP.");
  btn.disabled=true;status.textContent="Mengunggah ikon...";
  try{
    const imageBase64=await imageToDataUrl(file);
    const data=await apiJson(await apiFetch("/api/app-info",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({icon:{imageBase64,imageName:file.name||"icon.png"}})}));
    status.textContent="✓ Ikon aplikasi diperbarui.";
    $("#iconFile").value="";
    renderAppShots(data.app?.screenshots);
  }catch(error){status.textContent=error.message||"Gagal upload ikon.";}
  finally{btn.disabled=false;}
});
$("#resetIcon")?.addEventListener("click",async e=>{
  const status=$("#shotStatus");e.currentTarget.disabled=true;status.textContent="Mengembalikan ikon bawaan...";
  try{
    await apiJson(await apiFetch("/api/app-info",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({resetIcon:true})}));
    status.textContent="✓ Ikon kembali ke bawaan.";
  }catch(error){status.textContent=error.message||"Gagal reset ikon.";}
  finally{e.currentTarget.disabled=false;}
});

$("#apkForm")?.addEventListener("submit",async e=>{
  e.preventDefault();
  const file=$("#apkFile").files?.[0],status=$("#apkStatus"),btn=$("#apkSubmit");
  if(!file)return alert("Pilih file APK dulu.");
  if(!/\.apk$/i.test(file.name))return alert("File harus berekstensi .apk");
  btn.disabled=true;status.textContent="Menyiapkan upload...";
  try{
    const mod=await import("https://esm.sh/@vercel/blob@1.1.1/client");
    status.textContent=`Mengunggah ${file.name} (${(file.size/1048576).toFixed(1)} MB)...`;
    const blob=await mod.upload(`nixx-music/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"-")}`,file,{access:"public",handleUploadUrl:"/api/apk-upload",contentType:file.type||"application/vnd.android.package-archive"});
    const url=blob.downloadUrl||blob.url;
    const sizeMb=Math.round((file.size/1048576)*10)/10;
    const payload={downloadUrl:url,sizeMb};
    const version=$("#apkVersion").value.trim();
    if(version)payload.version=version;
    const data=await apiJson(await apiFetch("/api/app-info",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}));
    const app=data.app||{};
    $("#appDownloadUrl").value=app.downloadUrl||url;
    $("#appSize").value=app.sizeMb||sizeMb;
    if(app.version)$("#appVersion").value=app.version;
    $("#statAppVersion").textContent=app.version?`v${app.version}`:"-";
    $("#statAppSize").textContent=(app.sizeMb||sizeMb)+" MB";
    $("#apkFile").value="";$("#apkVersion").value="";
    status.textContent="✓ APK terunggah. Tombol unduh di halaman utama sudah memakai file baru.";
  }catch(error){
    status.textContent="Gagal upload: "+(error.message||error);
  }finally{btn.disabled=false;}
});

let testimonialItems = [];
function renderTestimonials(){ const list=$("#testimonialList"); if(!list)return; if(!testimonialItems.length){list.innerHTML='<div class="item-card">Belum ada testimoni. Tambah lewat form di atas.</div>';return;} list.innerHTML=testimonialItems.map(x=>`<article class="item-card"><div class="item-head"><strong>${escapeHtml(x.name)}</strong><span class="tag">${"★".repeat(Math.max(1,Math.min(5,Number(x.rating)||5)))}</span></div><div class="item-meta"><span>Keterangan<b>${escapeHtml(x.role||"Pembeli Nixx")}</b></span><span>Dibuat<b>${escapeHtml(formatDate(x.createdAt))}</b></span></div><p class="admin-muted" style="margin:10px 0 0">${escapeHtml(x.message)}</p><div class="form-actions"><button class="button edit-testimonial" data-id="${escapeHtml(x.id)}" type="button">Edit</button><button class="button button-danger delete-testimonial" data-id="${escapeHtml(x.id)}" type="button">Hapus</button></div></article>`).join(""); list.querySelectorAll(".edit-testimonial").forEach(b=>b.addEventListener("click",()=>startTestimonialEdit(b.dataset.id))); list.querySelectorAll(".delete-testimonial").forEach(b=>b.addEventListener("click",()=>deleteTestimonial(b.dataset.id,b))); }
async function loadTestimonials(){ const list=$("#testimonialList"); if(!list)return; try{const data=await apiJson(await apiFetch(`/api/testimonials?ts=${Date.now()}`)); testimonialItems=Array.isArray(data.testimonials)?data.testimonials:[]; renderTestimonials();}catch(e){list.innerHTML=`<div class="item-card">${escapeHtml(e.message)}</div>`;} }
function startTestimonialEdit(id){ const item=testimonialItems.find(x=>x.id===id); if(!item)return; $("#testimonialId").value=item.id; $("#testimonialName").value=item.name||""; $("#testimonialRole").value=item.role||""; $("#testimonialRating").value=String(item.rating||5); $("#testimonialMessage").value=item.message||""; $("#testimonialSubmit").textContent="Simpan Perubahan"; $("#cancelTestimonialEdit").classList.remove("hidden"); $("#testimonialStatus").textContent="Mode edit: "+item.name; $("#testimonialName").focus(); }
function resetTestimonialForm(){ $("#testimonialId").value=""; $("#testimonialName").value=""; $("#testimonialRole").value=""; $("#testimonialRating").value="5"; $("#testimonialMessage").value=""; $("#testimonialSubmit").textContent="Simpan Testimoni"; $("#cancelTestimonialEdit").classList.add("hidden"); $("#testimonialStatus").textContent=""; }
async function deleteTestimonial(id,button){ if(!confirm("Hapus testimoni ini?"))return; button.disabled=true; try{await apiJson(await apiFetch("/api/testimonials",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})})); await loadTestimonials(); window.dispatchEvent(new Event("nixx:testimonials-updated")); }catch(e){alert(e.message);}finally{button.disabled=false;} }
$("#testimonialForm")?.addEventListener("submit",async e=>{ e.preventDefault(); const btn=$("#testimonialSubmit"); const status=$("#testimonialStatus"); const id=$("#testimonialId").value.trim(); const payload={name:$("#testimonialName").value.trim(),role:$("#testimonialRole").value.trim(),rating:Number($("#testimonialRating").value),message:$("#testimonialMessage").value.trim()}; if(!payload.name||!payload.message){status.textContent="Nama dan isi testimoni wajib diisi.";return;} btn.disabled=true; status.textContent="Menyimpan..."; try{ if(id){ payload.id=id; await apiJson(await apiFetch("/api/testimonials",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)})); } else { await apiJson(await apiFetch("/api/testimonials",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)})); } resetTestimonialForm(); status.textContent="✓ Testimoni tersimpan."; await loadTestimonials(); window.dispatchEvent(new Event("nixx:testimonials-updated")); }catch(err){status.textContent=err.message;}finally{btn.disabled=false;} });
$("#cancelTestimonialEdit")?.addEventListener("click",resetTestimonialForm);
$("#refreshTestimonials")?.addEventListener("click",loadTestimonials);

let featureItems = [];
const FEATURE_ICON_LABELS = { image:"Gambar / upload", music:"Musik", code:"Kode / tool", plus:"Plus / tambah", star:"Bintang", download:"Unduhan", chat:"Chat", game:"Game", video:"Video", shop:"Toko", link:"Link" };

function renderFeatures(){
  const list=$("#featureList"); if(!list)return;
  if(!featureItems.length){list.innerHTML='<div class="item-card">Belum ada slot fitur.</div>';return;}
  list.innerHTML=featureItems.map((x,i)=>`<article class="item-card"><div class="item-head"><strong>${i+1}. ${escapeHtml(x.title)}</strong><span class="tag">${escapeHtml(x.soon?"SEGERA":(x.tag||"AKTIF"))}</span></div><div class="item-meta"><span>Link<b>${escapeHtml(x.href||"#")}</b></span><span>Tombol<b>${escapeHtml(x.cta||"-")}</b></span><span>Ikon<b>${escapeHtml(FEATURE_ICON_LABELS[x.icon]||x.icon||"-")}</b></span><span>Status<b>${x.soon?"Segera":"Aktif"}</b></span></div><p class="admin-muted" style="margin:9px 0 0">${escapeHtml(x.desc||"")}</p><div class="form-actions"><button class="button edit-feature" data-id="${escapeHtml(x.id)}" type="button">Edit</button><button class="button move-feature" data-id="${escapeHtml(x.id)}" data-dir="-1" type="button" ${i===0?"disabled":""}>↑ Naik</button><button class="button move-feature" data-id="${escapeHtml(x.id)}" data-dir="1" type="button" ${i===featureItems.length-1?"disabled":""}>↓ Turun</button><button class="button button-danger delete-feature" data-id="${escapeHtml(x.id)}" type="button">Hapus</button></div></article>`).join("");
  list.querySelectorAll(".edit-feature").forEach(b=>b.addEventListener("click",()=>startFeatureEdit(b.dataset.id)));
  list.querySelectorAll(".delete-feature").forEach(b=>b.addEventListener("click",()=>deleteFeature(b.dataset.id,b)));
  list.querySelectorAll(".move-feature").forEach(b=>b.addEventListener("click",()=>moveFeature(b.dataset.id,Number(b.dataset.dir),b)));
}

async function loadFeatures(){
  const list=$("#featureList"); if(!list)return;
  try{const data=await apiJson(await apiFetch(`/api/features?ts=${Date.now()}`)); featureItems=Array.isArray(data.features)?data.features:[]; renderFeatures();}catch(e){list.innerHTML=`<div class="item-card">${escapeHtml(e.message)}</div>`;}
}

async function saveFeatureList(message){
  const data=await apiJson(await apiFetch("/api/features",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({features:featureItems})}));
  featureItems=Array.isArray(data.features)?data.features:[];
  renderFeatures();
  if(message)$("#featureStatus").textContent=message;
  window.dispatchEvent(new Event("nixx:features-updated"));
}

function resetFeatureForm(){
  $("#featureForm")?.reset();
  $("#featureId").value="";
  $("#featureFormTitle").textContent="Tambah Slot Fitur";
  $("#featureSubmit").textContent="Tambah Fitur";
  $("#cancelFeatureEdit").classList.add("hidden");
  $("#featureStatus").textContent="";
}

function startFeatureEdit(id){
  const item=featureItems.find(x=>x.id===id); if(!item)return;
  $("#featureId").value=item.id;
  $("#featureTitle").value=item.title||"";
  $("#featureTag").value=item.tag||"";
  $("#featureDesc").value=item.desc||"";
  $("#featureHref").value=item.href||"";
  $("#featureCta").value=item.cta||"";
  $("#featureIcon").value=item.icon||"star";
  $("#featureSoon").checked=Boolean(item.soon);
  $("#featureFormTitle").textContent="Edit Slot Fitur";
  $("#featureSubmit").textContent="Simpan Perubahan";
  $("#cancelFeatureEdit").classList.remove("hidden");
  $("#featureStatus").textContent="Mode edit: "+item.title;
  $("#featureFormTitle").scrollIntoView?.({behavior:"smooth",block:"center"});
}

async function deleteFeature(id,button){
  if(!confirm("Hapus slot fitur ini?"))return;
  if(featureItems.length<=1)return alert("Minimal harus ada satu slot fitur.");
  const prev=featureItems;
  featureItems=featureItems.filter(x=>x.id!==id);
  button.disabled=true;
  try{await saveFeatureList("✓ Slot fitur dihapus.");}catch(e){featureItems=prev;renderFeatures();alert(e.message);}finally{button.disabled=false;}
}

async function moveFeature(id,dir,button){
  const index=featureItems.findIndex(x=>x.id===id); const target=index+dir;
  if(index<0||target<0||target>=featureItems.length)return;
  const prev=featureItems; const next=featureItems.slice();
  [next[index],next[target]]=[next[target],next[index]];
  featureItems=next; renderFeatures(); button.disabled=true;
  try{await saveFeatureList("✓ Urutan slot disimpan.");}catch(e){featureItems=prev;renderFeatures();alert(e.message);}
}

$("#featureForm")?.addEventListener("submit",async e=>{
  e.preventDefault();
  const status=$("#featureStatus"), btn=$("#featureSubmit");
  const id=$("#featureId").value.trim();
  const payload={title:$("#featureTitle").value.trim(),tag:$("#featureTag").value.trim(),desc:$("#featureDesc").value.trim(),href:$("#featureHref").value.trim()||"#",cta:$("#featureCta").value.trim()||"Buka",icon:$("#featureIcon").value,soon:$("#featureSoon").checked};
  if(!payload.title){status.textContent="Judul fitur wajib diisi.";return;}
  if(!/^(https?:\/\/|mailto:|\/|#)/i.test(payload.href)){status.textContent="Link harus diawali https://, /, #, atau mailto:.";return;}
  btn.disabled=true; status.textContent="Menyimpan...";
  const prev=featureItems.map(x=>({...x}));
  if(id){const i=featureItems.findIndex(x=>x.id===id); if(i>=0)featureItems[i]={...featureItems[i],...payload,id};}
  else featureItems=[...featureItems,{...payload,id:`f_${Date.now().toString(36)}`}];
  try{await saveFeatureList(); resetFeatureForm(); status.textContent="✓ Slot fitur tersimpan.";}catch(err){featureItems=prev;renderFeatures();status.textContent=err.message||"Gagal menyimpan.";}finally{btn.disabled=false;}
});
$("#cancelFeatureEdit")?.addEventListener("click",resetFeatureForm);
$("#refreshFeatures")?.addEventListener("click",loadFeatures);
$("#addFeature")?.addEventListener("click",()=>{resetFeatureForm();$("#featureFormTitle").scrollIntoView?.({behavior:"smooth",block:"center"});$("#featureTitle").focus();});

async function loadDashboard(){await Promise.allSettled([loadLicenses(),loadScripts(),loadAppInfo(),loadAnnouncement(),loadTestimonials(),loadFeatures()]);}
boot();
