export const heroPhotoSizes = '(max-width: 600px) calc(78vw - 47px), (max-width: 900px) 52vw, 520px';

export function heroPhotoSources(base: string, format: 'avif' | 'webp') {
  const path = base + '/assets/school/corrida-em-familia';
  return [400, 600, 900, 1200].map(width => {
    const suffix = format === 'webp' && width === 1200 ? '' : `-${width}`;
    return `${path}${suffix}.${format} ${width}w`;
  }).join(', ');
}
