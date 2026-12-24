import {renderToString,renderToStaticMarkup} from 'react-dom/server'
import {App} from './App'
import {russianText} from '../typography.js'
import {BrandName,Inkwell,Songbird} from './Songbird'
import {Legal,Privacy} from './Legal'
import {ABOUT_CONTENT,AVITO_REVIEWS_URL,CERTIFICATES_CONTENT,CONTACTS_CONTENT,FAQ_CONTENT,LESSON_DETAILS,REVIEWS_CONTENT,SITE_CONFIG,YANDEX_PROFILE_URL} from '../data/content.js'

export const pages=[
  {slug:'documents',title:'Экспертиза',description:'Образование, дипломы и профессиональные сертификаты педагога по вокалу Валерии Ерохиной.'},
  {slug:'reviews',title:'Отзывы учеников',description:'Отзывы учеников и родителей о занятиях вокалом с Валерией Ерохиной.'},
  {slug:'media',title:'Видео и ссылки',description:'Выступления Валерии Ерохиной, видеозаписи и официальные ссылки.'},
  {slug:'lessons',title:'Формат занятий по вокалу',description:'Как проходят индивидуальные занятия вокалом в Ватутинках, Новой Москве и онлайн.'},
  {slug:'faq',title:'Частые вопросы о вокале',description:'Ответы на вопросы о начале занятий, возрасте учеников, расписании и формате уроков вокала.'},
  {slug:'privacy',title:'Политика конфиденциальности',description:'Политика в отношении обработки персональных данных и использования файлов cookie.'}
] as const
type Page=typeof pages[number]
export function renderMain(){return renderToString(<App/>)}
function External({href,children}:{href:string;children:React.ReactNode}){return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>}
function MediaIndicator({kind}:{kind:'document'|'video'}){
  return <div className="score-status score-compact score-overlay" data-media-indicator="">
    <img className="score-book" src="../media/score-loader.svg" width="224" height="254" alt="" aria-hidden="true"/>
    <span className="score-label" role="status">{kind==='document'?'Загружаем документ':'Загружаем видео'}</span>
  </div>
}
function PageContent({page,baseUrl}:{page:Page;baseUrl:string}){
  switch(page.slug){
    case 'privacy':return <Privacy siteUrl={baseUrl}/>
    case 'documents':return <div className="document-grid">{CERTIFICATES_CONTENT.items.map(item=><figure key={item.id}><a className="info-media info-document" data-media-kind="document" href={'../'+item.imageUrl.slice(2)}><img loading="lazy" decoding="async" src={'../'+item.imageUrl.slice(2).replace('certificates/','certificates/thumbs/')} alt={item.title}/><MediaIndicator kind="document"/></a><figcaption><span>{item.category}</span><h2>{russianText(item.title)}</h2></figcaption></figure>)}</div>
    case 'reviews':return <><div className="info-links"><External href={YANDEX_PROFILE_URL}>Яндекс · {REVIEWS_CONTENT.yandexRating}</External><External href={AVITO_REVIEWS_URL}>Авито · {REVIEWS_CONTENT.avitoRating}</External></div><div className="review-grid">{REVIEWS_CONTENT.items.map(item=><article key={item.id}><h2>{item.author}</h2><p className="info-meta">{item.date} · {item.platform}</p><blockquote>{russianText(item.text)}</blockquote><External href={item.url}>Отзывы на {item.platform}</External></article>)}</div></>
    case 'media':return <><article className="info-section"><h2>Выступление Валерии Ерохиной</h2><p className="video-consent-note">При загрузке плеера Rutube могут использоваться cookies стороннего сервиса.</p><button type="button" className="video-consent-button" data-load-video="" data-goal="open_video_player">Загрузить видео Rutube</button><div className="info-media info-video" data-media-kind="video" data-media-src={ABOUT_CONTENT.videoEmbedUrl}><iframe title="Выступление Валерии Ерохиной на Rutube" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/><MediaIndicator kind="video"/></div><External href={ABOUT_CONTENT.videoUrl}>Смотреть на Rutube</External></article><div className="info-links">{CONTACTS_CONTENT.socialLinks.map(link=><External key={link.id} href={link.href}>{link.label}</External>)}<a href={'tel:'+CONTACTS_CONTENT.phone.replace(/[^+\d]/g,'')}>{CONTACTS_CONTENT.phone}</a><a href={'mailto:'+SITE_CONFIG.email}>{SITE_CONFIG.email}</a><External href={YANDEX_PROFILE_URL}>Яндекс</External><External href={AVITO_REVIEWS_URL}>Авито</External></div></>
    case 'lessons':return <><div className="info-list">{LESSON_DETAILS.map((row,i)=><article key={row.title}><h2>{i+1}. {russianText(row.title)}</h2><p>{russianText(row.description)}</p><ul>{row.points.map(point=><li key={point}>{russianText(point)}</li>)}</ul></article>)}</div><article className="info-section"><h2>Очно и онлайн</h2><p>{SITE_CONFIG.studioAddress}</p><p>{SITE_CONFIG.onlinePlatform}</p><p>{SITE_CONFIG.schedule}</p><External href={SITE_CONFIG.yandexMapRouteUrl}>Построить маршрут</External></article></>
    case 'faq':return <div className="info-list">{FAQ_CONTENT.map(row=><article key={row.question}><h2>{russianText(row.question)}</h2><p>{russianText(row.answer)}</p></article>)}</div>
  }
}
function InfoPage({page,baseUrl}:{page:Page;baseUrl:string}){
  const canonical=new URL(page.slug+'/',baseUrl).href
  const isPrivacy=page.slug==='privacy'
  return <html lang="ru"><head>
    <meta charSet="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><meta name="theme-color" content="#130607"/>
    <title>{page.title+' — Валерия Ерохина'}</title><meta name="description" content={page.description}/><link rel="canonical" href={canonical}/>
    <meta property="og:type" content="website"/><meta property="og:locale" content="ru_RU"/><meta property="og:title" content={page.title+' — Валерия Ерохина'}/><meta property="og:description" content={page.description}/><meta property="og:url" content={canonical}/><meta property="og:image" content={new URL('media/og-cover-v2.jpg',baseUrl).href}/>
    <link rel="icon" type="image/png" sizes="48x48" href="../media/favicon-nightingale.png"/>
    <link rel="apple-touch-icon" sizes="180x180" href="../media/vocal-mark.png"/>
    <link rel="stylesheet" href="../src/info.css"/>
    <link rel="stylesheet" href="../src/brand.css"/>
    <link rel="stylesheet" href="../src/studio.css"/>
    <link rel="stylesheet" href="../src/loader.css"/><link rel="stylesheet" href="../src/legal.css"/><script defer src="../src/analytics.js"/>
    <script type="module" src="../src/info-brand.js"/>
  </head><body className="info-page" data-page={page.slug}>
    <header className="info-header"><a className="info-brand" href="../" aria-label="Валерия Ерохина. В начало"><Songbird/><BrandName/></a>{!isPrivacy&&<a href="../#booking" className="info-book"><span>Записаться</span><Inkwell/></a>}</header>
    <main className="info-main"><a className="info-back" href="../">← На главную</a><h1>{page.title}</h1><p className="info-intro">{russianText(page.description)}</p><PageContent page={page} baseUrl={baseUrl}/>{!isPrivacy&&<nav className="info-nav" aria-label="Другие разделы">{pages.filter(p=>p.slug!==page.slug).map(p=><a key={p.slug} href={'../'+p.slug+'/'}>{p.title}</a>)}</nav>}</main>
    <footer className="info-footer">{!isPrivacy&&<><a href="../#booking">Связаться с Валерией</a><span>Ватутинки, Новая Москва / онлайн</span></>}<Legal prefix="../" showPrivacyLink={!isPrivacy}/></footer>
  </body></html>
}
export function renderPage(page:Page,baseUrl:string){return '<!doctype html>\n'+renderToStaticMarkup(<InfoPage page={page} baseUrl={baseUrl}/>)}
