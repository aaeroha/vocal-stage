export const chapterIds=/** @type {const} */ (['intro','teacher','method','sound','lesson','booking'])
export function chapterFromHash(hash){
  return chapterIds.indexOf(hash.slice(1))
}
export function frameForChapter(chapter,lit){
  return chapter===0?(lit?'1-lit':'1-dark'):String(chapter+1)
}
