"use strict";
const $=id=>document.getElementById(id);
const escapeText=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function link(url,label){
  try {if(!["https:","http:"].includes(new URL(url).protocol))return escapeText(label);}
  catch{return escapeText(label);}
  return '<a href="'+escapeText(url)+'" target="_blank" rel="noreferrer">'+escapeText(label)+'</a>';
}
const sections={fresh:"最新论文",classic:"经典论文",robot:"具身动态",ai:"AI 动态"};
const md=window.markdownit({html:false}); md.disable("image");
let section="fresh", digest, library, request=0;
async function read(file){const response=await fetch("./data/"+file+".json");if(!response.ok)throw Error("读取失败，请刷新重试。");return response.json();}
function paper(p,i){
  const visual=p.figure?'<figure class="overview"><a href="'+escapeText(p.figure.url)+'" title="点击查看大图" target="_blank" rel="noreferrer"><img loading="lazy" src="'+escapeText(p.figure.url)+'" alt="'+escapeText(p.figure.caption)+'"></a><figcaption>'+escapeText(p.figure.caption)+' · '+link(p.figure.source,'原文出处')+'</figcaption></figure>':'<p class="hint">方法图暂未取得，可查看 PDF 原文。</p>';

  const note=k=>p[k]?'<details class="paper-abstract"><summary>'+(k==="rough"?"粗读笔记":"精读笔记")+'</summary><div class="markdown">'+md.render(p[k])+'</div></details>':"";
  return '<article class="paper"><span class="rank">'+(i+1)+'</span><div><h3>'+link(p.url,p.title)+'</h3><div class="meta">'+escapeText(p.authors)+'</div><div class="tags">'+p.tags.map(t=>'<span class="tag">'+escapeText(t)+'</span>').join("")+'</div><p class="why">'+escapeText(p.reason)+'</p>'+visual+'<details class="paper-abstract"><summary>论文摘要</summary><p>'+escapeText(p.abstract_zh||p.abstract)+'</p>'+(p.abstract_zh && p.abstract!==p.abstract_zh?'<details><summary>原文</summary><p>'+escapeText(p.abstract)+'</p></details>':'')+'</details>'+note("rough")+note("deep")+'<div class="actions">'+link(p.pdf,"PDF 原文")+'</div></div></article>';
}
function render(){
 if(!digest||!library)return;
 const history=location.hash==="#history";
 $("heading").textContent=history?"历史文献推荐":"研究晨报";$("tabs").hidden=history;$("filters").hidden=!history;
 $("day").parentElement.hidden=history;$("date").textContent=history?"文献归档":digest.day+" · 北京时间";
 $("period").textContent=history?"共 "+library.length+" 篇，按首次推荐日期排列":"采集窗口 · "+digest.start+" — "+digest.end;
 $("tabs").innerHTML=Object.entries(sections).map(([k,v])=>'<button class="metric '+(k===section?"active":"")+'" data-section="'+k+'"><span>'+v+'</span><span class="count">'+digest[k].length+'</span></button>').join("");
 let html="";
 if(history){
  let prev="";const q=$("search").value.trim().toLowerCase();
  library.filter(p=>(!$("kind").value||p.kind===$("kind").value)&&[p.id,p.title,p.authors,...p.tags].join(" ").toLowerCase().includes(q)).forEach((p,i)=>{
   if(prev!==p.day){prev=p.day;html+='<h2 class="library-date">'+escapeText(prev)+'</h2>';}html+=paper(p,i);
  });
 } else if(section==="classic"||section==="fresh"){
  const byId=new Map(library.map(p=>[p.id,p]));html=digest[section].map((p,i)=>paper({...byId.get(p.id),...p},i)).join("");
 } else {
  const briefs=digest.briefs[section]||[];
  if(briefs.length)html='<section class="brief"><h3>本期要闻</h3>'+briefs.map(b=>'<div><strong>'+escapeText(b.title)+'</strong><p>'+escapeText(b.summary)+'</p>'+b.refs.map(r=>link(r.url,r.source)).join(" · ")+'</div>').join("")+'</section>';
  html+=digest[section].map(a=>'<article class="story"><div class="feed-by">'+escapeText(a.time)+' · '+escapeText(a.source)+'</div><h3>'+link(a.url,a.title)+'</h3><p>'+escapeText(a.summary)+'</p></article>').join("");
 }
 $("content").innerHTML=html||'<p class="empty">暂无符合条件的内容。</p>';
 window.renderMathInElement?.($("content"),{delimiters:[{left:"$$",right:"$$",display:true},{left:"$",right:"$",display:false}],throwOnError:false});
}
async function loadDay(){const serial=++request;const result=await read($("day").value);if(serial===request){digest=result;render();}}
function error(e){$("content").textContent=e.message;}
$("tabs").onclick=e=>{const b=e.target.closest("[data-section]");if(b){section=b.dataset.section;render();}};
$("search").oninput=$("kind").onchange=render;$("day").onchange=()=>loadDay().catch(error);window.onhashchange=render;
(async()=>{const [dates,papers]=await Promise.all([read("dates"),read("library")]);library=papers;$("day").innerHTML=dates.map(d=>'<option>'+escapeText(d)+'</option>').join("");await loadDay();})().catch(error);
