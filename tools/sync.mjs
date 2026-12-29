// Only public article data goes into docs/. This job has no editorial access.
import {readFile,writeFile,rename,readdir,unlink,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {day,feeds,parse,rank} from './feeds.mjs'

const root=fileURLToPath(new URL('../docs/',import.meta.url))
const dir=join(root,'data')
const endpoint='https://xiaoda-ai-brief-qt.tuned-ibex-9451.chatgpt.site/api/news'
const now=Date.now(), today=day(now)
const dateFile=/^\d{4}-\d\d-\d\d\.json$/
const publisherNames=new Set(feeds.map(([name])=>name))
const args=process.argv.slice(2)
await mkdir(dir,{recursive:true})
async function atomic(file,contents){
  const tmp=file+'.'+process.pid+'.tmp'
  await writeFile(tmp,contents)
  await rename(tmp,file)
}
const string=(s,max)=>typeof s==='string'?s.trim().slice(0,max):''
function article(a){
  if(!a||!publisherNames.has(a.source)||!Number.isSafeInteger(a.time)||a.time>now+120000||a.time<1)return
  if(!Number.isInteger(a.cat)||a.cat<1||a.cat>7||!Number.isInteger(a.pic)||a.pic<0||a.pic>9)return
  if(!['国内','海外'].includes(a.region)||!string(a.title,195))return
  let url
  try{url=new URL(a.url)}catch{return}
  if(!['http:','https:'].includes(url.protocol)||url.password||url.username||url.href.length>2048)return
  const out={title:string(a.title,195),desc:string(a.desc,360),url:url.href,source:a.source,time:a.time,cat:a.cat,region:a.region,pic:a.pic}
  if(string(a.why,135))out.why=string(a.why,135)
  if(string(a.original,200))out.original=string(a.original,200)
  if(Number.isFinite(a.weight)&&Math.abs(a.weight)<110)out.weight=a.weight
  return out
}
function edition(data){
  if(!Number.isSafeInteger(data?.checked)||data.checked>now+120000||data.checked<1||!Array.isArray(data.items))throw Error('Invalid edition')
  const items=data.items.map(article).filter(Boolean).slice(0,120)
  if(!items.length)throw Error('Empty edition')
  return {checked:data.checked,items,sources:(data.sources||[]).filter(s=>publisherNames.has(s))}
}
async function read(name){
  return edition(JSON.parse(await readFile(name,'utf8')))
}
async function load(url){
  const response=await fetch(url,{signal:AbortSignal.timeout(15000),headers:{Accept:'application/json, application/xml, application/rss+xml, text/html, */*','User-Agent':'XiaodaDaily/1.0 (public news reader)'}})
  if(!response.ok)throw Error('HTTP '+response.status)
  if(Number(response.headers.get('Content-Length'))>5000000)throw Error('Too large')
  const text=await response.text()
  if(text.length>5000000)throw Error('Too large')
  return text
}
async function getLive(){
  const data=JSON.parse(await load(endpoint))
  if(data.offline||day(data.checked)!==today||now-data.checked>3*3600000)throw Error('Stale edition')
  return edition(data)
}
async function fromFeeds(previous){
  const answers=await Promise.allSettled(feeds.map(async feed=>{
    const raw=await load(feed[1])
    return {source:feed[0],items:parse(raw,feed,now).map(article).filter(Boolean)}
  }))
  const good=answers.filter(r=>r.status==='fulfilled'&&r.value.items.length).map(r=>r.value)
  const fresh=good.flatMap(r=>r.items)
  if(!fresh.length)throw Error('No available sources. Preserved the previous edition.')
  const keep=(previous?.items||[]).map(a=>day(previous.checked)===today?a:{...a,weight:undefined})
  const items=rank([...keep,...fresh],now)
  return edition({items,sources:good.map(r=>r.source),checked:now})
}
function html(data){
  const payload=JSON.stringify(data).replaceAll('<','\\u003c')
  return '<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><meta name="description" content="每天速读 AI 交通和人工智能领域的新进展，查看原文与团队讨论问题。"><title>小搭速读 · 黔通数搭</title><link rel="icon" href="./assets/favicon.svg"><link rel="stylesheet" href="./assets/style.css?v=4"></head>\n<body><div id="root"><noscript>请启用 JavaScript 阅读小搭速读。</noscript></div><script id="edition" type="application/json">'+payload+'</script><script defer src="./assets/app.js?v=4"></script></body></html>\n'
}
const previous=await read(join(dir,'latest.json')).catch(()=>null)
let current,archives=[]
if(args[0]==='--import'){
  const batch=await Promise.all(args.slice(1).map(read))
  if(!batch.length)throw Error('No files provided')
  batch.sort((a,b)=>a.checked-b.checked)
  current=batch.at(-1)
  if(previous&&previous.checked>current.checked)throw Error('Refusing to overwrite a newer edition')
  archives=batch.slice(0,-1)
}else{
  try{
    if(args[0]==='--feeds-only')throw Error('Feeds only')
    current=await getLive()
    console.log('Synced the public edition')
  }catch(err){
    console.log('Using public feeds:',err.message)
    current=await fromFeeds(previous)
  }
}
if(previous&&current.checked<previous.checked)throw Error('A newer edition is already published')
let photos
try{
  photos=await import('./images.mjs')
  await photos.illustrate([current,...archives],dir)
}catch(err){console.warn('Using local artwork:',err.message)}
for(const e of archives)await atomic(join(dir,day(e.checked)+'.json'),JSON.stringify(e))
const issue=day(current.checked)
await atomic(join(dir,issue+'.json'),JSON.stringify(current))
const names=(await readdir(dir)).filter(n=>dateFile.test(n)).sort().reverse()
const days=names.map(n=>n.slice(0,10)).filter(d=>d>=day(now-29*86400000)&&d<=today).slice(0,30)
const latest={...current,days}
await atomic(join(dir,'latest.json'),JSON.stringify(latest))
await atomic(join(root,'index.html'),html(latest))
for(const name of names)if(!days.includes(name.slice(0,10)))await unlink(join(dir,name))
if(photos)await photos.prune(dir,days).catch(()=>{})
console.log(issue,current.items.length+' reports',current.sources.length+' sources',days.length+' editions')

