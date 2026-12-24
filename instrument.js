const name = location.hash.slice(1) || window.name.replace('vocal-stage-', '')
const tool = name === 'piano' || name === 'test' ? name : 'anatomy'
const script = document.createElement('script')
script.src = './instruments/runtime/' + tool + '.js'
script.onerror = () => window.vocalStageToolStatus?.('error')
document.body.appendChild(script)
