// Only ingest explicitly licensed images on the publisher's own article.
import {load} from 'cheerio'
import sharp from 'sharp'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile,readdir,unlink} from 'node:fs/promises'
import {join} from 'node:path'
const hosts={
 'xxgk.mot.gov.cn':[], 'openai.com':['images.ctfassets.net'],
 'news.mit.edu':[], 'www.qbitai.com':['www.qbitai.com','image.qbitai.com'],
 'www.ithome.com':['img.ithome.com'], 'techcrunch.com':[],
 'blogs.nvidia.com':['images.nvidia.com'],'waymo.com':['lh3.googleusercontent.com'],
 'blog.google':['storage.googleapis.com'],'deepmind.google':['storage.googleapis.com'],
 'www.mot.gov.cn':[],'www.infoq.cn':['static001.geekbang.org']
}
const hash=b=>createHash('sha256').update(b).digest('hex').slice(0,24)
const allowedLicense=/^https:\/\/creativecommons\.org\/(?:licenses\/by(?:-sa)?\/[234]\.0|publicdomain\/zero\/1\.0)\/?$/
const mitCC='https://creativecommons.org/licenses/by-nc-nd/3.0/'
function valid(url,domains){
 return url.protocol==='https:'&&!url.port&&!url.username&&!url.password&&domains.includes(url.hostname)
}
async function get(url,domains,max,kind){
 if(!valid(url,domains))throw Error('host')
 const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(kind==='application/json'?22000:7500),headers:{'User-Agent':'XiaodaDaily/1.0 (+https://tuqing123.github.io/xiaoda-daily/)'}})
 if(!res.ok||!res.headers.get('content-type')?.startsWith(kind)||Number(res.headers.get('content-length'))>max)throw Error('unavailable')
 const parts=[]
 let length=0
 for await(const part of res.body){
  length+=part.length
  if(length>max)throw Error('size')
  parts.push(part)
 }
 return Buffer.concat(parts)
}
export function candidate(html,url){
 const $=load(html)
 if(url.hostname==='news.mit.edu' && $('.news-article--press-inquiries--download-images--terms-of-use a').toArray().some(a=>$(a).attr('href')?.replace(/^http:/,'https:')===mitCC)){
  const box=$('.news-article--download-image--item').first()
  const credit=box.find('.news-article--download-image--item--credits > div').last().text().trim().replace(/^Credit:\s*/i,'')
  const file=box.find('.news-article--download-image--item--file--download-link').attr('href')
  const src=$('meta[property="og:image"]').attr('content')
  if(credit&&credit.length<160&&file&&src&&new URL(file,url).pathname.split('/').pop()===new URL(src,url).pathname.split('/').pop())
   return {url:new URL(src,url),credit,license:mitCC}
 }
 for(const script of $('script[type="application/ld+json"]').toArray()){
  let doc
  try{doc=JSON.parse($(script).text())}catch{continue}
  for(const node of [doc].flatMap(d=>d?.['@graph']||d).flat()){
   if(!['NewsArticle','Article','BlogPosting','TechArticle'].includes(node?.['@type']))continue
   for(const img of [node.image].flat()){
    if(img?.['@type']!=='ImageObject'||!allowedLicense.test(img.license)||typeof img.creditText!=='string'||!img.creditText.trim()||img.creditText.length>130)continue
    const src=img.contentUrl||img.url
    if(typeof src==='string'&&!/logo|avatar|favicon|placeholder|default[-_]|site[-_]icon/i.test(src))
     return {url:new URL(src,url),credit:img.creditText.trim(),license:img.license}
   }
  }
 }
}
async function photo(page,folder){
 const domains=[page.hostname,...hosts[page.hostname]]
 const asset=candidate(await get(page,domains,2800000,'text/html'),page)
 if(!asset)return
 const data=await get(asset.url,domains,9000000,'image/')
 const src=await encode(data,folder,false)
 if(src)return {src,credit:asset.credit,license:asset.license}
}
async function encode(data,folder,reference){
 const input=sharp(data,{limitInputPixels:24000000})
 const {width,height,format,pages}=await input.metadata()
 if(!['jpeg','webp','png'].includes(format)||width<(reference?360:520)||height<260||width/height<(reference?0.65:1.12)||width/height>2.6||pages>1)return
 const webp=await input.rotate().resize({width:1280,withoutEnlargement:true}).webp({quality:84}).toBuffer()
 if(webp.length>380000)return
 const name=hash(webp)+'.webp'
 await writeFile(join(folder,name),webp)
 return './data/photos/'+name
}

// Match explicit names only. A Wikipedia lead photo is accepted only with
// author, a verifiable Commons file page and a supported image-level license.
function entity(title){
 const known=[
  [/Sam Altman|山姆[· ]?奥尔特曼/i,'Sam Altman'],[/Jensen Huang|黄仁勋/i,'Jensen Huang'],
  [/Elon Musk|埃隆[· ]?马斯克/i,'Elon Musk'],[/Sundar Pichai/i,'Sundar Pichai'],
  [/Tim Cook|蒂姆[· ]?库克/i,'Tim Cook'],[/Demis Hassabis|哈萨比斯/i,'Demis Hassabis'],
  [/Tesla Cybertruck|特斯拉赛博越野旅行车/i,'Tesla Cybertruck'],[/Apple Vision Pro/i,'Apple Vision Pro'],
  [/波士顿动力|Boston Dynamics/i,'Boston Dynamics'],[/港珠澳大桥/,'Hong Kong–Zhuhai–Macau Bridge'],
  [/深中通道/,'Shenzhen–Zhongshan Link'],[/上海洋山港/,'Port of Yangshan'],
  [/London|伦敦/,'London'],[/San Francisco|旧金山/,'San Francisco']
 ]
 const model=title.match(/\b(Tesla Model [3YSX]|iPhone \d{2}(?: Pro Max| Pro| Plus|e)?|Samsung Galaxy S\d{2}(?: Ultra)?|Google Pixel \d{1,2}(?: Pro)?|Xiaomi (?:SU7|YU7)|Nissan Leaf|BYD Seal|Hyundai Ioniq [56])\b/i)
 if(model)return model[1]
 return known.find(([r])=>r.test(title))?.[1]
}
async function wiki(host,params){
 const url=new URL('https://'+host+'/w/api.php')
 url.search=new URLSearchParams({action:'query',format:'json',formatversion:'2',...params})
 const data=await get(url,[host],1200000,'application/json')
 return JSON.parse(data.toString()).query.pages
}
async function references(editions,dir,cache){
 const wanted=new Map()
 for(const e of editions)for(const a of e.items){
  if(cache[hash(a.url)]?.src)continue
  const term=entity(a.title)
  if(term)wanted.set(term,hash('commons-v1:'+term))
 }
 const selected=[...wanted].filter(([,id])=>!cache[id]).slice(0,12)
 if(selected.length){
  const pages=await wiki('en.wikipedia.org',{titles:selected.map(([term])=>term).join('|'),prop:'pageimages',piprop:'name',pilicense:'free'})
  const entries=pages.filter(p=>p.pageimage&&/\.(jpg|jpeg|png)$/i.test(p.pageimage)&&!/logo|icon|symbol|map of|flag of/i.test(p.pageimage))
  if(entries.length){
   const files=await wiki('commons.wikimedia.org',{titles:entries.map(p=>'File:'+p.pageimage).join('|'),prop:'imageinfo',iiprop:'url|extmetadata',iiurlwidth:'960',iiextmetadatafilter:'LicenseUrl|Artist|Restrictions|Attribution'})
   for(const page of entries.slice(0,6)){
    const id=wanted.get(page.title)
    if(!id)continue
    const info=files.find(f=>f.title.replaceAll(' ','_')==='File:'+page.pageimage)?.imageinfo?.[0]
    const meta=info?.extmetadata
    const license=meta?.LicenseUrl?.value?.replace(/^http:/,'https:').replace(/\/deed\.en$/,'/')
    const credit=load(meta?.Attribution?.value||meta?.Artist?.value||'').text().trim()
    if(!credit||credit.length>130||!allowedLicense.test(license)||!info.descriptionurl?.startsWith('https://commons.wikimedia.org/wiki/File:'))continue
    try{
     const data=await get(new URL(info.thumburl||info.url),['upload.wikimedia.org','thumb.wikimedia.org'],8500000,'image/').catch(()=>get(new URL(info.url),['upload.wikimedia.org'],8500000,'image/'))
     const src=await encode(data,dir,true)
     if(src)cache[id]={src,credit,license,reference:info.descriptionurl,caption:page.title+' · Wikimedia Commons'}
    }catch{}
   }
  }
  for(const [,key] of selected)cache[key]??={retry:Date.now()+5*86400000}
 }
}


const photoName=/^[a-f0-9]{24}\.webp$/
export async function illustrate(editions,dir){
 const folder=join(dir,'photos')
 await mkdir(folder,{recursive:true})
 const cachePath=join(folder,'index.json')
 const old=await readFile(cachePath,'utf8').then(JSON.parse).catch(()=>({}))
 const files=new Set(await readdir(folder))
 const cache={},jobs=new Map()
 for(const e of editions)for(const a of e.items){
  const page=new URL(a.url)
  if(!Object.hasOwn(hosts,page.hostname)||!valid(page,[page.hostname]))continue
  const key=hash(a.url),entry=old[key]
  if(entry?.src&&photoName.test(entry.src.split('/').pop())&&entry.src.startsWith('./data/photos/')&&files.has(entry.src.split('/').pop()))cache[key]=entry
  else if(entry?.retry>Date.now())cache[key]=entry
  else jobs.set(key,page)
 }
 for(const e of editions)for(const a of e.items){
  const term=entity(a.title)
  if(term){const key=hash('commons-v1:'+term),item=old[key];if(item?.retry>Date.now()||item?.src&&files.has(item.src.split('/').pop()))cache[key]=item}
 }
 const queue=[...jobs].sort((a,b)=>Number(b[1].hostname==='news.mit.edu')-Number(a[1].hostname==='news.mit.edu')).slice(0,60)
 const deadline=Date.now()+105000
 async function run(){
  while(queue.length&&Date.now()<deadline){
   const [key,page]=queue.shift()
   try{cache[key]=await photo(page,folder)||{retry:Date.now()+5*86400000}}
   catch{cache[key]={retry:Date.now()+18*3600000}}
  }
 }
 await Promise.all(Array.from({length:4},run))
 await references(editions,folder,cache).catch(err=>console.log('Reference photos unavailable',err.message))
 for(const e of editions){
  const used=new Set()
  for(const a of e.items){
   const source=cache[hash(a.url)]
   const item=source?.src?source:cache[hash('commons-v1:'+entity(a.title))]
   if(item?.src&&!used.has(item.src)){a.image=item;used.add(item.src)}
  }
  console.log('Article and reference photos:',used.size)
 }
 await writeFile(cachePath,JSON.stringify(cache))
}
export async function prune(dir,days){
 const keep=new Set()
 for(const day of days){
  const {items}=JSON.parse(await readFile(join(dir,day+'.json'),'utf8'))
  for(const a of items)if(a.image?.src)keep.add(a.image.src.split('/').pop())
 }
 const folder=join(dir,'photos')
 for(const file of await readdir(folder))if(photoName.test(file)&&!keep.has(file))await unlink(join(folder,file))
}
