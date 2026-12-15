let buildAssetBase = '';

export function withAssetBase<T>(base: string, render: () => T): T {
  const previous = buildAssetBase;
  buildAssetBase = base;
  try {
    return render();
  } finally {
    buildAssetBase = previous;
  }
}

export function publicAsset(path: string) {
  const base = typeof document === 'undefined'
    ? buildAssetBase
    : document.documentElement.dataset.previewBase ?? '';
  return base + path;
}
