'use strict';
const $ = id => document.getElementById(id);
const el = (tag, text, cls) => {const n = document.createElement(tag); if(text !== undefined)n.textContent=text;if(cls)n.className=cls;return n;};
let runs=[];
function safeAsset(path){return typeof path==='string' && /^runs\/[a-z0-9][a-z0-9_-]*\/[a-zA-Z0-9_.-]+$/.test(path) && !path.includes('..');}
function showMedia(container, asset){
  container.replaceChildren();
  if(!asset || !safeAsset(asset.path)){container.append(el('span','NO PREVIEW','media-placeholder'));return;}
  let node;
  if(asset.kind==='video'){node=el('video');node.controls=true;node.preload='none';node.playsInline=true;}
  else if(asset.kind==='image'){node=el('img');node.loading='lazy';node.alt=asset.label||'实验可视化';}
  else if(asset.kind==='html'){node=el('iframe');node.title=asset.label||'交互式可视化';node.loading='lazy';node.setAttribute('sandbox','allow-scripts');node.referrerPolicy='no-referrer';}
  else{container.append(el('span','RESULT DATA','media-placeholder'));return;}
  node.src=asset.path;container.append(node);
}
function card(run){
  const article=el('article',undefined,'card');article.id=run.id;
  const media=el('div',undefined,'media'),body=el('div',undefined,'body'),meta=el('div',undefined,'meta');
  meta.append(el('span',(run.created_at||'').slice(0,10)));
  for(const tag of run.tags||[])meta.append(el('span',tag,'pill'));
  body.append(meta,el('h3',run.title),el('p',run.description||'','description'));
  const assets=(run.assets||[]).filter(a=>safeAsset(a.path));showMedia(media,assets[0]);
  if(assets.length>1){const tabs=el('div',undefined,'asset-tabs');assets.forEach((a,i)=>{const b=el('button',a.label||`结果 ${i+1}`,i===0?'active':'');b.onclick=()=>{showMedia(media,a);for(const x of tabs.children)x.classList.remove('active');b.classList.add('active');};tabs.append(b);});body.append(tabs);}
  const metrics=el('div',undefined,'metrics');for(const [key,value] of Object.entries(run.metrics||{})){const m=el('div',undefined,'metric');m.append(el('strong',String(value)),el('span',key));metrics.append(m);}if(metrics.children.length)body.append(metrics);
  const links=el('div',undefined,'links');for(const a of assets){const link=el('a',`${a.label||a.kind} ↗`);link.href=a.path;link.target='_blank';link.rel='noopener noreferrer';links.append(link);}body.append(links);article.append(media,body);return article;
}
function render(){const term=$('search').value.toLowerCase(),tag=$('tag').value;const visible=runs.filter(r=>(!tag||(r.tags||[]).includes(tag))&&`${r.title} ${r.description} ${(r.tags||[]).join(' ')}`.toLowerCase().includes(term));$('gallery').replaceChildren(...visible.map(card));$('status').textContent=visible.length?'':runs.length?'没有匹配的实验。':'展示站已就绪。第一批实验可视化发布后会显示在这里。';}
async function load(){try{const res=await fetch('data/experiments.json',{cache:'no-store'});if(!res.ok)throw Error('HTTP '+res.status);const data=await res.json();runs=data.experiments.sort((a,b)=>(b.created_at||'').localeCompare(a.created_at||''));$('count').textContent=runs.length;$('updated').textContent=data.updated_at?'UPDATED '+data.updated_at.replace('T',' ').slice(0,16)+' UTC':'等待首次发布';for(const tag of [...new Set(runs.flatMap(r=>r.tags||[]))].sort())$('tag').append(new Option(tag,tag));render();}catch(e){$('status').textContent='实验索引加载失败，请刷新重试。';console.error(e);}}
$('search').addEventListener('input',render);$('tag').addEventListener('change',render);load();
