(() => {
  'use strict';
  const ID=115578827, KEY='vocal-stage-analytics-consent-v1';
  const TAG='https://mc.yandex.ru/metrika/tag.js?id='+ID;
  const read=()=>{try{return localStorage.getItem(KEY)}catch{return null}};
  let consent=read(), initialized=false, lastRoute='', banner, observer;
  const sent=new Set();
  const goals=new Set(['click_zapis','click_telegram','click_whatsapp','click_max','click_phone','click_email','click_youtube','click_rutube','click_yandex','click_avito','click_map','open_reviews','open_expertise','open_video','open_lessons','open_faq','open_piano','open_voice_test','open_anatomy','use_interactive','use_piano','use_voice_test','use_anatomy','start_voice_test','complete_voice_test','open_accordion','scroll_bottom','view_document','browse_gallery','open_video_player','play_video','open_privacy']);
  const online=()=>location.protocol==='http:'||location.protocol==='https:';
  function goal(name, once=false){
    if(consent!=='accepted'||!initialized||typeof window.ym!=='function'||!goals.has(name)||once&&sent.has(name))return;
    if(once)sent.add(name);
    try{window.ym(ID,'reachGoal',name)}catch{}
  }
  function route(){
    if(window.history?.state?.vocalStagePrivacy)return new URL('./privacy/',location.href).href;
    return location.origin+location.pathname+location.search+(location.hash.startsWith('#/interactive')?location.hash:'')
  }
  function hit(){
    if(!initialized||consent!=='accepted'||typeof window.ym!=='function')return;
    const current=route();if(current===lastRoute)return;
    const previous=lastRoute||document.referrer;lastRoute=current;
    try{window.ym(ID,'hit',current,{referer:previous,title:document.title})}catch{}
  }
  function start(){
    if(initialized||consent!=='accepted'||!online())return;
    initialized=true;
    // Same asynchronous loader as the supplied Yandex tag, but only after consent.
    (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(let j=0;j<e.scripts.length;j++)if(e.scripts[j].src===r)return;k=e.createElement(t);a=e.getElementsByTagName(t)[0];k.async=1;k.src=r;a.parentNode.insertBefore(k,a)})(window,document,'script',TAG,'ym');
    try{window.ym(ID,'init',{ssr:true,defer:true,webvisor:true,clickmap:true,ecommerce:'dataLayer',referrer:document.referrer,url:location.href,accurateTrackBounce:true,trackLinks:true});hit()}catch{}
    if(document.querySelector('#booking .copy.active'))goal('scroll_bottom',true);
    const page=document.body?.dataset.page;
    if(pageGoal[page])goal(pageGoal[page],true);
    if(location.hash.startsWith('#/interactive/'))goal(toolOpen[location.hash.split('/').at(-1)],true);
  }
  const pageGoal={documents:'open_expertise',reviews:'open_reviews',media:'open_video',lessons:'open_lessons',faq:'open_faq',privacy:'open_privacy'};
  const toolOpen={piano:'open_piano',test:'open_voice_test',anatomy:'open_anatomy'};
  const setChoice=value=>{
    const was=consent;consent=value;let saved=false;
    try{localStorage.setItem(KEY,value);saved=true}catch{}
    hide();
    if(value==='accepted')start();
    else if(was==='accepted'&&initialized){
      try{window.ym?.(ID,'destruct')}catch{}
      initialized=false;sent.clear();
      if(saved)location.reload();
    }
  };
  function hide(){if(banner)banner.hidden=true;observer?.disconnect();document.documentElement.style.removeProperty('--cookie-banner-space')}
  function show(){
    if(!document.body)return;
    if(!banner){
      banner=document.createElement('aside');banner.className='cookie-banner';banner.setAttribute('aria-label','Настройки использования cookies');banner.setAttribute('data-lenis-prevent','');
      const privacy=document.body.classList.contains('info-page')?'../privacy/':'./privacy/';
      banner.innerHTML='<p>Этот сайт использует cookies для корректной работы и аналитики (Яндекс Метрика, Вебвизор). Нажимая «Хорошо», вы соглашаетесь с аналитикой. Подробнее — в <a data-privacy-link href="'+privacy+'">Политике конфиденциальности</a>.</p><div class="cookie-actions"><button type="button" class="cookie-decline">Только необходимые</button><button type="button" class="cookie-accept">Хорошо</button></div>';
      banner.querySelector('.cookie-accept').addEventListener('click',()=>setChoice('accepted'));
      banner.querySelector('.cookie-decline').addEventListener('click',()=>setChoice('declined'));
      document.body.append(banner);
    }
    banner.hidden=false;
    const measure=()=>document.documentElement.style.setProperty('--cookie-banner-space',`${banner.offsetHeight+12}px`);
    measure();if(typeof ResizeObserver==='function'){observer?.disconnect();observer=new ResizeObserver(measure);observer.observe(banner)}
  }
  window.vocalStageReachGoal=goal;
  window.vocalStageAnalyticsHit=hit;
  window.vocalStageCookieSettings=show;
  window.vocalStageAnalyticsAllowed=()=>consent==='accepted';
  function linkGoal(anchor){
    const raw=anchor.getAttribute('href')||'';
    if(raw.startsWith('tel:'))return 'click_phone';if(raw.startsWith('mailto:'))return 'click_email';
    try{const u=new URL(raw,location.href),h=u.hostname.toLowerCase();
      if(h==='t.me'||h.endsWith('.telegram.org'))return 'click_telegram';
      if(h==='wa.me'||h==='whatsapp.com'||h.endsWith('.whatsapp.com'))return 'click_whatsapp';
      if(h==='max.ru'||h.endsWith('.max.ru'))return 'click_max';
      if(h==='youtu.be'||h==='youtube.com'||h.endsWith('.youtube.com'))return 'click_youtube';
      if(h==='rutube.ru'||h.endsWith('.rutube.ru'))return 'click_rutube';
      if(h==='avito.ru'||h.endsWith('.avito.ru'))return 'click_avito';
      if(h==='yandex.ru'&&u.pathname.startsWith('/maps'))return 'click_map';
      if(h==='uslugi.yandex.ru')return 'click_yandex';
    }catch{}return '';
  }
  function trackClick(e){
    const target=e.target instanceof Element?e.target:null;if(!target)return;
    if(target.closest('[data-cookie-settings]')){e.preventDefault();show();return}
    if(target.closest('.reserve,.info-book,.lesson-action button,.info-footer>a[href*="#booking"]'))goal('click_zapis');
    if(target.closest('.topic button[aria-expanded="false"],.detail-trigger[aria-expanded="false"]'))goal('open_accordion');
    const marked=target.closest('[data-goal]');if(marked)goal(marked.dataset.goal);
    const link=target.closest('a[href]');if(link){const name=linkGoal(link);if(name)goal(name);if(link.matches('[data-media-kind="document"]'))goal('view_document');}
  }
  document.addEventListener('click',trackClick,true);
  document.addEventListener('auxclick',e=>{if(e.button===1)trackClick(e)},true);
  // Rutube is cross-origin; only accept its documented player notifications from our video frame.
  window.addEventListener('message',e=>{if(e.origin!=='https://rutube.ru'&&e.origin!=='https://www.rutube.ru')return;const frame=[...document.querySelectorAll('iframe')].find(f=>f.contentWindow===e.source&&f.src.startsWith('https://rutube.ru/'));if(!frame)return;let data=e.data;try{if(typeof data==='string')data=JSON.parse(data)}catch{return}if(data?.type==='player:playStart'||(data?.type==='player:changeState'&&data?.data?.state==='playing')){if(!frame.dataset.analyticsPlayed&&consent==='accepted'){frame.dataset.analyticsPlayed='1';goal('play_video')}}});
  function bottom(){if(!document.body?.classList.contains('info-page'))return;if(document.documentElement.scrollHeight-innerHeight-scrollY<=24&&scrollY>0)goal('scroll_bottom',true)}
  window.addEventListener('scroll',bottom,{passive:true});
  window.addEventListener('hashchange',hit);window.addEventListener('popstate',hit);
  function ready(){if(consent==='accepted')start();else if(consent!=='declined')show()}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
