import { icon } from './icons.js'
import { asset } from './assets.js'
import { button, el, external } from './dom.js'
import { AVITO_REVIEWS_URL, YANDEX_PROFILE_URL, SITE_CONFIG, ABOUT_CONTENT, CERTIFICATES_CONTENT, REVIEWS_CONTENT, CONTACTS_CONTENT, LESSON_DETAILS, FAQ_CONTENT } from './data/content.js'

function linkWithIcon(id, label, url, style = 'action-row') {
  const link = external(label, url, style)
  link.prepend(icon(id))
  return link
}

export function bookingContent(root) {
  const channels = CONTACTS_CONTENT.socialLinks.filter(link => ['telegram', 'whatsapp', 'max'].includes(link.id))
  root.replaceChildren(el('div', { className: 'contact-list' },
    ...channels.map(({ id, label, href }) => linkWithIcon(id, label, href))))
}

function carousel(title, cards, badges = '') {
  const rail = el('div', { className: 'folio', role: 'group', 'aria-label': title }, ...cards)
  rail.tabIndex = 0
  const counter = el('span', { className: 'gallery-count', role: 'status', 'aria-atomic': 'true' })
  function pageButton(direction, label) {
    const control = button('', () => turnPage(direction), 'gallery-arrow')
    control.setAttribute('aria-label', label)
    control.append(icon(direction < 0 ? 'left' : 'right'))
    return control
  }
  const pager = el('div', { className: 'gallery-pager', role: 'group', 'aria-label': 'Страницы галереи' },
    pageButton(-1, 'Предыдущая страница'), counter, pageButton(1, 'Следующая страница'))
  const motion = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
  let stops = []
  let pageSize = 1
  let wheelTimer = 0
  let wrapAnimation
  const nearestPage = () => stops.reduce((best, left, index) =>
    Math.abs(left - rail.scrollLeft) < Math.abs(stops[best] - rail.scrollLeft) ? index : best, 0)
  function showPage(index) {
    clearTimeout(wheelTimer)
    wrapAnimation?.cancel()
    if (stops[index] !== undefined) rail.scrollTo({ left: stops[index], behavior: motion() })
  }
  function turnPage(direction) {
    if (stops.length < 2) return
    const next = nearestPage() + direction
    if (stops[next] !== undefined) return showPage(next)

    const left = direction > 0 ? stops[0] : stops.at(-1)
    if (motion() === 'instant') return rail.scrollTo({ left, behavior: 'instant' })
    const exit = rail.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards', easing: 'ease-in' })
    wrapAnimation = exit
    exit.onfinish = () => {
      rail.scrollTo({ left, behavior: 'instant' })
      exit.cancel()
      wrapAnimation = rail.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' })
    }
  }
  function updateCounter() {
    const value = (nearestPage() + 1) + '/' + stops.length
    if (counter.textContent !== value) counter.textContent = value
  }
  function measurePages() {
    if (!rail.clientWidth || !cards.length) return
    pageSize = Number(getComputedStyle(rail).getPropertyValue('--folio-page-size')) || 1
    const last = rail.scrollWidth - rail.clientWidth
    const start = cards[0].getBoundingClientRect().left
    stops = []
    for (const [index, card] of cards.entries()) {
      const pageStart = index % pageSize === 0
      card.toggleAttribute('data-page-start', pageStart)
      if (pageStart) stops.push(Math.min(last, card.getBoundingClientRect().left - start))
    }
    pager.hidden = stops.length < 2
    updateCounter()
  }
  let frame = 0
  rail.onscroll = () => {
    if (frame) return
    frame = requestAnimationFrame(() => { frame = 0; updateCounter() })
  }
  const resize = new ResizeObserver(measurePages)
  resize.observe(rail)

  // A wheel gesture can contain many events, particularly on a trackpad.
  let wheelTime = -Infinity, wheelDelta = 0, wheelUsed = false, lastTurn = -Infinity
  rail.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
    if (stops.length < 2) return
    const now = performance.now()
    if (now - wheelTime > 180) {
      wheelDelta = 0
      wheelUsed = false
    }
    const direction = Math.sign(event.deltaY)
    event.preventDefault()
    wheelTime = now
    if (wheelUsed || now - lastTurn < 420) return
    if (Math.sign(wheelDelta) !== direction) wheelDelta = 0
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rail.clientHeight : 1
    wheelDelta += event.deltaY * unit
    if (Math.abs(wheelDelta) < 24) return

    wheelUsed = true
    wheelTimer = setTimeout(() => {
      lastTurn = performance.now()
      turnPage(direction)
    }, 90)
  }, { passive: false })
  // Native scrolling handles interior pages. Only wrap a swipe that starts at an edge.
  let edgeSwipe
  rail.addEventListener('touchstart', event => {
    edgeSwipe = null
    if (event.touches.length !== 1 || stops.length < 2) return
    const direction = rail.scrollLeft <= 1 ? -1 : rail.scrollLeft >= stops.at(-1) - 1 ? 1 : 0
    if (direction) edgeSwipe = { direction, x: event.touches[0].clientX, y: event.touches[0].clientY }
  }, { passive: true })
  rail.addEventListener('touchend', event => {
    if (!edgeSwipe) return
    const { direction, x, y } = edgeSwipe
    edgeSwipe = null
    const end = event.changedTouches[0]
    if ((x - end.clientX) * direction > Math.max(40, Math.abs(y - end.clientY))) turnPage(direction)
  }, { passive: true })
  rail.ontouchcancel = () => { edgeSwipe = null }

  // Mouse dragging on desktops.
  let drag, suppressClick = false
  rail.ondragstart = event => event.preventDefault()
  rail.onpointerdown = event => {
    clearTimeout(wheelTimer)
    wrapAnimation?.cancel()
    suppressClick = false
    if (event.pointerType === 'mouse' && event.button === 0) drag = { start:event.clientX, left:rail.scrollLeft }
  }
  rail.onpointermove = event => {
    if (!drag || !event.buttons) return
    const dx = event.clientX - drag.start
    if (!suppressClick && Math.abs(dx) < 6) return
    suppressClick = true
    rail.setPointerCapture(event.pointerId)
    rail.style.scrollSnapType = 'none'
    rail.scrollLeft = drag.left - dx
  }
  rail.onpointercancel = rail.onpointerup = rail.onlostpointercapture = () => {
    if (!drag) return
    drag = null
    if (suppressClick) {
      const page = nearestPage()
      rail.style.scrollSnapType = ''
      showPage(page)
    }
  }
  rail.addEventListener('click', event => {
    if (!suppressClick || !event.detail) return
    event.preventDefault()
    event.stopPropagation()
  }, true)
  rail.onkeydown = event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    const delta = event.key === 'ArrowLeft' ? -1 : 1
    if (event.target === rail) turnPage(delta)
    else {
      const index = cards.indexOf(event.target) + delta
      if (!cards[index]) return
      cards[index].focus({ preventScroll: true })
      showPage(Math.floor(index / pageSize))
    }
  }
  const content = el('div', { className: 'gallery' }, badges, rail, pager)
  return { content, dispose: () => {
    resize.disconnect()
    cancelAnimationFrame(frame)
    clearTimeout(wheelTimer)
    wrapAnimation?.cancel()
  } }
}

export function catalogContent(root, tab, setBack) {
  const browse = el('div', { className: 'catalog-content' })
  let gallery

  function viewScan(item, opener) {
    const offset = opener.parentElement.scrollLeft
    const scrollBefore = root.scrollTop
    const image = el('img', { src: asset(item.imageUrl.slice(2)), alt: item.title, draggable: false })
    const lens = el('span', { className: 'scan-lens', 'aria-hidden': 'true', hidden: true })
    const caption = el('h3', { tabIndex: -1 }, item.title)
    const viewport = el('div', { className: 'scan-viewport' }, image, lens)
    const hint = el('span', { className: 'scan-hint' }, icon('zoom'),
      matchMedia('(pointer: coarse)').matches ? 'Ведите пальцем по документу' : 'Наведите курсор на документ')
    const viewer = el('figure', { className: 'scan-view' }, viewport, el('figcaption', {}, caption, hint))
    const scale = 2.6
    lens.style.backgroundImage = 'url("' + image.src + '")'
    let activePointer = null
    const hideLens = () => {
      activePointer = null
      lens.hidden = true
    }
    function readingOffset(point, size, zoomed) {
      if (zoomed < size) return (size - zoomed) / 2
      return Math.max(size - zoomed, Math.min(0, size / 2 - point * scale))
    }
    function positionLens(event) {
      if (!image.complete || !image.naturalWidth) return
      const { left, top, width, height } = image.getBoundingClientRect()
      const x = Math.max(0, Math.min(event.clientX - left, width))
      const y = Math.max(0, Math.min(event.clientY - top, height))
      const touch = event.pointerType !== 'mouse'
      lens.classList.toggle('scan-reading', touch)
      lens.hidden = false
      const w = lens.clientWidth, h = lens.clientHeight
      if (touch) {
        // Prefer a stable reading strip above the scan. On tall scans follow the finger.
        const bounds = root.getBoundingClientRect()
        const minTop = bounds.top - top + 8
        const maxTop = bounds.bottom - top - h - 8
        let start = -h - 36
        if (start < minTop) start = y - h - 36
        if (start < minTop) start = y + 44
        lens.style.left = '50%'
        lens.style.top = Math.min(start, maxTop) + h / 2 + 'px'
        lens.style.backgroundPosition = readingOffset(x, w, width * scale) + 'px ' + readingOffset(y, h, height * scale) + 'px'
      } else {
        lens.style.left = x + 'px'
        lens.style.top = y + 'px'
        lens.style.backgroundPosition = (w / 2 - x * scale) + 'px ' + (h / 2 - y * scale) + 'px'
      }
      lens.style.backgroundSize = width * scale + 'px ' + height * scale + 'px'
    }
    viewport.oncontextmenu = event => event.preventDefault()
    viewport.onpointermove = event => {
      if (event.pointerType === 'mouse' || event.pointerId === activePointer) positionLens(event)
    }
    viewport.onpointerdown = event => {
      if (event.pointerType === 'mouse' || !event.isPrimary) return
      activePointer = event.pointerId
      viewport.setPointerCapture(activePointer)
      positionLens(event)
    }
    viewport.onpointerup = viewport.onpointercancel = viewport.onlostpointercapture = event => {
      if (event.pointerId === activePointer) hideLens()
    }
    viewport.onpointerleave = event => { if (event.pointerType === 'mouse') hideLens() }
    root.replaceChildren(viewer)
    setBack(() => {
      root.replaceChildren(browse)
      opener.parentElement.scrollTo({ left: offset, behavior: 'instant' })
      root.scrollTop = scrollBefore
      opener.focus({ preventScroll: true })
      setBack(null)
    })
    root.scrollTop = 0
    caption.focus({ preventScroll: true })
  }

  const items = el('div', { className: 'profile-links' })
  const ratings = el('div', {className: 'ratings'},
    ...[['yandex', 'Яндекс', REVIEWS_CONTENT.yandexRating, YANDEX_PROFILE_URL],
        ['avito', 'Авито', REVIEWS_CONTENT.avitoRating, AVITO_REVIEWS_URL]].map(([id, name, rating, url]) => {
      const link = linkWithIcon(id + '-color', name + ' ' + rating, url, 'rating-link review-platform')
      link.dataset.platform = id
      link.append(el('span', {'aria-hidden': 'true'}, '★★★★★'))
      return link
    }))
  if (tab === 'documents') {
    gallery = carousel('Дипломы и сертификаты', CERTIFICATES_CONTENT.items.map(item => {
      const row = button('', () => viewScan(item, row), 'folio-card certificate')
      row.append(el('img', {src: asset(item.imageUrl.slice(2)), loading: 'lazy', alt: ''}),
        el('span', { className: 'meta-text' }, item.category), el('strong', {}, item.title),
        el('span', { className: 'scan-hint' }, icon('zoom'), 'Рассмотреть с лупой'))
      return row
    }))
  } else if (tab === 'reviews') {
    gallery = carousel('Отзывы учеников и родителей', REVIEWS_CONTENT.items.map(review => {
      const platform = review.platform === 'Авито' ? 'avito' : 'yandex'
      const card = external('', review.url, 'folio-card review-card')
      card.dataset.platform = platform
      card.append(el('div', {className: 'review-heading'}, el('h3', {}, review.author),
        el('span', {}, icon(platform + '-color'), review.platform)),
        el('div', { className: 'meta-text' }, review.date), el('span', { className: 'meta-text', 'aria-hidden': 'true' }, '★★★★★'),
        el('p', {}, '«' + review.text + '»'))
      return card
    }), ratings)
  } else {
    const video = el('iframe', {
      className: 'rutube-player', src: ABOUT_CONTENT.videoEmbedUrl,
      title: 'Выступление Валерии Ерохиной на Rutube', allow: 'autoplay; fullscreen; picture-in-picture; encrypted-media',
      allowFullscreen: true, referrerPolicy: 'strict-origin-when-cross-origin',
    })
    function group(title, links) {
      return el('section', { className: 'profile-group' }, el('h3', {}, title),
        el('div', { className: 'profile-actions' }, ...links))
    }
    const contact = CONTACTS_CONTENT.socialLinks.filter(({ id }) => !['youtube', 'rutube'].includes(id))
    const channels = CONTACTS_CONTENT.socialLinks.filter(({ id }) => ['youtube', 'rutube'].includes(id))
    const linked = ({ id, label, href }) => linkWithIcon(id, label, href)
    items.append(video, el('div', { className: 'profile-groups' },
      group('Для связи', contact.map(linked).concat(linkWithIcon('email', SITE_CONFIG.email, 'mailto:' + SITE_CONFIG.email))),
      group('Видеоканалы', channels.map(linked)),
      group('Площадки', [linkWithIcon('yandex', 'Яндекс', YANDEX_PROFILE_URL), linkWithIcon('avito', 'Авито', AVITO_REVIEWS_URL)])
    ))
    browse.append(items)
  }
  if (gallery) browse.append(gallery.content)
  root.replaceChildren(browse)
  return gallery?.dispose
}

function accordion(root, rows, prefix, labelFor, makeContent, makeRow) {
  const controls = []
  rows.forEach((row, i) => {
    const id = `${prefix}-${i + 1}`
    const trigger = button(labelFor(row, i), () => {
      const open = trigger.getAttribute('aria-expanded') !== 'true'
      for (const control of controls) control.setAttribute('aria-expanded', String(control === trigger && open))
    }, 'detail-trigger')
    trigger.setAttribute('aria-expanded', 'false')
    trigger.setAttribute('aria-controls', id)
    controls.push(trigger)
    const body = el('div', { className: 'detail-collapse', id }, el('div', { className: 'detail-inner' }, makeContent(row)))
    root.append(makeRow(row, i, trigger, body))
  })
}

export function lessonContent(root, bookLesson) {
  const schedule = el('ol', { className: 'format-details dialog-stack' })
  accordion(schedule, LESSON_DETAILS, 'format-details', () => 'Подробнее', row =>
    el('ul', { className: 'detail-points' }, ...row.points.map(point => el('li', {}, point))),
    (row, i, trigger, body) => el('li', { className: 'detail-row' },
      el('h3', {}, `${i + 1}. ${row.title}`), el('p', {}, row.description), trigger, body))
  root.replaceChildren(el('div', { className: 'dialog-stack' }, schedule,
    el('div', {className: 'lesson-action'}, button('Записаться', bookLesson, 'control-button primary-button'))))
}

export function faqContent(root) {
  const list = el('div', { className: 'faq-list dialog-stack' })
  accordion(list, FAQ_CONTENT, 'faq', row => row.question, row => el('p', { className: 'faq-answer' }, row.answer),
    (row, i, trigger, body) => el('article', { className: 'detail-row faq-row' }, trigger, body))
  root.replaceChildren(list)
}
