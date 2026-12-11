/* Çoklu kaynak araştırma katmanı. Worker URL tanımlanınca sonuçları uygulama içinde gösterir. */
(function(){
 const enc=encodeURIComponent;
 const worker=()=>((window.ORIGAMI_CONFIG||{}).WORKER_URL||"").replace(/\/$/,"");
 const searchLinks=q=>[
  {source:"web",label:"Google Web",url:"https://www.google.com/search?q="+enc(q+" origami tutorial folding instructions")},
  {source:"youtube",label:"YouTube",url:"https://www.youtube.com/results?search_query="+enc(q+" origami tutorial")},
  {source:"pdf",label:"PDF diagrams",url:"https://www.google.com/search?q="+enc(q+" origami diagram filetype:pdf")},
  {source:"database",label:"Origami Database",url:"https://www.google.com/search?q="+enc("site:origami-database.com "+q)},
  {source:"database",label:"Jo Nakashima",url:"https://www.google.com/search?q="+enc(q+" site:jonakashima.com.br")},
  {source:"images",label:"Image search",url:"https://www.google.com/search?tbm=isch&q="+enc(q+" origami model")},
  {source:"web",label:"DuckDuckGo",url:"https://duckduckgo.com/?q="+enc(q+" origami tutorial")},
  {source:"web",label:"Reddit",url:"https://www.reddit.com/search/?q="+enc(q+" origami")}
 ];
 async function research(q){
  const base=worker();
  if(base){
   try{
    const r=await fetch(base+"/api/search?q="+enc(q),{headers:{Accept:"application/json"}});
    if(!r.ok)throw new Error("Search service returned "+r.status);
    const data=await r.json();
    return (data.results||[]).map(x=>({...x,source:x.source||"web"}));
   }catch(e){console.warn("Worker search unavailable:",e)}
  }
  return searchLinks(q).map(x=>({title:x.label,url:x.url,snippet:"Open live search results on "+x.label,source:x.source,external:true}));
 }
 window.OrigamiSearch={research,searchLinks};
})();