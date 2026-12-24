import {readFile,stat} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const dist=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'dist/react')
const base='https://aaeroha.github.io/vocal-stage/'
const expected={
  '':'Индивидуальные занятия по вокалу',
  'documents/':'Диплом об окончании аспирантуры',
  'reviews/':'Выражаю огромную благодарность',
  'media/':'Видео и ссылки',
  'lessons/':'Снятие зажимов и свобода звука',
  'faq/':'Я никогда не занимался вокалом',
  'privacy/':'644201592300'
}
const sitemap=await readFile(path.join(dist,'sitemap.xml'),'utf8')
for(const [slug,phrase] of Object.entries(expected)){
  const html=await readFile(path.join(dist,slug,'index.html'),'utf8')
  assert.ok(html.replaceAll('\u00a0',' ').includes(phrase),'Missing prerendered content on '+slug)
  assert.ok(html.includes('rel="canonical" href="'+base+slug+'"'),'Missing canonical on '+slug)
  assert.ok(sitemap.includes('<loc>'+base+slug+'</loc>'),'Missing sitemap URL '+slug)
  // Validate relative links, scripts, styles, images, and directory index pages under the Pages prefix.
  for(const match of html.matchAll(/(?:href|src|srcSet|srcset)="([^"]+)"/g)){
    const value=match[1]
    if(!value||value.startsWith('#')||/^[a-z][a-z\d+.-]*:|^\/\//i.test(value))continue
    const url=new URL(value,base+slug)
    assert.ok(url.href.startsWith(base),'Asset escapes Pages project path: '+value)
    let target=path.join(dist,decodeURIComponent(url.pathname.slice(new URL(base).pathname.length)))
    if(url.pathname.endsWith('/'))target=path.join(target,'index.html')
    const entry=await stat(target).catch(()=>null)
    assert.ok(entry?.isFile(),'Missing deployed file '+target)
  }
}
const home=await readFile(path.join(dist,'index.html'),'utf8')
assert.ok(home.includes('class="score-book"')&&!home.includes('entry-loader-spinner'),'Missing animated score loader')
assert.equal((home.match(/class="sheet-frame"/g)||[]).length,14,'Missing sheet animation poses')
const instrument=await readFile(path.join(dist,'instrument.html'),'utf8')
assert.ok(instrument.includes('class="score-book"')&&instrument.includes('vocalStageToolStatus'),'Missing instrument loading handshake')
assert.ok(home.includes('class="reserve-pen"'),'Missing booking inkwell')
assert.ok(home.replaceAll('\u00a0',' ').includes('Новая Москва, Ватутинки')&&home.includes('Очно · Онлайн'),'Missing location or lesson format')
assert.ok(home.includes('href="tel:+79198352907"'),'Missing direct phone link')
assert.ok(home.includes('src="./src/analytics.js"')&&home.includes('href="./privacy/"'),'Missing analytics loader or privacy link')
assert.ok(!home.includes('mc.yandex.ru/watch/'),'Unconditional analytics pixel would bypass cookie choice')
const privacy=await readFile(path.join(dist,'privacy/index.html'),'utf8')
assert.ok(privacy.includes('podderzhck4t@yandex.ru')&&privacy.includes('115578827'),'Missing privacy details')
assert.ok(privacy.includes('src="../src/analytics.js"'),'Missing analytics on static page')
assert.ok(!privacy.includes('class="info-nav"')&&!privacy.includes('class="info-book"')&&!privacy.includes('href="../#booking"')&&!privacy.includes('href="../privacy/"'),'Privacy page includes redundant promotional navigation')
assert.ok(privacy.includes('data-cookie-settings=""'),'Privacy page is missing cookie settings')
assert.ok(!home.includes('<div id="root"></div>'),'Empty React root')
for(const slug of Object.keys(expected).filter(Boolean))assert.ok(home.includes('href="./'+slug+'"'),'Missing discoverable link '+slug)
assert.ok((await stat(path.join(dist,'assets/app.js'))).size>1000,'Missing client bundle')
for(const profile of ['phone','tablet','desktop'])for(const frame of ['1-dark','1-lit','2','3','4','5','6']){
  const poster=await stat(path.join(dist,'media/posters',profile+'-'+frame+'.webp'))
  assert.ok(poster.size>1000&&poster.size<150000,'Unexpected poster size')
}
assert.ok(home.includes('phone-1-dark.webp')&&home.includes('tablet-1-dark.webp'),'Missing responsive initial scene')
console.log('Verified 7 prerendered pages, canonical URLs, sitemap, crawlable links and deployed local resources.')
