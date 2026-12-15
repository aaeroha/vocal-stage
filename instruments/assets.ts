export function toolAsset(path: string) {
  try {
    const host = window.parent as Window & { vocalStageAssets?: Record<string, string> };
    return host.vocalStageAssets?.[path] ?? './' + path;
  } catch {
    return './' + path;
  }
}
