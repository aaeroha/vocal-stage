import { button, el, selectField } from '../dom.js'
import { VOICE_TEST_CONTENT } from './test-data.js'
import { compileSongScore } from './score.js'
import { createPitchDetector, noteName, summarizePitch } from './pitch.js'
import { profiles } from './profiles.js'
import { noteToFreq, getSharedAudioContext, scheduleSongPlayback } from './sampler.js'

export function mount(root, { openBooking }) {
  const { songs, randomPhrases } = VOICE_TEST_CONTENT
  const song = selectField('Песня', songs.map((item, index) => [index, item.title]), 0, updatePrompt)
  const octave = selectField('Октава', [['1', 'Исходная'], ['0.5', 'На октаву ниже']], '1', updatePrompt)
  const options = el('div', { className: 'control-grid' }, song, octave)
  const intro = el('p', {}, 'Какие ноты вам удобно петь? Спойте под пианино или без него. Вы увидите нижнюю и верхнюю ноты и сможете подобрать тональность песни.')
  const headphones = el('p', { className: 'test-tip' }, 'Наденьте наушники, чтобы микрофон не принял пианино за ваш голос.')
  const backing = el('input', { type: 'checkbox', checked: true, onchange() { headphones.hidden = !this.checked } })
  const backingLabel = el('label', { className: 'backing' }, backing, 'Играть мелодию во время пения')
  const prompt = el('p')
  const live = el('p', { className: 'instrument-status', role: 'status' })
  const note = el('strong', { className: 'voice-main-value' }, '—')
  const time = el('span', { className: 'voice-timer' }, '10 с')
  const lyrics = el('div', { className: 'voice-lyrics', hidden: true })
  const result = el('div', { className: 'voice-readout', hidden: true, 'aria-live': 'polite' })
  const readout = el('div', { className: 'voice-readout', hidden: true }, note, time)
  const modes = el('div', { className: 'switch-row', 'aria-label': 'Задание' })
  const setup = el('div', { className: 'dialog-stack' }, intro, modes, options, prompt)
  let mode = 'phrase'
  let phrase = 0
  let session = null
  let preview = null
  let disposed = false

  const phraseMode = button('Распевка', () => selectMode('phrase'))
  const songMode = button('Песня', () => selectMode('song'))
  modes.append(phraseMode, songMode)
  const nextPhrase = button('Другие слоги', () => {
    phrase = (phrase + 1) % randomPhrases.length
    updatePrompt()
  })
  const listen = button('Послушать мелодию', playPreview)
  const extras = el('div', { className: 'switch-row' }, nextPhrase, listen)
  setup.append(extras, el('div', {}, backingLabel, headphones))
  const start = button('Включить микрофон', startCapture, 'control-button primary-button')
  const finish = button('Показать результат', () => finishCapture(session))
  const retry = button('Повторить', reset)
  const booking = button('Записаться', e => openBooking(e.currentTarget))
  const actions = el('div', { className: 'switch-row' }, start, finish, retry, booking)
  root.replaceChildren(el('div', { className: 'dialog-stack' }, setup, live, readout, lyrics, result, actions))
  updatePrompt()
  setPhase('ready')

  function updatePrompt() {
    stopPreview()
    phraseMode.setAttribute('aria-pressed', String(mode === 'phrase'))
    songMode.setAttribute('aria-pressed', String(mode === 'song'))
    song.hidden = mode !== 'song'
    nextPhrase.hidden = mode !== 'phrase'
    prompt.textContent = mode === 'phrase'
      ? 'Спойте «' + randomPhrases[phrase] + '» дважды по подсветке. Без мелодии можно свободно подняться выше и вернуться вниз.'
      : 'Сначала послушайте мелодию. Если высоко, смените октаву. Затем спойте по подсветке. Темп — ' + songs[song.querySelector('select').value].sections[0].bpm + ' уд/мин.'
  }

  function selectMode(next) {
    mode = next
    live.textContent = ''
    updatePrompt()
  }

  function setPhase(next) {
    setup.hidden = next !== 'ready'
    start.hidden = next !== 'ready'
    finish.hidden = next !== 'measuring'
    retry.hidden = next !== 'done' && next !== 'error'
    booking.hidden = next !== 'done'
    readout.hidden = next !== 'measuring'
    lyrics.hidden = next !== 'measuring'
    result.hidden = next !== 'done'
  }

  function selectedScore() {
    const scale = Number(octave.querySelector('select').value)
    if (mode === 'song') return compileSongScore(songs[song.querySelector('select').value], scale)
    const syllables = randomPhrases[phrase].split('-')
    const notes = ['C4','D4','E4','D4','C4','C4','E4','G4','E4','C4'].map((note, i) => ({
      note, syllable: syllables[i % 5] + (i % 5 === 4 ? '' : '-'),
      duration: i % 5 === 4 ? 1.5 : 1, lineBreak: i === 4,
    }))
    return compileSongScore({ sections: [{ bpm: 72, notes }] }, scale)
  }

  function stopPreview() {
    if (!preview) return
    clearTimeout(preview.timer)
    preview.abort()
    preview = null
    listen.textContent = 'Послушать мелодию'
  }

  async function playPreview() {
    if (preview) { stopPreview(); return }
    const playback = new AbortController()
    preview = playback
    listen.textContent = 'Остановить мелодию'
    try {
      const score = selectedScore()
      getSharedAudioContext()
      await scheduleSongPlayback(score.events, 'piano', .12, .42, playback.signal)
      if (preview !== playback) return
      playback.timer = setTimeout(stopPreview, (score.totalDurationSec + 1) * 1000)
    } catch {
      if (preview === playback) {
        stopPreview()
        live.textContent = 'Мелодия недоступна. Можно измерить диапазон по голосовой фразе.'
      }
    }
  }

  function reset() {
    if (session) stopCapture(session)
    live.textContent = ''
    result.replaceChildren()
    setPhase('ready')
    start.focus()
  }

  function stopCapture(attempt) {
    if (session === attempt) session = null
    clearTimeout(attempt.timer)
    cancelAnimationFrame(attempt.lyricsFrame)
    attempt.stream?.getTracks().forEach(track => track.stop())
    attempt.input?.disconnect()
    attempt.backing.abort()
  }

  function interrupted() {
    stopPreview()
    if (!session) return
    stopCapture(session)
    setPhase('error')
    live.textContent = 'Замер остановлен. Нажмите «Повторить», чтобы начать заново.'
  }

  function finishCapture(attempt) {
    if (!attempt || attempt !== session) return
    stopCapture(attempt)
    const measured = summarizePitch(attempt.readings)
    if (!measured) {
      setPhase('error')
      live.textContent = 'Не удалось измерить диапазон. Попробуйте протянуть несколько звуков чуть дольше в тихом месте.'
      retry.focus()
      return
    }
    const low = noteName(measured.low), high = noteName(measured.high)
    const range = low.label === high.label ? low.label : low.label + ' – ' + high.label
    const lowHz = Math.round(measured.low), highHz = Math.round(measured.high)
    const frequencies = lowHz === highHz ? lowHz + ' Гц' : lowHz + '–' + highHz + ' Гц'
    const hint = el('p')
    const reference = selectField('Сравнить с диапазонами голосов',
      [['all','Все голоса'],['upper','Женские'],['lower','Мужские']], 'all', compare)
    function compare(group) {
      // Rank by the distance to the two endpoints in semitones, never by a confidence percentage.
      const distance = (a, b) => 12 * Math.log2(a / b)
      const candidates = profiles.filter((_, i) => group === 'all' || (i < 3) === (group === 'upper'))
        .map(profile => {
          const base = noteToFreq(profile.notes[0])
          return { ...profile, base, error: Math.hypot(distance(measured.low, base), distance(measured.high, base * 4)) }
        }).sort((a,b) => a.error - b.error)
      const best = candidates[0]
      if (distance(measured.high, measured.low) < 4 || measured.high < best.base || measured.low > best.base * 4) {
        hint.textContent = 'Для сравнения с типами голоса мало данных. Попробуйте без сопровождения спеть от удобной низкой ноты до удобной высокой.'
        return
      }
      const matches = candidates.filter(item => item.error - best.error < 1)
      const labels = matches.map(item => item.name.toLowerCase() + ' (' + noteName(item.base).label + ' – ' + noteName(item.base * 4).label + ')')
      hint.textContent = 'Ближе всего по диапазону — ' + labels.join(' и ') + '. По одной мелодии тип голоса точно не определить. Важны тембр и ноты, на которых вам легко петь.'
    }
    compare('all')
    result.replaceChildren(el('h3', {}, 'Ваши ноты в этой попытке'),
      el('strong', { className: 'voice-main-value' }, range),
      el('p', {}, frequencies + ' · медиана ' + Math.round(measured.middle) + ' Гц'),
      el('p', {}, 'Попробуйте спеть припев так, чтобы его крайние ноты оставались внутри этого диапазона.'), reference, hint)
    setPhase('done')
    live.textContent = ''
    retry.focus()
  }

  async function startCapture() {
    if (session || disposed) return
    stopPreview()
    const Audio = window.AudioContext ?? window.webkitAudioContext
    if (!Audio || !navigator.mediaDevices?.getUserMedia) {
      live.textContent = 'Микрофон недоступен. Откройте сайт через HTTPS или localhost и попробуйте снова.'
      return
    }

    const attempt = { readings: [], backing: new AbortController() }
    session = attempt
    setPhase('pending')
    live.textContent = 'Разрешите доступ к микрофону.'
    try {
      attempt.context = getSharedAudioContext()
      const unlock = attempt.context.resume().catch(() => {})
      const stream = await navigator.mediaDevices.getUserMedia({ audio: {
        echoCancellation: true, noiseSuppression: true, autoGainControl: false,
      } })
      if (session !== attempt || disposed) {
        stream.getTracks().forEach(track => track.stop())
        return
      }
      attempt.stream = stream
      await unlock
      if (session !== attempt || disposed) return
      const context = attempt.context
      if (context.state !== 'running') throw Error('Audio context unavailable')
      for (const track of stream.getAudioTracks()) track.addEventListener('ended', () => {
        if (session === attempt) interrupted()
      }, { once: true })
      const analyser = context.createAnalyser()
      analyser.fftSize = context.sampleRate > 64000 ? 8192 : 4096
      attempt.input = context.createMediaStreamSource(stream)
      attempt.input.connect(analyser)
      const frame = new Float32Array(analyser.fftSize)
      const detect = createPitchDetector(context.sampleRate, frame.length)
      const score = selectedScore()
      const duration = score.totalDurationSec + .35
      live.textContent = 'Готовим мелодию…'
      attempt.loading = true
      const begun = backing.checked
        ? (await scheduleSongPlayback(score.events, 'piano', 2, .30, attempt.backing.signal)).audioStartTime
        : context.currentTime + 2
      if (session !== attempt) return
      attempt.loading = false
      note.textContent = '—'
      time.textContent = 'Через 2 с'
      setPhase('measuring')
      live.textContent = 'Приготовьтесь…'
      finish.focus()
      showLyrics(attempt, score, context, begun)
      function sample() {
        if (session !== attempt) return
        const elapsed = (context.currentTime - begun) * 1000
        if (elapsed < 0) {
          time.textContent = 'Через ' + Math.ceil(-elapsed / 1000) + ' с'
          attempt.timer = setTimeout(sample, 50)
          return
        }
        if (!attempt.readings.length) live.textContent = 'Пойте по подсветке'
        if (elapsed >= duration * 1000) { finishCapture(attempt); return }
        analyser.getFloatTimeDomainData(frame)
        const hz = detect(frame)
        attempt.readings.push({ ms: elapsed, hz })
        note.textContent = hz ? noteName(hz).label + ' · ' + Math.round(hz) + ' Гц' : '—'
        time.textContent = Math.ceil(duration - elapsed / 1000) + ' с'
        attempt.timer = setTimeout(sample, 70)
      }
      sample()
    } catch (error) {
      if (session !== attempt) return
      stopCapture(attempt)
      setPhase('error')
      live.textContent = attempt.loading ? 'Не удалось загрузить мелодию. Попробуйте ещё раз или отключите сопровождение.' : error.name === 'NotAllowedError'
        ? 'Доступ к микрофону отклонён. Разрешите его в настройках браузера и повторите замер.'
        : 'Не удалось включить микрофон. Проверьте подключение и повторите замер.'
      retry.focus()
    }
  }

  function showLyrics(attempt, score, context, startTime) {
    const spans = score.visualSyllables.map(item => el('span', {}, item.text))
    lyrics.replaceChildren()
    score.visualSyllables.forEach((item, index) => {
      lyrics.append(spans[index])
      if (item.lineBreak) lyrics.append(el('br'))
      else if (item.hasSpace) lyrics.append(' ')
    })
    lyrics.scrollTop = 0
    let previous = -1
    function cue() {
      if (session !== attempt) return
      const elapsed = context.currentTime - startTime
      const step = score.events.find(event => elapsed >= event.startSec && elapsed < event.startSec + event.durationSec)
      const index = step?.visualIdx ?? -1
      if (index !== previous) {
        spans[previous]?.removeAttribute('data-active')
        if (spans[index]) {
          spans[index].setAttribute('data-active', '')
          const line = spans[index].getBoundingClientRect()
          const window = lyrics.getBoundingClientRect()
          if (line.bottom > window.bottom || line.top < window.top) lyrics.scrollTop += line.top - window.top
        }
        previous = index
      }
      attempt.lyricsFrame = requestAnimationFrame(cue)
    }
    cue()
  }

  const visibility = () => { if (document.hidden) interrupted() }
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pagehide', interrupted)
  return () => {
    disposed = true
    if (session) stopCapture(session)
    stopPreview()
    document.removeEventListener('visibilitychange', visibility)
    window.removeEventListener('pagehide', interrupted)
  }
}
