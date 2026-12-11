(function(){
 const $=s=>document.querySelector(s), perPage=12;
 let models=[...(window.ORIGAMI_MODELS||[])],page=1,view="all",sourceFilter="all",lastQuery="";
 const grid=$("#modelGrid"), count=$("#archiveCount");
 const escapeHtml=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function setView(v){
  view=v;document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===v));
  $("#catalogToolbar").hidden=!["all","favorites"].includes(v);
  grid.hidden=!["all","favorites"].includes(v);$("#pagination").hidden=!["all","favorites"].includes(v);
  $("#researchPanel").hidden=v!=="search";$("#simplePanel").hidden=!["labels","creators","publications"].includes(v);
  const titles={all:"All origami models",search:"Search origami models",labels:"Browse labels",creators:"Origami creators",publications:"Publications",favorites:"Favorite models"};
  $("#pageTitle").textContent=titles[v]||titles.all;
  $("#eyebrow").textContent=v==="search"?"DISCOVER FROM MANY SOURCES":"THE MODEL ARCHIVE";
  $("#pageSubtitle").textContent=v==="search"?"Find folding tutorials, diagrams and model references.":"Discover models from creators around the world.";
  if(v==="labels")simple("Model labels",[...new Set(models.map(m=>m.category))]);
  if(v==="creators")simple("Creators",[...new Set(models.map(m=>m.creator))]);
  if(v==="publications")simple("Publications",["Origami Database","Online folding diagrams","Books and magazines"]);
  if(v==="favorites")render();
  window.scrollTo({top:0,behavior:"smooth"});
 }
 function simple(title,items){$("#simplePanel").innerHTML="<h2>"+title+"</h2><div class='simple-list'>"+items.map(x=>"<span class='simple-pill'>"+escapeHtml(x)+"</span>").join("")+"</div>"}
 function filtered(){
  let arr=[...models],q=$("#catalogSearch").value.trim().toLowerCase(),d=$("#difficultyFilter").value;
  if(view==="favorites"){let fav=JSON.parse(localStorage.getItem("origami-favs")||"[]");arr=arr.filter(m=>fav.includes(m.id))}
  if(q)arr=arr.filter(m=>(m.name+" "+m.description+" "+m.category+" "+m.creator).toLowerCase().includes(q));
  if(d)arr=arr.filter(m=>m.difficulty===d);
  const sort=$("#sortSelect").value;if(sort==="az")arr.sort((a,b)=>a.name.localeCompare(b.name));if(sort==="za")arr.sort((a,b)=>b.name.localeCompare(a.name));
  return arr;
 }
 function render(){
  const arr=filtered(),total=arr.length,pages=Math.max(1,Math.ceil(total/perPage));page=Math.min(page,pages);
  count.textContent=total?`Showing results ${(page-1)*perPage+1} to ${Math.min(page*perPage,total)} of ${total} models`:"Showing 0 models";
  grid.innerHTML=arr.slice((page-1)*perPage,page*perPage).map(m=>`
   <article class="model-card" data-id="${escapeHtml(m.id)}">
    <div class="model-image-wrap">${m.image?`<img class="model-image" loading="lazy" src="${escapeHtml(m.image)}" alt="${escapeHtml(m.name)}" onerror="this.style.display='none';this.parentElement.innerHTML='<span class=&quot;model-placeholder&quot;>◇</span>'">`:`<span class="model-placeholder">◇</span>`}</div>
    <h2 class="model-title">${escapeHtml(m.name)}</h2><p class="model-description">${escapeHtml(m.description)}</p>
    <div class="model-meta"><span>☆ ${escapeHtml(m.difficulty||"Unknown")}</span><span>◷ ${m.minutes?m.minutes+" min.":"—"}</span><span class="video-indicator">▣</span></div>
   </article>`).join("");
  $("#emptyState").hidden=total!==0;
  $("#pagination").innerHTML=pages>1?Array.from({length:pages},(_,i)=>`<button class="page-btn ${page===i+1?"active":""}" data-page="${i+1}">${i+1}</button>`).join(""):"";
 }
 function openModel(id){
  const m=models.find(x=>x.id===id);if(!m)return;
  const q=encodeURIComponent(m.name+" origami tutorial");
  $("#modalContent").innerHTML=`${m.image?`<img class="modal-image" src="${escapeHtml(m.image)}" alt="${escapeHtml(m.name)}">`:""}<p class="eyebrow">${escapeHtml(m.category||"ORIGAMI MODEL")}</p><h2>${escapeHtml(m.name)}</h2><p>${escapeHtml(m.description)}</p><p class="model-meta">☆ ${escapeHtml(m.difficulty)}　 ◷ ${m.minutes||"—"} min.　 ${escapeHtml(m.creator||"")}</p><div class="modal-links"><a href="${escapeHtml(m.url)}" target="_blank" rel="noopener">Original model page ↗</a><a href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">Find YouTube tutorial ↗</a><a href="https://www.google.com/search?q=${q}+filetype%3Apdf" target="_blank" rel="noopener">Find PDF diagrams ↗</a><a href="#" id="favoriteToggle">☆ Add to favorites</a></div>`;
  const fav=JSON.parse(localStorage.getItem("origami-favs")||"[]"),btn=$("#favoriteToggle");btn.textContent=fav.includes(id)?"★ Remove favorite":"☆ Add to favorites";
  btn.addEventListener("click",e=>{e.preventDefault();let f=JSON.parse(localStorage.getItem("origami-favs")||"[]");f=f.includes(id)?f.filter(x=>x!==id):[...f,id];localStorage.setItem("origami-favs",JSON.stringify(f));btn.textContent=f.includes(id)?"★ Remove favorite":"☆ Add to favorites";if(view==="favorites")render()});
  $("#modelModal").hidden=false;
 }
 async function doResearch(q){
  lastQuery=q;sourceFilter="all";document.querySelectorAll(".source-tab").forEach(b=>b.classList.toggle("selected",b.dataset.source==="all"));
  $("#researchStatus").textContent="Searching sources…";$("#researchResults").innerHTML="";
  const results=await window.OrigamiSearch.research(q);showResearch(results);
 }
 function showResearch(results){
  const arr=sourceFilter==="all"?results:results.filter(x=>x.source===sourceFilter);
  $("#researchStatus").textContent=arr.length?`${arr.length} source links found for “${lastQuery}”.`:"No results in this category.";
  $("#researchResults").innerHTML=arr.map(r=>`<article class="research-result"><h3>${escapeHtml(r.title||r.label||"Search result")}</h3><a href="${escapeHtml(r.url)}" target="_blank" rel="noopener">${escapeHtml(r.url)} ↗</a><p>${escapeHtml(r.snippet||"Open source to view the full result.")}</p></article>`).join("");
 }
 document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
 grid.addEventListener("click",e=>{const card=e.target.closest(".model-card");if(card)openModel(card.dataset.id)});
 $("#catalogSearch").addEventListener("input",()=>{page=1;render()});
 $("#difficultyFilter").addEventListener("change",()=>{page=1;render()});
 $("#sortSelect").addEventListener("change",render);
 $("#pagination").addEventListener("click",e=>{if(e.target.dataset.page){page=+e.target.dataset.page;render();window.scrollTo({top:250,behavior:"smooth"})}});
 $("#researchForm").addEventListener("submit",e=>{e.preventDefault();const q=$("#researchQuery").value.trim();if(q)doResearch(q)});
 $("#sourceTabs").addEventListener("click",e=>{const b=e.target.closest(".source-tab");if(!b)return;sourceFilter=b.dataset.source;document.querySelectorAll(".source-tab").forEach(x=>x.classList.toggle("selected",x===b));if(lastQuery)window.OrigamiSearch.research(lastQuery).then(showResearch)});
 $("#modalClose").addEventListener("click",()=>$("#modelModal").hidden=true);
 $("#modelModal").addEventListener("click",e=>{if(e.target.id==="modelModal")$("#modelModal").hidden=true});
 $("#refreshModels").addEventListener("click",()=>{const base=(window.ORIGAMI_CONFIG||{}).WORKER_URL;if(!base){count.textContent="Showing local starter catalogue. Configure Worker to sync the live archive.";return}fetch(base.replace(/\/$/,"")+"/api/models").then(r=>r.json()).then(d=>{if(d.models?.length){models=d.models;render()}}).catch(()=>count.textContent="Could not connect to archive Worker.")});
 $("#mobileMenu").addEventListener("click",()=>document.querySelector(".sidebar").classList.toggle("open"));
 render();
})();