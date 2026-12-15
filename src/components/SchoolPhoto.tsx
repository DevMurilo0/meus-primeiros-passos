import {publicAsset} from "../shared/public-assets";
import type { CSSProperties } from 'react';

export function SchoolPhoto({ id, alt, priority = false, eager = false, className = '', style, contain = false }: {
  id: string; alt: string; priority?: boolean; eager?: boolean; className?: string; style?: CSSProperties; contain?: boolean;
}) {
  const hero = id === 'corrida-em-familia' && priority;
  const variants = hero ? [400,600,900,1200] : [600,1200];
  const srcSet = variants.map(w => publicAsset(`/assets/school/${id}${w === 1200 ? '' : `-${w}`}.webp`) + ` ${w}w`).join(', ');
  const sizes = hero ? '(max-width: 600px) 84vw, (max-width: 900px) 55vw, 600px' : '(max-width: 600px) 90vw, (max-width: 900px) 55vw, 600px';
  return <img className={`school-photo ${className} ${contain ? 'photo-contain' : ''}`} src={publicAsset(`/assets/school/${id}.webp`)} srcSet={srcSet} sizes={sizes} alt={alt} width={1200} height={1200} loading={priority || eager ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} decoding="async" style={style} />;
}
