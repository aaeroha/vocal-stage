import { icon } from '../../icons.js'
import { button, el, selectField, slider } from '../../dom.js'
import { mountAnatomyScene } from './scene.js'
import { AcousticSynth } from './AcousticSynth.js'
import { textToRussianPhonemeFrames } from './russianPhonetics.js'
import {
  ANATOMY_STRUCTURES, ANATOMY_GROUPS, LAYER_CONTROLS, VIEW_MODE_OPTIONS,
  INITIAL_VOICE_ANATOMY_STATE, PEDAGOGY_PRESETS, VOWEL_TARGETS, CONSONANT_TARGETS,
  SPEAK_SAMPLE_PHRASES, computeAnatomyMetrics, computeDynamicFormants, mapFormantsToArticulation,
} from './constants.js'

const cameras = [['general', 'Общий'], ['larynx', 'Гортань'], ['profile', 'Профиль'], ['top', 'Сверху']]
const tabs = [
  ['modes', 'Режимы'], ['folds', 'Связки'], ['larynx', 'Гортань'], ['mouth', 'Гласные'],
  ['speech', 'Речь'], ['anatomy', 'Анатомия'], ['layers', 'Слои'],
]

export function mount(root) {
  const synth = new AcousticSynth()
  let state = structuredClone(INITIAL_VOICE_ANATOMY_STATE)
  let scene, pinned, hovered, panelName = 'modes', speaking = false
  let consonantTimer = 0
  let redrawFigures = () => {}
  let disposed = false

  const canvasHost = el('div', { className: 'anatomy-canvas' })
  const load = el('p', { className: 'anatomy-load', role: 'status' }, 'Загружаем 3D-модель…')
  const calloutTitle = el('h3')
  const calloutText = el('p')
  const clearSelection = button('×', () => { selectStructure(null); modelFocus() })
  clearSelection.setAttribute('aria-label', 'Закрыть описание структуры')
  const callout = el('div', { className: 'anatomy-callout', hidden: true }, calloutTitle, calloutText, clearSelection)
  const viewport = el('div', { className: 'anatomy-viewport' }, canvasHost, load, callout)
  viewport.insertAdjacentHTML('beforeend', '<svg class="anatomy-leader" data-leader aria-hidden="true"><path data-leader-glow stroke-width="4" opacity=".22"/><path data-leader-path/><circle data-leader-outer r="8"/><circle data-leader-inner r="3.8"/></svg>')
  const panel = el('div', { className: 'anatomy-tab-panel' })
  const tabBar = el('div', { className: 'anatomy-tabs', role: 'group', 'aria-label': 'Управление анатомией' })
  const status = el('p', { className: 'instrument-status' })
  const cut = button('Разрез', () => {
    update({ layers: { ...state.layers, cutaway: !state.layers.cutaway } })
    if (panelName === 'layers') renderPanel()
  })
  const sound = button('Звук', () => toggleSound())
  const pip = button('Связки крупно', () => showPanel('pip'))
  const spectrum = button('Спектр', () => showPanel('spectrum'))
  const reset = button('Сброс', resetState)
  const dialog = root.closest('dialog')
  const fullscreen = button('Развернуть', () => {
    const expanded = dialog.classList.toggle('anatomy-expanded')
    fullscreen.title = expanded ? 'Свернуть' : 'Развернуть'
    fullscreen.setAttribute('aria-label', fullscreen.title)
    fullscreen.setAttribute('aria-pressed', String(expanded))
  })
  function mark(control, symbol) {
    control.title = control.textContent
    control.setAttribute('aria-label', control.title)
    control.className = 'model-action'
    control.replaceChildren(icon(symbol))
    return control
  }
  const shortcuts = new Map()
  function shortcut(name, title, symbol) {
    const control = mark(button(title, () => showPanel(panelName === name ? 'modes' : name)), symbol)
    shortcuts.set(name, control)
    return control
  }
  const viewButtons = el('div', {className:'model-top'}, shortcut('help','Как пользоваться','help'),
    shortcut('anatomy','Анатомия','layers'), mark(cut,'cut'), mark(sound,'mute'), mark(fullscreen,'expand'))
  const tools = el('div', {className:'model-side'}, shortcut('layers','Слои','layers'),
    shortcut('camera','Ракурс и режим модели','eye'), shortcut('voice','Модель голоса и громкость','voice'),
    mark(pip,'wave'), mark(spectrum,'spectrum'), mark(reset,'reset'))
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let lastFolds = 0
  const mini = el('canvas', { width: 184, height: 118 })
  const monitor = button('', () => {
    mini.hidden = !mini.hidden
    monitor.setAttribute('aria-expanded', String(!mini.hidden))
  }, 'fold-monitor')
  monitor.append('Связки сверху', mini)
  monitor.setAttribute('aria-expanded', 'true')
  viewport.append(viewButtons, tools, monitor)
  const quickVowels = VOWEL_TARGETS.slice(0,6)
  const vowels = el('div', { className:'model-vowels', role:'group', 'aria-label':'Выберите гласный' },
    ...quickVowels.map(item => button(item.shortLabel, () => {
      selectVowel(item.id)
      if (panelName === 'mouth') renderPanel()
    })))
  const controls = el('div', { className: 'anatomy-controls' }, vowels, tabBar, panel, status,
    el('small', { className: 'anatomy-license' }, '3D-модель: BodyParts3D © DBCLS · CC BY-SA 2.1 JP'))
  root.append(el('div', { className: 'anatomy-workbench' }, viewport, controls))
  for (const [id, label] of tabs.slice(0,5)) {
    const tab = button(label, () => showPanel(id))
    tab.dataset.panel = id
    tabBar.append(tab)
  }

  function modelFocus() {
    shortcuts.get('anatomy').focus({ preventScroll: true })
  }

  function setCallout() {
    const structure = ANATOMY_STRUCTURES.find(item => item.id === (pinned ?? hovered))
    callout.hidden = !structure
    clearSelection.hidden = !pinned
    if (!structure) return
    calloutTitle.textContent = structure.label
    calloutText.textContent = structure.description
  }

  function selectStructure(id, toggle = true) {
    pinned = toggle && pinned === id ? null : id
    hovered = null
    if (!scene && pinned) {
      panel.querySelector('.anatomy-inline-description')?.remove()
      const item = ANATOMY_STRUCTURES.find(structure => structure.id === pinned)
      if (item) panel.prepend(el('p', { className: 'anatomy-inline-description' }, item.label + ' · ' + item.description))
    }
    setCallout()
    scene?.update(state, pinned)
  }

  function update(patch = {}, snap = false) {
    state = { ...state, ...patch }
    if (!speaking && state.soundOn) synth.startContinuous(state)
    else if (!state.soundOn && !speaking) synth.stopContinuous()
    scene?.update(state, pinned, snap)
    cut.setAttribute('aria-pressed', String(state.layers.cutaway))
    if (sound.getAttribute('aria-pressed') !== String(state.soundOn)) {
      sound.setAttribute('aria-pressed', String(state.soundOn))
      sound.replaceChildren(icon(state.soundOn ? 'sound' : 'mute'))
    }
    drawFolds(mini, state)
    quickVowels.forEach((vowel, index) => vowels.children[index].setAttribute('aria-pressed', String(state.activeVowelId === vowel.id)))
    const { noteLabel, mechanismLabel, twangScore, loadScore } = computeAnatomyMetrics(state)
    status.textContent = noteLabel + ' · ' + mechanismLabel + ' · звонкость ' + twangScore + '/100 · нагрузка ' + loadScore + '/100 (симуляция)'
    redrawFigures()
  }

  function resetState() {
    stopSpeech()
    clearTimeout(consonantTimer)
    selectStructure(null)
    state = structuredClone(INITIAL_VOICE_ANATOMY_STATE)
    update({}, true)
    showPanel('modes')
  }

  function toggleSound() {
    stopSpeech()
    update({ soundOn: !state.soundOn })
  }

  function showPanel(name) {
    if (panelName === 'speech' && name !== 'speech' && speaking) {
      stopSpeech()
      update({ consonantPhase: 0 })
    }
    panelName = name
    for (const [id, control] of shortcuts) control.setAttribute('aria-pressed', String(id === name))
    panel.scrollTop = 0
    for (const tab of tabBar.children) tab.setAttribute('aria-pressed', String(tab.dataset.panel === name))
    spectrum.setAttribute('aria-pressed', String(name === 'spectrum'))
    pip.setAttribute('aria-pressed', String(name === 'pip'))
    renderPanel()
  }

  function renderPanel() {
    redrawFigures = () => {}
    panel.replaceChildren()
    const value = (key, label, min, max, step = 1, unit = '') =>
      slider(label, min, max, step, state[key], next => update({ [key]: next }), unit)
    const grid = (...children) => el('div', { className: 'control-grid' }, ...children)
    if (panelName === 'modes') {
      const description = el('p', { className: 'preset-text' })
      const choices = el('div', {className:'model-presets'})
      function highlight() {
        PEDAGOGY_PRESETS.forEach((preset, index) => {
          const active = state.activePresetId === preset.id
          choices.children[index].setAttribute('aria-pressed', String(active))
          if (active) description.textContent = preset.description
        })
      }
      for (const preset of PEDAGOGY_PRESETS) choices.append(button(preset.label, () => {
        update({ ...preset.patch, activePresetId: preset.id })
        highlight()
      }))
      panel.append(choices, description)
      highlight()
    }
    if (panelName === 'camera') {
      panel.append(selectField('Режим модели', VIEW_MODE_OPTIONS.map(item => [item.id, item.label]), state.viewMode, viewMode => update({ viewMode })),
        selectField('Ракурс', cameras, state.cameraFocus, cameraFocus => update({ cameraFocus }, true)))
    }
    if (panelName === 'voice') {
      panel.append(selectField('Модель голоса', [['man','Мужская'],['woman','Женская'],['child','Детская']], state.voiceType, voiceType => {
        update({ voiceType, pitchHz: { man: 110, woman: 220, child: 330 }[voiceType] })
      }), value('volume', 'Громкость', 0, 1, .05))
    }
    if (panelName === 'folds' || panelName === 'pip') {
      if (panelName === 'pip') {
        const diagram = el('canvas', { width: 360, height: 118, className: 'anatomy-figure', role: 'img', 'aria-label': 'Схема голосовых складок' })
        panel.append(diagram, button('Ракурс сверху', () => update({ cameraFocus: state.cameraFocus === 'top' ? 'general' : 'top' }, true)))
        redrawFigures = opening => drawFolds(diagram, state, opening)
        redrawFigures()
      }
      panel.append(grid(
        selectField('Состояние складок', [['vibrating','Вибрация'],['open','Вдох'],['closed','Смычка']], state.glottis, glottis => update({ glottis })),
        selectField('Стробоскоп', [['off','Выключен'],['slow','Медленно'],['fast','Быстро']], state.stroboRate, stroboRate => update({ stroboRate })),
        value('pitchHz', 'Высота', 65, 660, 1, ' Гц'), value('subglotticPressure', 'Подскладочное давление', 0, 24),
        value('foldClosure', 'Смыкание', 0, 100, 1, '%'), value('foldThickness', 'Толщина складок', 0, 100, 1, '%'),
        value('breathiness', 'Придыхание', 0, 1, .01), value('vibratoDepth', 'Вибрато', 0, 100)))
    }
    if (panelName === 'larynx') {
      panel.append(grid(value('larynxHeight', 'Высота гортани', -10, 10), value('twang', 'Тванг', 0, 100, 1, '%'),
        value('falseFolds', 'Ложные складки', 0, 100, 1, '%'), value('pharynxWidth', 'Ширина глотки', 0, 100, 1, '%')))
    }
    if (panelName === 'mouth') {
      panel.append(grid(selectField('Гласный', VOWEL_TARGETS.map(item => [item.id, item.symbol]), state.activeVowelId, selectVowel),
        value('jawOpen', 'Челюсть', 0, 1, .01), value('lipRound', 'Округление губ', -.6, 1, .01),
        value('velumLowered', 'Мягкое нёбо', 0, 1, .01)))
      const chart = el('canvas', { width: 360, height: 150, className: 'anatomy-figure', role: 'img', 'aria-label': 'Диаграмма гласных F1–F2' })
      chart.addEventListener('pointerdown', event => {
        chart.setPointerCapture(event.pointerId)
        moveFormants(event)
      })
      chart.addEventListener('pointermove', event => {
        if (chart.hasPointerCapture(event.pointerId)) moveFormants(event)
      })
      function moveFormants(event) {
        const rect = chart.getBoundingClientRect()
        const clamp = value => Math.max(0, Math.min(1, value))
        const f1 = Math.round(225 + clamp((event.clientY - rect.top) / rect.height) * 615)
        const f2 = Math.round(2440 - clamp((event.clientX - rect.left) / rect.width) * 1850)
        update({ vowelF1: f1, vowelF2: f2, ...mapFormantsToArticulation(f1, f2) })
      }
      chart.style.touchAction = 'none'
      panel.append(chart, grid(
        slider('F1', 225, 840, 1, state.vowelF1, f1 => update({ vowelF1: f1, ...mapFormantsToArticulation(f1, state.vowelF2) }), ' Гц'),
        slider('F2', 590, 2440, 1, state.vowelF2, f2 => update({ vowelF2: f2, ...mapFormantsToArticulation(state.vowelF1, f2) }), ' Гц')))
      redrawFigures = () => drawVowels(chart, state)
      redrawFigures()
    }
    if (panelName === 'speech') {
      const field = el('input', { value: SPEAK_SAMPLE_PHRASES[0], maxLength: 100 })
      const spokenLabel = el('p', { className: 'meta-text' })
      const speak = button('Озвучить', () => {
        if (speaking) {
          stopSpeech()
          speak.textContent = 'Озвучить'
          spokenLabel.textContent = ''
          return
        }
        const tempo = speed.querySelector('select').value
        const frames = textToRussianPhonemeFrames(field.value.trim(), tempo)
        if (!frames.length) { spokenLabel.textContent = 'Введите короткую фразу на русском.'; return }
        speaking = true
        synth.stopContinuous()
        speak.textContent = 'Остановить'
        synth.speakSequence(frames, state.pitchHz, state.voiceType, state.volume, tempo, (_, frame) => {
          if (!frame) {
            speaking = false
            speak.textContent = 'Озвучить'
            spokenLabel.textContent = ''
            update({ consonantPhase: 0, glottis: 'vibrating' })
            return
          }
          spokenLabel.textContent = frame.ipa
          update({
            vowelF1: frame.f1, vowelF2: frame.f2, vowelF3: frame.f3, tongueX: frame.tongueX,
            tongueY: frame.tongueY, jawOpen: frame.jawOpen, lipRound: frame.lipRound,
            velumLowered: frame.velumLowered, consonantPhase: frame.closure === 'lips' ? 1 : frame.closure === 'none' ? 0 : .55,
            glottis: frame.voiced ? 'vibrating' : 'open',
          })
        })
      })
      const speed = selectField('Темп речи', [['slow','Медленно'],['normal','Обычно'],['fast','Быстро']], 'normal', () => {})
      panel.append(el('label', { className: 'control-field' }, 'Фраза', field), grid(speed,
        selectField('Пример фразы', SPEAK_SAMPLE_PHRASES.map(item => [item, item]), field.value, text => { field.value = text })), speak, spokenLabel,
        el('div', { className: 'switch-row' }, ...CONSONANT_TARGETS.map(item => button(item.symbol, () => playConsonant(item)))))
    }
    if (panelName === 'anatomy') {
      const group = el('div', { className: 'dialog-stack' })
      for (const { id, title } of ANATOMY_GROUPS) {
        const items = ANATOMY_STRUCTURES.filter(item => item.group === id)
        if (!items.length) continue
        const details = el('details', {}, el('summary', {}, title))
        const buttons = el('div', { className: 'switch-row' }, ...items.map(item => button(item.label, () => {
          const layers = item.visibleLayers ?? [item.layer]
          if (!layers.some(layer => state.layers[layer])) update({ layers: { ...state.layers, [layers[0]]: true } })
          selectStructure(item.id)
        })))
        details.append(buttons)
        group.append(details)
      }
      panel.append(group)
    }
    if (panelName === 'layers') {
      panel.append(...LAYER_CONTROLS.map(item => {
        const input = el('input', { type: 'checkbox', checked: state.layers[item.key], onchange: event => {
          update({ layers: { ...state.layers, [item.key]: event.target.checked } })
        }})
        return el('label', { className: 'anatomy-layer' }, input, item.label)
      }))
    }
    if (panelName === 'spectrum') {
      const chart = el('canvas', { width: 360, height: 138, className: 'anatomy-figure', role: 'img', 'aria-label': 'Спектр тракта F1–F4' })
      const values = el('p', { className: 'meta-text' })
      panel.append(el('h3', {}, 'Спектр тракта'), chart, values)
      redrawFigures = () => {
        const { f1, f2, f3, f4 } = computeDynamicFormants(state)
        drawSpectrum(chart, [f1, f2, f3, f4])
        values.textContent = 'Гц · F1 ' + f1 + ' · F2 ' + f2 + ' · F3 ' + f3 + ' · F4 ' + f4
      }
      redrawFigures()
    }
    if (panelName === 'help') {
      panel.append(el('h3', {}, 'Управление моделью'),
        el('p', {}, 'Поверните модель одним пальцем и приблизьте её двумя. Нажмите на структуру для описания или найдите её по кнопке слева вверху рядом со знаком вопроса.'),
        el('p', {}, 'Ножницы включают разрез, динамик — звук. Выберите гласную и попробуйте разные режимы.'),
        ...[...shortcuts.values(), pip, spectrum, reset].slice(1).map(control =>
          el('div', {className:'tool-legend'}, control.firstChild.cloneNode(true), control.title)),
        el('p', {}, 'Движение связок показано в замедлении. Все показатели относятся к учебной модели.'))
    }
  }

  function selectVowel(id) {
    const vowel = VOWEL_TARGETS.find(item => item.id === id)
    if (!vowel) return
    update({
      activeVowelId: id, vowelF1: vowel.f1, vowelF2: vowel.f2, vowelF3: vowel.f3,
      tongueX: vowel.tongueX, tongueY: vowel.tongueY, lipRound: vowel.lipRound, jawOpen: vowel.jawOpen,
      velumLowered: .04, consonantPhase: 0,
    })
  }

  function playConsonant(item) {
    stopSpeech()
    clearTimeout(consonantTimer)
    const vowel = VOWEL_TARGETS.find(vowel => vowel.id === state.activeVowelId) ?? VOWEL_TARGETS[0]
    update({
      activeConsonantId: item.id, tongueX: item.tongueX, tongueY: item.tongueY,
      velumLowered: item.nasal ? .94 : .04, consonantPhase: item.lipClose ? 1 : .6,
      glottis: item.voiced ? 'vibrating' : 'open',
    })
    synth.playConsonantSyllable(item, vowel, state.pitchHz, state.voiceType, state.volume)
    consonantTimer = setTimeout(() => {
      selectVowel(vowel.id)
      update({ glottis: 'vibrating' })
    }, 185)
  }

  function stopSpeech() {
    synth.stopSpeechSequence()
    speaking = false
  }

  function silence() {
    clearTimeout(consonantTimer)
    stopSpeech()
    synth.suspendForBackground()
    update({ soundOn: false, consonantPhase: 0 })
    if (panelName === 'speech') renderPanel()
  }

  function animateFolds(now, opening) {
    if (still.matches || now - lastFolds < 40 || disposed) return
    lastFolds = now
    const gap = Math.min(30, opening * 810)
    if (!mini.hidden) drawFolds(mini, state, gap)
    if (panelName === 'pip') redrawFigures(gap)
  }

  function unavailable(error) {
    if (disposed) return
    console.warn('Anatomy model unavailable', error)
    scene?.dispose()
    scene = null
    canvasHost.hidden = true
    monitor.hidden = true
    controls.prepend(viewButtons,tools)
    controls.classList.add('without-model')
    load.hidden = true
    const path = el('p', {}, 'Лёгкие и диафрагма → трахея → голосовые складки → глотка → рот и нос.')
    const [, label] = tabs.find(tab => tab[0] === 'anatomy')
    viewport.append(el('div', { className: 'anatomy-fallback dialog-stack' }, el('h3', {}, 'Схема голосового тракта'), path,
      button('Открыть список «' + label + '»', () => { showPanel('anatomy'); modelFocus() })))
    showPanel('anatomy')
  }

  showPanel('modes')
  update()
  try {
    scene = mountAnatomyScene(canvasHost, {
      state, callout, onFoldGap: animateFolds,
      onReady: () => { load.hidden = true },
      onProgress: progress => { load.textContent = 'Загружаем 3D-модель · ' + progress + '%' },
      onError: unavailable,
      onHover: id => { hovered = id; setCallout() },
      onSelect: id => selectStructure(id),
    })
  } catch (error) {
    unavailable(error)
  }
  const visibility = () => { if (document.hidden) silence() }
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pagehide', silence)
  return () => {
    disposed = true
    clearTimeout(consonantTimer)
    document.removeEventListener('visibilitychange', visibility)
    window.removeEventListener('pagehide', silence)
    scene?.dispose()
    synth.dispose()
    dialog.classList.remove('anatomy-expanded')
  }
}

function drawSpectrum(canvas, formants) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width, height } = canvas
  ctx.clearRect(0, 0, width, height)
  const value = (x, center, spread) => Math.exp(-(((x - center) / spread) ** 2))
  ctx.beginPath()
  for (let x = 0; x < width; x++) {
    const frequency = x / width * 4500
    const heightScale = formants.reduce((sum, peak, i) => sum + value(frequency, peak, 105 + i * 36) * (.78 - i * .12), 0)
    ctx.lineTo(x, height - 23 - heightScale * 92)
  }
  ctx.strokeStyle = '#e8c498'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.font = '12px Manrope'
  formants.forEach((f, index) => {
    const x = f / 4500 * width
    ctx.strokeStyle = '#e8c4985e'
    ctx.beginPath()
    ctx.moveTo(x, 12)
    ctx.lineTo(x, height - 22)
    ctx.stroke()
    ctx.fillStyle = '#fff6e8'
    ctx.fillText('F' + (index + 1), Math.min(width - 18, x + 3), height - 6)
  })
}

function drawVowels(canvas, state) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width, height } = canvas
  const position = (f1, f2) => [(2440 - f2) / 1850 * width, (f1 - 225) / 615 * height]
  ctx.clearRect(0, 0, width, height)
  ctx.font = '13px Manrope'
  for (const vowel of VOWEL_TARGETS) {
    const [x, y] = position(vowel.f1, vowel.f2)
    ctx.fillStyle = '#dbc6ab'
    ctx.fillText(vowel.symbol, Math.max(6, Math.min(width - 43, x)), Math.max(14, Math.min(height - 6, y)))
  }
  const [x, y] = position(state.vowelF1, state.vowelF2)
  ctx.beginPath()
  ctx.arc(Math.max(5, Math.min(width - 5, x)), Math.max(5, Math.min(height - 5, y)), 5, 0, Math.PI * 2)
  ctx.fillStyle = '#e8c498'
  ctx.fill()
}

function drawFolds(canvas, state, opening) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width, height } = canvas
  const closed = state.glottis === 'closed'
  const open = state.glottis === 'open'
  const gap = closed ? 1 : opening ?? (open ? 29 : Math.max(3, 25 - state.foldClosure * .2))
  ctx.clearRect(0, 0, width, height)
  ctx.save()
  ctx.translate(width / 2, height / 2)
  ctx.scale(.69, .97)
  ctx.translate(-width / 2, -height / 2)
  ctx.beginPath()
  ctx.ellipse(width/2, height/2, 67, 57, 0, 0, Math.PI*2)
  ctx.fillStyle = '#150b0b'
  ctx.strokeStyle = '#cc8573'
  ctx.lineWidth = 3
  ctx.fill()
  ctx.stroke()
  const tissue = ctx.createLinearGradient(0,12,0,height-10)
  tissue.addColorStop(0,'#efc29c')
  tissue.addColorStop(.55,'#fff0d6')
  tissue.addColorStop(1,'#c67575')
  ctx.fillStyle = tissue
  for (const side of [-1, 1]) {
    const center = width / 2
    ctx.beginPath()
    ctx.moveTo(center + side * gap, 14)
    ctx.bezierCurveTo(center + side * (55 + gap), 14, center + side * 72, height - 12, center + side * gap, height - 12)
    ctx.bezierCurveTo(center + side * (gap + state.foldThickness * .12), height * .7,
      center + side * (gap + state.foldThickness * .12), height * .3, center + side * gap, 14)
    ctx.fill()
  }
  ctx.restore()
}
