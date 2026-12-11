/*
 ORIGAMI STUDIO Cloudflare Worker
 Bind secret YOUTUBE_API_KEY in Worker settings (optional).
 Routes:
   GET /api/search?q=dragon
   GET /api/models
 Static GitHub Pages can use this Worker as its research API.
*/
const FEED="https://origami-database.com/feed/";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","access-control-allow-origin":"*","access-control-allow-methods":"GET, OPTIONS","access-control-allow-headers":"Content-Type"}});
function xmlText(s){return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/<[^>]+>/g," ").replace(/&amp;/g,"&").replace(/&#8217;/g,"'").replace(/\s+/g," ").trim()}
async function models(){
 const r=await fetch(FEED,{headers:{"user-agent":"OrigamiStudio/1.0"}});
 if(!r.ok)throw new Error("Origami Database feed unavailable");
 const xml=await r.text(),items=[...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m=>m[1]);
 return items.map((x,i)=>{
  const get=t=>(x.match(new RegExp("<"+t+">([\\\\s\\\\S]*?)</"+t+">"))||[])[1]||"";
  const content=get("content:encoded"),img=(content.match(/<img[^>]+src=["']([^"']+)/i)||[])[1]||"";
  const title=xmlText(get("title")),url=xmlText(get("link")),description=xmlText(get("description"));
  return {id:"odb-"+i+"-"+title.toLowerCase().replace(/[^a-z0-9]+/g,"-"),name:title,description,difficulty:"",minutes:null,creator:"Origami Database",category:"Archive",image:img,url};
 }).filter(x=>x.name&&x.url);
}
async function webSearch(q){
 const url="https://html.duckduckgo.com/html/?q="+encodeURIComponent(q+" origami tutorial");
 const r=await fetch(url,{headers:{"user-agent":"Mozilla/5.0 (compatible; OrigamiStudio/1.0)"}});
 if(!r.ok)return [];
 const html=await r.text(),out=[];
 const re=/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?class="result__snippet"[^>]*>([\s\S]*?)<\/(?:a|div)>/g;
 for(const m of html.matchAll(re)){let u=m[1];try{if(u.startsWith("//"))u="https:"+u;out.push({title:xmlText(m[2]),url:u,snippet:xmlText(m[3]),source:"web"})}catch{}}
 return out.slice(0,10);
}
async function youtubeSearch(q,env){
 if(!env.YOUTUBE_API_KEY)return [];
 const u="https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=8&q="+encodeURIComponent(q+" origami tutorial")+"&key="+encodeURIComponent(env.YOUTUBE_API_KEY);
 const r=await fetch(u);if(!r.ok)return [];
 const d=await r.json();
 return (d.items||[]).map(v=>({title:v.snippet.title,url:"https://www.youtube.com/watch?v="+v.id.videoId,snippet:v.snippet.description,source:"youtube",thumbnail:v.snippet.thumbnails?.medium?.url}));
}
async function handle(req,env){
 const u=new URL(req.url);
 if(req.method==="OPTIONS")return new Response(null,{headers:{"access-control-allow-origin":"*","access-control-allow-methods":"GET, OPTIONS","access-control-allow-headers":"Content-Type"}});
 if(u.pathname==="/api/health")return json({ok:true,service:"ORIGAMI STUDIO search",youtubeConfigured:!!env.YOUTUBE_API_KEY});
 if(u.pathname==="/api/models"){try{return json({models:await models()})}catch(e){return json({error:e.message},502)}}
 if(u.pathname==="/api/search"){
  const q=(u.searchParams.get("q")||"").trim();if(!q)return json({error:"Missing q parameter"},400);
  const [web,youtube]=await Promise.all([webSearch(q),youtubeSearch(q,env)]);
  const encoded=encodeURIComponent(q);
  const extras=[
   {title:"PDF folding diagrams",url:"https://www.google.com/search?q="+encoded+"+origami+diagram+filetype%3Apdf",snippet:"Search for PDF diagrams.",source:"pdf"},
   {title:"Origami Database",url:"https://www.google.com/search?q="+encoded+"+site%3Aorigami-database.com",snippet:"Search the Origami Database archive.",source:"database"},
   {title:"Origami model images",url:"https://www.google.com/search?tbm=isch&q="+encoded+"+origami",snippet:"Search image references.",source:"images"}
  ];
  return json({query:q,results:[...web,...youtube,...extras],youtubeConfigured:!!env.YOUTUBE_API_KEY});
 }
 return json({error:"Not found"},404);
}
export default {fetch:handle};