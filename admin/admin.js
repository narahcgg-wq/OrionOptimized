(() => {
"use strict";
const cfg=window.ORION_ADMIN_CONFIG||{},$=id=>document.getElementById(id);
let client=null;try{if(window.supabase?.createClient&&cfg.supabaseUrl&&cfg.supabaseKey)client=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});}catch(error){console.error("Orion admin auth initialization failed:",error);}
let session=null,latestReleases=[];
const api="https://api.github.com",repoPath="/repos/"+encodeURIComponent(cfg.owner)+"/"+encodeURIComponent(cfg.repo);
function message(id,text,type=""){const el=$(id);if(el){el.textContent=text;el.className="admin-message"+(type?" "+type:"");}}
function setProgress(value,label){$("upload-progress").style.width=value+"%";$("upload-percent").textContent=Math.round(value)+"%";$("upload-status").textContent=label;}
function showApp(on){$("login-card").hidden=on;$("admin-app").hidden=!on;$("logout").hidden=!on;$("session-indicator").hidden=!on;}
function ghHeaders(){return {Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"};}
async function github(path){const response=await fetch(api+path,{headers:ghHeaders(),cache:"no-store"});const data=await response.json().catch(()=>null);if(!response.ok)throw Error(data?.message||"GitHub release feed unavailable ("+response.status+")");return data;}
async function login(event){event.preventDefault();if(!client)return message("login-message","Authentication configuration is unavailable.","error");const form=event.currentTarget;if(!form.reportValidity())return;const button=$("admin-login-button");button.disabled=true;message("login-message","Verifying administrator credentials…");try{const {data,error}=await client.auth.signInWithPassword({email:form.elements.email.value.trim().toLowerCase(),password:form.elements.password.value});if(error)throw error;if(data.user?.email?.toLowerCase()!==cfg.adminEmail.toLowerCase()){await client.auth.signOut();throw Error("This account is not authorized to access Orion administration.");}session=data.session;await enterDashboard(data.user);}catch(error){message("login-message",error.message||"Sign-in failed.","error");}finally{button.disabled=false;}}
async function enterDashboard(user){$("admin-email").textContent=user.email||cfg.adminEmail;showApp(true);message("login-message","");await loadReleases();}
async function loadReleases(){const list=$("release-list");list.innerHTML='<div class="empty-state">Loading release history…</div>';try{const releases=await github(repoPath+"/releases?per_page=100");latestReleases=releases.filter(r=>!r.draft&&!r.prerelease);$("release-count").textContent=String(latestReleases.length);const latest=latestReleases[0];$("latest-version").textContent=latest?.tag_name||"NO RELEASE";$("latest-date").textContent=latest?.published_at?"PUBLISHED "+new Date(latest.published_at).toLocaleDateString():"AWAITING FIRST RELEASE";if(!latestReleases.length){list.innerHTML='<div class="empty-state">No published releases yet. Your first installer will appear here.</div>';return;}list.replaceChildren();for(const release of latestReleases){const row=document.createElement("article");row.className="release-row";const info=document.createElement("div"),title=document.createElement("strong"),meta=document.createElement("div"),notes=document.createElement("p");title.className="release-title";title.textContent=release.name||release.tag_name;meta.className="release-meta";meta.textContent=release.tag_name+" · "+new Date(release.published_at||release.created_at).toLocaleString();notes.className="release-notes";notes.textContent=(release.body||"No release notes.").slice(0,420);info.append(title,meta,notes);const actions=document.createElement("div");actions.className="release-actions";const exe=(release.assets||[]).some(a=>a.name.toLowerCase().endsWith(".exe"));const chip=document.createElement("span");chip.className="asset-chip";chip.textContent=exe?"EXE ATTACHED":"NO EXE";const link=document.createElement("a");link.className="release-link";link.href=release.html_url;link.target="_blank";link.rel="noopener noreferrer";link.textContent="VIEW ↗";actions.append(chip,link);row.append(info,actions);list.append(row);}}catch(error){$("release-count").textContent="—";$("latest-version").textContent="OFFLINE";$("latest-date").textContent="Could not reach GitHub";list.innerHTML='<div class="empty-state">Could not load releases. '+escapeHtml(error.message)+'</div>';}}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function chooseFile(file){if(!file)return;$("file-name").textContent=file.name;$("file-meta").textContent=(file.size/1024/1024).toFixed(2)+" MB · Ready to upload";$("file-drop").classList.add("has-file");}
async function publish(event){
event.preventDefault();
const form=event.currentTarget;
if(!form.reportValidity())return;
const file=$("installer-input").files[0];
if(!file||!file.name.toLowerCase().endsWith(".exe"))return message("upload-message","Select a valid Windows .exe installer.","error");
if(file.size>95*1024*1024)return message("upload-message","This upload is larger than the 95 MB safe limit. Use a GitHub Release upload workflow for larger installers.","error");
if(!session?.access_token)return message("upload-message","Your admin session expired. Sign in again.","error");
const button=$("publish-release"),originalLabel="Publish release ↗";
button.disabled=true;
button.textContent="Publishing…";
$("upload-track").hidden=false;
setProgress(4,"PREPARING SECURE UPLOAD");
message("upload-message","Creating a private draft release…");
try{
const formData=new FormData();
formData.append("tag",form.elements.tag.value.trim());
formData.append("title",form.elements.title.value.trim());
formData.append("body",form.elements.body.value.trim());
formData.append("installer",file,file.name);
const xhr=new XMLHttpRequest();
const result=await new Promise((resolve,reject)=>{
xhr.open("POST",cfg.releaseFunctionUrl);
xhr.setRequestHeader("Authorization","Bearer "+session.access_token);
xhr.setRequestHeader("apikey",cfg.supabaseKey);
xhr.upload.addEventListener("progress",event=>{if(event.lengthComputable)setProgress(8+(event.loaded/event.total)*82,"UPLOADING INSTALLER");});
xhr.addEventListener("load",()=>{
let data={};try{data=JSON.parse(xhr.responseText||"{}");}catch{}
if(xhr.status>=200&&xhr.status<300)resolve(data);
else reject(Error(data.error||data.message||"Upload failed ("+xhr.status+")."));
});
xhr.addEventListener("error",()=>reject(Error("Network error while uploading the installer.")));
xhr.addEventListener("abort",()=>reject(Error("Upload cancelled.")));
xhr.send(formData);
});
if(!result.success||!result.releaseUrl||!result.assetUrl)throw Error("The server did not confirm that both the release and installer were published. Check GitHub Releases before retrying.");
setProgress(100,"UPDATED — RELEASE IS LIVE");
button.textContent="UPDATED ✓";
message("upload-message","UPDATED — "+result.tag+" is now published. Installer: "+result.assetName+". The public download section will show it after its next refresh.","success");
form.reset();
$("file-name").textContent="Choose your .EXE installer";
$("file-meta").textContent="Browse files or drag one here · Windows executable only";
$("file-drop").classList.remove("has-file");
await loadReleases();
}catch(error){
message("upload-message","NOT PUBLISHED — "+(error.message||"Release upload failed."),"error");
setProgress(0,"PUBLISH FAILED");
}finally{
button.disabled=false;
if(button.textContent!=="UPDATED ✓")button.textContent=originalLabel;
window.setTimeout(()=>{if(button.textContent==="UPDATED ✓")button.textContent=originalLabel;$("upload-track").hidden=true;setProgress(0,"READY");},5000);
}
}
$("admin-login-form").addEventListener("submit",login);
$("release-form").addEventListener("submit",publish);
$("installer-input").addEventListener("change",event=>chooseFile(event.target.files[0]));
$("refresh-releases").addEventListener("click",()=>loadReleases());
$("logout").addEventListener("click",async()=>{await client?.auth.signOut();session=null;showApp(false);$("admin-login-form").reset();});
const drop=$("file-drop");["dragenter","dragover"].forEach(name=>drop.addEventListener(name,event=>{event.preventDefault();drop.classList.add("dragover");}));["dragleave","drop"].forEach(name=>drop.addEventListener(name,event=>{event.preventDefault();drop.classList.remove("dragover");}));drop.addEventListener("drop",event=>{const file=event.dataTransfer.files[0];if(!file)return;const transfer=new DataTransfer();transfer.items.add(file);$("installer-input").files=transfer.files;chooseFile(file);});
if(!client){message("login-message","Supabase could not initialize. Check the project URL, publishable key, and Supabase library load, then refresh this page.","error");}else{client.auth.getSession().then(async({data,error})=>{if(error)throw error;const current=data.session;if(current?.user?.email?.toLowerCase()===String(cfg.adminEmail||"").toLowerCase()){session=current;await enterDashboard(current.user);}else{session=null;showApp(false);}}).catch(error=>{console.error("Orion admin session restore failed:",error);message("login-message","Could not restore your admin session. Refresh the page and sign in again.","error");showApp(false);});client.auth.onAuthStateChange((_event,next)=>{session=next;if(!next)showApp(false);else if(next.user?.email?.toLowerCase()!==String(cfg.adminEmail||"").toLowerCase()){session=null;showApp(false);}});}
})();