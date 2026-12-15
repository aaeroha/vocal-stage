import { profiles } from './profiles.js'
import { icon } from '../icons.js'
import { noteName } from './pitch.js'
import { button, el, selectField, slider } from '../dom.js'
import { INSTRUMENTS, PIANO_KEYS_HIGH, PIANO_KEYS_LOW, WARMUP_PATTERNS_HIGH, WARMUP_PATTERNS_LOW } from './piano-data.js'
import { getAudioAnalyser, getSharedAudioContext, playInstrumentSample, scheduleSongPlayback } from './sampler.js'

export function mount(root) {
  let register = 'high'
  let instrument = 'piano'
  let count = 'all'
  let transpose = 0
  let bpm = 70
  let volume = .8
  let patternIndex = 0
  let profile = 1
  let dots = true
  let phase = 'free'
  let selected = false
  let step = 0
  let audio = new AbortController()
  let motion = 0
  let highlightTimer = 0
  let displayed = ''
  let renderKeys = new Map()
  const keys = () => register === 'high' ? PIANO_KEYS_HIGH : PIANO_KEYS_LOW
  const patterns = () => (register === 'high' ? WARMUP_PATTERNS_HIGH : WARMUP_PATTERNS_LOW)
    .filter(sequence => count === 'all' || sequence.length === Number(count))
  const sequence = () => patterns()[patternIndex]
  const pitch = frequency => frequency * 2 ** (transpose / 12)

  const status = el('div', { role:'status' })
  const readout = el('strong')
  const board = el('div', {className:'piano-bank',role:'group','aria-label':'Клавиши пианино'})
  const exercise = el('div', {className:'piano-exercise'})
  const rack = el('div', {className:'sound-rack',hidden:true})
  const help = el('p', {className:'console-help',hidden:true}, 'Коснитесь ручки или проведите по ней вверх и вниз. Золотые точки отмечают ноты для выбранного голоса. Нажмите «Распевка», послушайте и повторите на клавишах. В пульте можно изменить темп и высоту.')
  const tempo = el('span')
  const meter = el('canvas', {width:160,height:48,'aria-hidden':'true'})
  const lcd = el('div', {className:'key-screen'}, readout, tempo, status, meter)
  let frame
  const bins = new Uint8Array(256)
  function drawMeter() {
    if (!meter.offsetWidth) { frame = 0; return }
    const analyser = getAudioAnalyser()
    const ctx = meter.getContext('2d')
    if (analyser && ctx) {
      analyser.getByteFrequencyData(bins)
      ctx.clearRect(0,0,160,48)
      ctx.fillStyle = '#e9b869'
      for (let i=0;i<32;i++) {
        const height = Math.round(Math.max(...bins.subarray(i*4,i*4+4)) / 255 * 46)
        ctx.fillRect(i*5,48-height,3,height)
      }
    }
    frame = requestAnimationFrame(drawMeter)
  }
  function dial(label, max, initial, format, change) {
    const indicator = el('span')
    const value = el('output')
    const knob = button('', () => {}, 'console-dial')
    knob.setAttribute('role','slider')
    knob.setAttribute('aria-label',label)
    knob.setAttribute('aria-valuemin','0')
    knob.setAttribute('aria-valuemax',max)
    knob.append(indicator, label, value)
    let current, drag
    function set(n, notify = true) {
      current = Math.min(max,Math.max(0,Math.round(n)))
      value.textContent = format(current)
      knob.setAttribute('aria-valuenow',current)
      knob.setAttribute('aria-valuetext',value.textContent)
      indicator.style.setProperty('--angle', -140 + current/max*280 + 'deg')
      if (notify) change(current)
    }
    knob.onpointerdown = e => {
      knob.setPointerCapture(e.pointerId)
      drag = { y:e.clientY, value:current, moved:false }
    }
    knob.onpointermove = e => {
      if (!drag || !knob.hasPointerCapture(e.pointerId)) return
      const dy = drag.y - e.clientY
      if (Math.abs(dy) > 3) drag.moved = true
      const n = Math.round(drag.value + dy * max / 105)
      if (drag.moved && n !== current) set(n)
    }
    knob.onclick = e => { if (!e.detail || !drag?.moved) set(current === max ? 0 : current + (max === 100 ? 5 : 1)) }
    knob.onkeydown = e => {
      const next = { ArrowUp:current+1,ArrowRight:current+1,ArrowDown:current-1,ArrowLeft:current-1,Home:0,End:max }[e.key]
      if (next != null) { e.preventDefault(); set(next) }
    }
    set(initial,false)
    return { knob, set }
  }
  let voiceChoice, instrumentChoice
  const voice = dial('Голос',5,profile,n=>['Сопрано','Меццо','Альт','Тенор','Баритон','Бас'][n],n=>{
    profile = n
    voiceChoice.value = n
    changeRegister(n < 3 ? 'high' : 'low')
  })
  const loudness = dial('Громк.',100,80,n=>n+'%',n=>{ volume=n/100 })
  const tone = dial('Тембр',INSTRUMENTS.length-1,0,n=>INSTRUMENTS[n].shortLabel,n=>{
    instrument = INSTRUMENTS[n].id
    instrumentChoice.value = n
    stopPlayback()
  })
  const octave = button('',()=>changeRegister(register === 'high' ? 'low' : 'high'),'console-switch')
  octave.title = 'Переключить регистр'
  function changeRegister(next) {
    register = next
    patternIndex = 0
    selected = false
    replay.hidden = true
    stopPlayback()
    paintSelection()
    renderKeyboard()
  }
  function refreshDisplay() {
    tempo.textContent = bpm + ' BPM'
    readout.textContent = profiles[profile].name + (transpose ? ' · ' + (transpose>0?'+':'') + transpose : '')
    octave.replaceChildren('Октава',el('strong',{},register === 'high' ? 'c1–c2' : 'F–a'))
  }
  const play = button('▶ Распевка', () => {
    if (phase !== 'free') return stopPlayback()
    if (!selected) chooseAnother()
    startDemo()
  }, 'console-switch')
  const replay = button(icon('reset'), startDemo, 'console-switch')
  replay.setAttribute('aria-label','Повторить распевку')
  replay.title = 'Повторить распевку'
  replay.hidden = true
  const playGroup = el('div', {className:'play-group'}, play, replay)
  const settings = button('Пульт', () => {
    rack.hidden = !rack.hidden
    settings.setAttribute('aria-expanded',String(!rack.hidden))
    if (!rack.hidden) rack.scrollIntoView({block:'nearest'})
  }, 'console-switch')
  const guide = button(icon('help'), () => {help.hidden = !help.hidden; guide.setAttribute('aria-expanded',String(!help.hidden))}, 'console-switch')
  guide.setAttribute('aria-label','Как играть')
  const dialog = root.closest('dialog')
  const expand = button(icon('expand'),()=> {
    const on = dialog.classList.toggle('wide-keys')
    expand.setAttribute('aria-pressed',String(on))
    expand.setAttribute('aria-label',on?'Свернуть':'Развернуть')
  },'console-switch')
  expand.setAttribute('aria-label','Развернуть')
  const random = button('Другая распевка', () => {
    chooseAnother()
    startDemo()
  })
  function chooseAnother() {
    stopPlayback()
    const size = patterns().length
    patternIndex = (patternIndex + 1 + Math.floor(Math.random() * (size - 1))) % size
    paintSelection()
    renderKeyboard()
  }
  function renderRack() {
    const marker = button('Метки нот',()=>{
      dots = !dots
      marker.setAttribute('aria-pressed',String(dots))
      updateKeys()
    })
    marker.setAttribute('aria-pressed',String(dots))
    const voices = selectField('Голос',profiles.map((item,i)=>[i,item.name]),profile,n=>voice.set(+n))
    const timbres = selectField('Тембр',INSTRUMENTS.map((item,i)=>[i,item.shortLabel]),INSTRUMENTS.findIndex(item=>item.id===instrument),n=>tone.set(+n))
    voiceChoice = voices.querySelector('select')
    instrumentChoice = timbres.querySelector('select')
    rack.replaceChildren(el('div', { className: 'control-grid' }, voices, timbres, exercise,
      selectField('Длина распевки', [['all', 'Все'], ['5', '5 нот'], ['7', '7 нот']], count, value => {
        stopPlayback()
        selected = false
        replay.hidden = true
        count = value
        patternIndex = 0
        paintSelection()
      }),
      slider('Темп', 48, 125, 1, bpm, value => { bpm = value; stopPlayback() }, ' BPM'),
      slider('Сдвиг высоты', -12, 12, 1, transpose, value => { transpose = value; stopPlayback() }, ' ст.')),
      el('div',{className:'switch-row'},random,marker,button('Сбросить',()=>{
        count='all'
        dots=true
        transpose=patternIndex=0
        bpm=70
        loudness.set(80)
        tone.set(0)
        voice.set(1)
        renderRack()
      })))
  }
  renderRack()
  root.replaceChildren(el('div',{className:'key-console'}, help,
    el('div',{className:'console-bar'},
      el('div',{className:'knobs'},voice.knob,loudness.knob,octave),
      lcd, el('div',{className:'knobs'},tone.knob,playGroup,settings,guide,expand)), rack, board))
  stopPlayback()
  paintSelection()
  renderKeyboard()
  const meterObserver = new ResizeObserver(() => { if (!frame) drawMeter() })
  meterObserver.observe(meter)

  function paintSelection() {
    exercise.replaceChildren(selectField('Распевка', patterns().map((pattern, index) => {
      const first = byNote(pattern[0])
      return [index, (index + 1) + ' · ' + first.labelRu + ' · ' + pattern.length + ' нот']
    }), patternIndex, value => {
      stopPlayback()
      patternIndex = Number(value)
      selected = true
      replay.hidden = true
    }))
  }

  function byNote(name) { return keys().find(key => key.note === name) }

  function renderKeyboard() {
    const whites = keys().filter(key => !key.isBlack)
    board.style.setProperty('--keys', whites.length)
    board.replaceChildren()
    renderKeys = new Map()
    let offset = 0
    for (const key of keys()) {
      const pianoKey = button(key.labelRu, e => { if (!e.detail) playNote(key) }, key.isBlack ? 'piano-black' : 'piano-white')
      pianoKey.onpointerdown = e => { if (e.button === 0) playNote(key) }
      pianoKey.append(el('small',{},key.sciLabel))
      pianoKey.setAttribute('aria-label', key.labelRu + ' (' + key.note + ')')
      if (key.isBlack) pianoKey.style.setProperty('--offset',offset)
      else offset++
      board.append(pianoKey)
      renderKeys.set(key.note,pianoKey)
    }
    updateKeys()
  }

  function updateKeys() {
    const expected = phase === 'practice' ? sequence()[step] : ''
    for (const [name, element] of renderKeys) {
      element.toggleAttribute('data-dot', dots && profiles[profile].notes.includes(name))
      element.toggleAttribute('data-lit', name === displayed)
      element.toggleAttribute('data-next', name === expected)
    }
  }

  function showKey(key) {
    displayed = key.note
    readout.textContent = noteName(pitch(key.freq)).label + ' · ' + Math.round(pitch(key.freq)) + ' Гц'
    updateKeys()
  }

  function stopPlayback(message = 'Нажмите клавишу или «Распевка»') {
    audio.abort()
    audio = new AbortController()
    cancelAnimationFrame(motion)
    clearTimeout(highlightTimer)
    phase = 'free'
    step = 0
    displayed = ''
    refreshDisplay()
    play.textContent = '▶ Распевка'
    status.textContent = message
    updateKeys()
  }

  function playNote(key) {
    if (phase === 'demo') stopPlayback('Свободная игра. Выберите ноту.')
    showKey(key)
    void playInstrumentSample(pitch(key.freq), instrument, 1.15, volume, audio.signal).catch(() => {
      status.textContent = 'Звук недоступен. Проверьте настройки браузера.'
    })
    clearTimeout(highlightTimer)
    highlightTimer = setTimeout(() => { displayed = ''; updateKeys() }, 270)
    if (phase !== 'practice') return
    if (key.note !== sequence()[step]) {
      status.textContent = 'Нажмите подсвеченную ноту'
      return
    }
    step++
    if (step === sequence().length) {
      phase = 'free'
      play.textContent = '▶ Распевка'
      status.textContent = 'Готово! Сыграйте ещё раз.'
    } else {
      status.textContent = step + ' / ' + sequence().length + ' нот'
    }
    updateKeys()
  }

  async function startDemo() {
    stopPlayback('Готовим распевку…')
    selected = false
    replay.hidden = false
    if (!rack.hidden) settings.click()
    const signal = audio.signal
    try {
      const context = getSharedAudioContext()
      phase = 'demo'
      play.textContent = '■ Стоп'
      const seconds = 60 / bpm
      const events = sequence().map((name, index) => ({
        freq: pitch(byNote(name).freq),
        startSec: index * seconds,
        durationSec: seconds * .82,
      }))
      const { audioStartTime } = await scheduleSongPlayback(events, instrument, .11, volume, signal)
      if (signal.aborted) return
      status.textContent = 'Слушайте распевку.'
      let lastStep = -1
      function draw() {
        const index = Math.floor((context.currentTime - audioStartTime) / seconds)
        if (index >= events.length) {
          phase = 'practice'
          displayed = ''
          status.textContent = 'Повторите по подсветке'
          updateKeys()
          return
        }
        if (index >= 0 && index !== lastStep) {
          lastStep = index
          const key = byNote(sequence()[index])
          showKey(key)
        }
        motion = requestAnimationFrame(draw)
      }
      draw()
    } catch {
      if (!signal.aborted) stopPlayback('Распевка недоступна. Попробуйте запустить её снова.')
    }
  }

  const hide = () => { if (document.hidden) stopPlayback() }
  const exit = () => stopPlayback()
  document.addEventListener('visibilitychange', hide)
  window.addEventListener('pagehide', exit)
  return () => {
    audio.abort()
    clearTimeout(highlightTimer)
    cancelAnimationFrame(motion)
    meterObserver.disconnect()
    cancelAnimationFrame(frame)
    dialog.classList.remove('wide-keys')
    document.removeEventListener('visibilitychange', hide)
    window.removeEventListener('pagehide', exit)
  }
}
