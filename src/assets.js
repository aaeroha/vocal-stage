export function asset(path) {
  return globalThis.vocalStageAssets?.[path] ?? './' + path
}
