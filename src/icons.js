// Local service and interface marks. Only names from this table can supply SVG content.
export const marks = {
  phone: '<path d="M5 3h3l2 5-2.5 2a15 15 0 0 0 6.5 6.5l2-2.5 5 2v3c0 1.2-.9 2.1-2.1 2C10.7 20 4 13.3 3 5.1 2.9 3.9 3.8 3 5 3Z"/>',
  telegram: '<path d="M2 11 22 3l-4 18-7-6-4 3v-5zM7 13l9-5-5 7"/>',
  whatsapp: '<path d="M4 17a10 10 0 1 1 3 3l-5 2z"/><path d="M8 7c-4 2 5 12 9 9l.5-2-3-1.5-1.3 1.3q-2.2-1-3.2-3L11 9 9.5 6.5z"/>',
  max: '<path fill="currentColor" fill-rule="evenodd" d="M2 20C3 16-2 2 12 2a10 10 0 1 1-5 18q-6 4-5 0ZM7 16l2-1a5 5 0 1 0-2-3Z"/>',
  youtube: '<rect x="2" y="5" width="20" height="14" rx="4"/><path fill="currentColor" d="M10 9v6l5-3z"/>',
  rutube: '<path stroke-width="2.6" d="M5 19V6h8a4 4 0 0 1 0 8H5m7 0 6 5"/><circle cx="20" cy="4" r="1.5" fill="currentColor"/>',
  yandex: '<circle cx="12" cy="12" r="10.5"/><path stroke-width="1.8" d="M15 18V6h-3a3.5 3.5 0 0 0-1 7l-3 5"/>',
  avito: '<g fill="currentColor" stroke="none"><circle cx="7" cy="15" r="5.8"/><circle cx="17.8" cy="6.8" r="4.3"/><circle cx="7.5" cy="6" r="2.3"/><circle cx="18" cy="17" r="3.6"/></g>',
  'yandex-color': '<circle cx="12" cy="12" r="11" fill="#fc3f1d" stroke="none"/><path stroke="#fff" stroke-width="2" d="M15 18V6h-3a3.5 3.5 0 0 0-1 7l-3 5"/>',
  'avito-color': '<g stroke="none"><circle cx="7" cy="15" r="5.8" fill="#00d850"/><circle cx="17.8" cy="6.8" r="4.3" fill="#00aaff"/><circle cx="7.5" cy="6" r="2.3" fill="#a96bff"/><circle cx="18" cy="17" r="3.6" fill="#ff6163"/></g>',
  play: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
  email: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="m3 7 9 7 9-7"/>',
  map: '<path d="M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12Z"/><circle cx="12" cy="10" r="3"/>',
  cut: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8 8l12 12M8 16 20 4"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
  expand: '<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>',
  layers: '<path d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  eye: '<path d="M2 12Q12-4 22 12 12 28 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  reset: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  wave: '<path d="M2 12h5l3-9 4 18 3-9h5"/>',
  spectrum: '<path d="M3 4v16h18M8 16v-6m4 6V5m4 11V8m4 8v-4"/>',
  voice: '<circle cx="10" cy="10" r="6"/><path d="M10 16v6m-3-3h6m1-13 4-4m-4 0h4v4"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3v.2"/>',
  zoom: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
  left: '<path d="m15 6-6 6 6 6"/>', right: '<path d="m9 6 6 6-6 6"/>',
}
export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('class', 'glyph')
  svg.innerHTML = marks[name] || ''
  return svg
}
