export function el(tag, props = {}, ...children) {
  const element = document.createElement(tag)
  for (const [name, value] of Object.entries(props)) {
    if (name in element) element[name] = value
    else element.setAttribute(name, value)
  }
  element.append(...children)
  return element
}

export function button(text, onClick, className = 'control-button') {
  return el('button', { type: 'button', className, onclick: onClick }, text)
}

export function option(value, label) {
  return el('option', { value }, label)
}

export function selectField(label, choices, current, onChange) {
  const select = el('select', { onchange: event => onChange(event.target.value) },
    ...choices.map(([value, name]) => option(value, name)))
  select.value = current
  return el('label', { className: 'control-field' }, label, select)
}

export function slider(label, min, max, step, value, onChange, unit = '') {
  const output = el('output', {}, String(value) + unit)
  const input = el('input', { type: 'range', min, max, step, value, oninput: event => {
    const next = event.target.valueAsNumber
    output.textContent = next + unit
    onChange(next)
  }})
  return el('label', { className: 'control-field' }, el('span', {}, label, ' ', output), input)
}

export function external(text, href, className = 'text-link') {
  return el('a', { href, className, target: '_blank', rel: 'noopener noreferrer' }, text)
}
