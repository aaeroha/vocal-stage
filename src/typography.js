// Keep short Russian function words with the next word. Preserve explicit
// line breaks, punctuation and numbers in phone numbers and URLs.
export function russianText(text) {
  return text
    .replace(/(^|[\s«(])(в|во|к|ко|у|с|со|о|об|от|до|за|из|на|по|не|и|а|для|под|без|или|но|я|что) (?=[а-яё\d«])/giu, '$1$2\u00a0')
    .replace(/Новая Москва/g, 'Новая\u00a0Москва')
    .replace(/([а-яё]) (ли|бы|же)(?=[\s,.!?]|$)/giu, '$1\u00a0$2')
    .replace(/(\d) (?=лет|год|минут|заняти)/gu, '$1\u00a0')
    .replace(/ (—|\/)(?= )/g, '\u00a0$1')
}
