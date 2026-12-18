import type { CSSProperties } from 'react';
import { heroPhotoSizes, heroPhotoSources } from '../shared/hero-photo';
import { publicAsset } from '../shared/public-assets';

const photoWidths: Record<string, [number, number]> = {
  'brincar-e-descobrir': [600, 960],
  'projeto-telas-turma': [600, 960],
  'projeto-telas-apresentacao': [600, 960],
  'projeto-telas-terceiro-ano': [600, 960],
  'projeto-telas-infantil': [600, 960],
  'confraternizacao-quinto-ano': [600, 640],

  'infantil-cor-azul': [445, 445],
  'semana-maluca-amizade': [580, 580],
  'semana-maluca-criacoes': [450, 899],
  'semana-maluca-imaginacao': [600, 760],
  'semana-maluca-mochilas': [450, 899],
  'semana-maluca-sorrisos': [450, 899],
};
const photoHeights: Record<string, number> = {
  'brincar-e-descobrir': 1200,
  'projeto-telas-turma': 1200,
  'projeto-telas-apresentacao': 1200,
  'projeto-telas-terceiro-ano': 1200,
  'projeto-telas-infantil': 1200,
  'confraternizacao-quinto-ano': 498,
};
const defaultSizes = '(max-width: 600px) 90vw, (max-width: 900px) 55vw, 600px';

export function SchoolPhoto({ id, alt, priority = false, eager = false, className = '', style, contain = false }: {
  id: string; alt: string; priority?: boolean; eager?: boolean; className?: string; style?: CSSProperties; contain?: boolean;
}) {
  const hero = id === 'corrida-em-familia' && priority;
  const inset = id === 'semana-maluca-amizade' && eager;
  const [small, large] = photoWidths[id] ?? [600, 1200];
  const original = publicAsset(`/assets/school/${id}.webp`);
  const variant = (suffix: number, width = suffix) => `${publicAsset(`/assets/school/${id}-${suffix}.webp`)} ${width}w`;
  const base = publicAsset('');
  const srcSet = hero
    ? heroPhotoSources(base, 'webp')
    : inset
      ? `${variant(340)}, ${original} 580w`
      : small === large ? undefined : `${variant(600, small)}, ${original} ${large}w`;
  const loading = priority || eager ? 'eager' : 'lazy';
  const sizes = hero ? heroPhotoSizes
    : inset ? '(max-width: 600px) 32vw, (max-width: 900px) 24vw, 230px'
    : `auto, ${defaultSizes}`;
  const image = <img className={`school-photo ${className} ${contain ? 'photo-contain' : ''}`}
    src={original} srcSet={srcSet} sizes={srcSet ? sizes : undefined} alt={alt}
    width={large} height={photoHeights[id] ?? (id === 'corrida-em-familia' || id === 'comunidade-reunida' ? 1126 : large)}
    loading={loading} fetchPriority={priority ? 'high' : eager ? 'low' : 'auto'} decoding="async" style={style} />;
  return hero ? <picture>
    <source type="image/avif" srcSet={heroPhotoSources(base, 'avif')} sizes={sizes} />
    {image}
  </picture> : image;
}
