import { el } from './dom.js'
import { catalogContent, lessonContent, faqContent } from './catalog.js'

const interactiveRoot = '#/interactive'
const interactiveTools = { test: 'Тест голоса', piano: 'Вокальное пианино', anatomy: '3D-анатомия голоса' }

export function createOverlays({ onToggle, focusFallback, getChapterHash, goToBooking }) {
  const panel = document.querySelector('#stage-dialog')
  const root = panel.querySelector('.dialog-body')
  const title = panel.querySelector('h2')
  const back = panel.querySelector('.dialog-back')
  const backLabel = back.querySelector('span')
  let opener, dispose, backAction
  let view

  const active = () => panel.open
  const isInteractiveHash = hash => hash === interactiveRoot
    || Object.keys(interactiveTools).some(tool => hash === interactiveRoot + '/' + tool)

  function setBack(action) {
    backAction = action
    back.hidden = !action
    if (action) {
      backLabel.textContent = 'К дипломам'
      back.setAttribute('aria-label', 'Вернуться к дипломам')
    }
  }
  back.onclick = () => backAction?.()

  function reset() {
    dispose?.()
    dispose = null
    setBack(null)
    root.replaceChildren()
  }

  function restoreFocus(element) {
    const target = element?.isConnected && element.getClientRects().length ? element : focusFallback()
    target?.focus({ preventScroll: true })
  }

  function show(nextView, label, element) {
    reset()
    if (!panel.open) opener = element
    view = nextView
    panel.dataset.view = view
    panel.classList.toggle('instrument-dialog', nextView === 'instrument')
    title.textContent = label
    if (!panel.open) panel.showModal()
    onToggle(true)
    root.scrollTop = 0
    if (view !== 'instrument') title.focus({ preventScroll: true })
  }

  function closePanel(restore = true) {
    if (!panel.open) return
    const interactive = isInteractiveHash(location.hash)
    const returnTo = opener
    reset()
    view = null
    panel.classList.remove('instrument-dialog')
    panel.close()
    onToggle(active())
    if (restore) restoreFocus(returnTo)
    if (restore && interactive) {
      if (history.state?.vocalStageInteractive) history.back()
      else history.replaceState(null, '', getChapterHash())
    }
  }

  function bookLesson() {
    // Drop the tool/lesson view before navigating the stage. Its own history
    // entry becomes the Contacts chapter instead of triggering a competing pop.
    closePanel(false)
    goToBooking()
  }
  panel.querySelector('.dialog-close').onclick = () => closePanel()
  panel.addEventListener('click', event => {
    if (view === 'catalog' && backAction && !event.target.closest('.scan-viewport, .scan-view figcaption, button')) backAction()
  })
  panel.addEventListener('cancel', event => {
    event.preventDefault()
    if (view === 'catalog' && backAction) backAction()
    else if (view !== 'instrument') closePanel()
  })

  let currentInstrument
  function mountInstrument(tool, opener) {
    show('instrument', interactiveTools[tool], opener)
    currentInstrument = tool
    const frame = el('iframe', {
      className: 'instrument-frame',
      title: interactiveTools[tool],
      name: 'vocal-stage-' + tool,
      allow: 'microphone *; fullscreen *',
    })
    if (globalThis.vocalStageInstrument) frame.srcdoc = globalThis.vocalStageInstrument(tool)
    else frame.src = './instrument.html#' + tool
    function receive(event) {
      if (event.source !== frame.contentWindow || event.data?.source !== 'vocal-stage-instrument') return
      if (event.data.action === 'close') closePanel()
      if (event.data.action === 'booking') bookLesson()
    }
    window.addEventListener('message', receive)
    dispose = () => {
      window.removeEventListener('message', receive)
      currentInstrument = null
    }
    root.append(frame)
    frame.focus()
  }

  function goInteractive(tool, element) {
    const hash = interactiveRoot + (tool ? '/' + tool : '')
    if (location.hash !== hash) {
      if (isInteractiveHash(location.hash)) history.replaceState(history.state, '', hash)
      else history.pushState({ vocalStageInteractive: true }, '', hash)
    }
    syncRoute(element)
  }

  function syncRoute(element = focusFallback()) {
    if (!isInteractiveHash(location.hash)) {
      if (view === 'instrument') closePanel()
      return false
    }
    const tool = location.hash.slice(interactiveRoot.length + 1) || 'piano'
    if (currentInstrument !== tool) mountInstrument(tool, element)
    return true
  }

  return {
    active,
    goInteractive,
    syncRoute,
    openCatalog(tab, element) {
      const label = { reviews: 'Отзывы', documents: 'Дипломы и сертификаты', media: 'Видео и ссылки' }
      show('catalog', label[tab], element)
      dispose = catalogContent(root, tab, setBack)
    },
    openLesson(element) {
      show('lesson', 'Формат занятий', element)
      lessonContent(root, bookLesson)
    },
    openFaq(element) {
      show('faq', 'Частые вопросы', element)
      faqContent(root)
    },
    openVoiceTest(element) {
      goInteractive('test', element)
    },
  }
}
