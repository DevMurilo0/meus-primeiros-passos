import { useLayoutEffect, useRef, type ReactNode } from 'react';

/**
 * Reserva o espaço dos elementos, mas só revela cada um ao entrar na tela.
 * A preparação acontece antes da pintura; sem JS ou com movimento reduzido,
 * o conteúdo continua naturalmente visível.
 */
type PhotoVariant = 'bloom' | 'rise' | 'swing' | 'cascade' | 'lift';

const photoFrames: Record<PhotoVariant, { x: number; y: number; rotation: number; scale: number; duration: number }> = {
  bloom:   { x: -40, y: 48, rotation: -5, scale: .96, duration: 900 },
  rise:    { x: 0, y: 52, rotation: 2, scale: .97, duration: 820 },
  swing:   { x: 46, y: 34, rotation: 5, scale: .96, duration: 900 },
  cascade: { x: 0, y: 44, rotation: -3, scale: .97, duration: 760 },
  lift:    { x: 22, y: 42, rotation: 2, scale: .97, duration: 820 }
};
const targets = '[data-reveal], [data-photo-motion], [data-hero-motion]';
const ease = 'cubic-bezier(.2,.8,.2,1)';

function seenAttribute(el: Element) {
  return el.hasAttribute('data-hero-motion') ? 'data-hero-seen'
    : el.hasAttribute('data-photo-motion') ? 'data-photo-seen' : 'data-reveal-seen';
}

export function SiteMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const burstLayer = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const container = root.current;
    if (!container) return;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const doc = document.documentElement;
    let cleanup = () => {};

    const setup = () => {
      cleanup();
      if (preference.matches || !('IntersectionObserver' in window) ||
        !('animate' in Element.prototype) || doc.hasAttribute('data-motion-fallback')) {
        doc.removeAttribute('data-motion-boot');
        return;
      }

      const animations = new Set<Animation>();
      const bursts = new Map<Element, HTMLElement>();
      const loops = [...container.querySelectorAll<HTMLElement | SVGElement>('.explore-flower,.footer-visit-sticker,.footer-map-flower')];
      const visibility = new IntersectionObserver(entries => {
        for (const entry of entries) entry.target.toggleAttribute('data-motion-idle', !entry.isIntersecting);
      });
      loops.forEach(el => { el.setAttribute('data-motion-idle',''); visibility.observe(el); });

      const animate = (el: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
        const animation = el.animate(keyframes, { fill: 'both', ...options });
        animations.add(animation);
        animation.addEventListener('finish', () => {
          animation.cancel();
          animations.delete(animation);
        }, { once: true });
        animation.addEventListener('cancel', () => animations.delete(animation), { once: true });
        return animation;
      };

      // Cada entrada libera um pequeno brilho circular, como uma bolha
      // estourando. A camada absoluta não altera geometria nem recebe cliques.
      const bubble = (el: Element, bounds: DOMRect, delay: number) => {
        const layer = burstLayer.current;
        if (!layer || !bounds.width || !bounds.height) return;
        const origin = container.getBoundingClientRect();
        const spark = document.createElement('span');
        const size = Math.max(34, Math.min(76, Math.min(bounds.width, bounds.height) * .72));
        spark.className = 'hero-bubble-burst';
        spark.setAttribute('data-hero-burst', '');
        spark.style.width = spark.style.height = `${size}px`;
        spark.style.left = `${bounds.left - origin.left + bounds.width * .7 - size / 2}px`;
        spark.style.top = `${bounds.top - origin.top + bounds.height * .43 - size / 2}px`;
        spark.style.setProperty('--bubble-color', ['#f25e72', '#ffbd4b', '#6554d8', '#25a9a2'][Math.round(delay / 135) % 4]);
        layer.append(spark);
        bursts.set(el, spark);
        const motion = animate(spark, [
          { opacity: 0, transform: 'scale(.25)' },
          { opacity: .86, transform: 'scale(.62)', offset: .24 },
          { opacity: .72, transform: 'scale(1.12)', offset: .46 },
          { opacity: 0, transform: 'scale(1.7)' }
        ], { duration: 510, delay: delay + 70, easing: 'ease-out' });
        const remove = () => { spark.remove(); bursts.delete(el); };
        motion.addEventListener('finish', remove, { once: true });
        motion.addEventListener('cancel', remove, { once: true });
      };

      const reveal = (el: Element, immediate = false) => {
        observer.unobserve(el);
        const seen = seenAttribute(el);
        if (el.hasAttribute(seen)) { el.removeAttribute('data-motion-pending'); return; }
        el.setAttribute(seen, 'true');

        // A animação e a retirada do estado oculto acontecem no mesmo frame.
        // fill: both mantém o primeiro quadro (opacidade 0) durante o atraso.
        if (!immediate) {
          if (el.hasAttribute('data-hero-motion')) {
            const kind = el.getAttribute('data-hero-motion');
            // Intervalo de 135 ms entre elementos. As caudas suaves se
            // sobrepõem, mas cada novo elemento tem seu próprio momento de pop.
            const delay = Math.max(0, Math.min(2600, Number(el.getAttribute('data-hero-delay') || 0)));
            const bounds = el.getBoundingClientRect();
            const frames: Keyframe[] = kind === 'pop'
              ? [{ opacity: 0, transform: 'translateY(12px) rotate(-8deg) scale(.72)' },
                 { opacity: .95, transform: 'translateY(1px) rotate(-2deg) scale(.91,1.05)', offset: .23 },
                 { opacity: 1, transform: 'translateY(-3px) rotate(2deg) scale(1.055)', offset: .49 },
                 { opacity: 1, transform: 'translateY(1px) rotate(-.5deg) scale(.99)', offset: .77 },
                 { opacity: 1, transform: 'none' }]
              : kind === 'photo'
                ? [{ opacity: 0, transform: 'translateY(30px) rotate(-3deg) scale(.91)' },
                   { opacity: .8, transform: 'translateY(9px) rotate(-1deg) scale(.98)', offset: .29 },
                   { opacity: 1, transform: 'translateY(-3px) rotate(.8deg) scale(1.025)', offset: .62 },
                   { opacity: 1, transform: 'none' }]
                : [{ opacity: 0, transform: 'translateY(18px) scale(.94)' },
                   { opacity: .85, transform: 'translateY(4px) scale(.99,1.015)', offset: .27 },
                   { opacity: 1, transform: 'translateY(-2px) scale(1.022)', offset: .57 },
                   { opacity: 1, transform: 'none' }];
            animate(el, frames, { duration: kind === 'photo' ? 900 : kind === 'pop' ? 780 : 720, delay, easing: ease });
            bubble(el, bounds, delay);
          } else if (el.hasAttribute('data-photo-motion')) {
            const rawVariant = el.getAttribute('data-photo-motion') || 'rise';
            const variant: PhotoVariant = Object.prototype.hasOwnProperty.call(photoFrames, rawVariant)
              ? rawVariant as PhotoVariant : 'rise';
            const { x, y, rotation, scale, duration } = photoFrames[variant];
            const order = Math.max(0, Math.min(5, Number(el.getAttribute('data-photo-order') || 0)));
            const delay = variant === 'cascade' ? order * 80 : 0;

            animate(el, [
              { opacity: 0, transform: `translate3d(${x}px,${y}px,0) rotate(${rotation}deg) scale(${scale})` },
              { opacity: 1, transform: 'translate3d(0,0,0) rotate(0deg) scale(1)' }
            ], { duration, delay, easing: ease });

            const img = el.querySelector('.school-photo');
            if (img) animate(img, [
              { transform: 'scale(1.045)', opacity: 0 },
              { transform: 'scale(1)', opacity: 1 }
            ], { duration, delay: delay + 90, easing: ease });

            const caption = el.querySelector('.photo-label, .discovery-photo-label, .print-caption, figcaption');
            if (caption) animate(caption, [
              { opacity: 0, transform: 'translateY(15px)' },
              { opacity: 1, transform: 'none' }
            ], { duration: 550, delay: delay + 200, easing: ease });
          } else {
            animate(el, [
              { opacity: 0, transform: 'translateY(34px)' },
              { opacity: 1, transform: 'none' }
            ], { duration: 640, easing: ease });
          }
        }
        el.removeAttribute('data-motion-pending');
      };

      // A posição natural é observada: o deslocamento só começa após a interseção.
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting && entry.intersectionRatio >= .08) reveal(entry.target);
      }, { threshold: .08, rootMargin: '0px 0px -8px 0px' });

      const observeNode = (node: Element) => {
        if (!node.matches(targets) || node.hasAttribute(seenAttribute(node))) return;
        node.setAttribute('data-motion-pending', '');
        observer.observe(node);
      };
      container.querySelectorAll(targets).forEach(observeNode);
      doc.removeAttribute('data-motion-boot');

      // Elementos inseridos por filtros e trocas de seção são preparados antes da próxima pintura.
      const changes = new MutationObserver(records => {
        for (const record of records) {
          for (const node of record.addedNodes) {
            if (!(node instanceof Element)) continue;
            observeNode(node);
            node.querySelectorAll(targets).forEach(observeNode);
          }
        }
      });
      changes.observe(container, { childList: true, subtree: true });

      // O teclado nunca deve focar um elemento invisível ou em movimento.
      const onFocus = (event: FocusEvent) => {
        if (!(event.target instanceof Element)) return;
        const focused = event.target.closest(targets);
        if (!focused || !container.contains(focused)) return;
        reveal(focused, true);
        bursts.get(focused)?.getAnimations().forEach(animation => animation.cancel());
        for (const animation of animations) {
          const target = (animation.effect as KeyframeEffect | null)?.target;
          if (target instanceof Element && (target === focused || focused.contains(target))) animation.cancel();
        }
      };
      container.addEventListener('focusin', onFocus);

      const layers = [...container.querySelectorAll<HTMLElement>('[data-parallax]')];
      let frame = 0;
      const update = () => {
        frame = 0;
        for (const el of layers) {
          const rect = el.getBoundingClientRect();
          if (rect.bottom < -100 || rect.top > innerHeight + 100) continue;
          const shift = Math.max(-55, Math.min(55, (innerHeight / 2 - rect.top - rect.height / 2) * Number(el.dataset.parallax)));
          el.style.translate = `0 ${shift}px`;
        }
      };
      const scroll = () => { if (!frame) frame = requestAnimationFrame(update); };
      if (layers.length) { window.addEventListener('scroll', scroll, { passive: true }); update(); }

      cleanup = () => {
        observer.disconnect();
        visibility.disconnect();
        loops.forEach(el => el.removeAttribute('data-motion-idle'));
        changes.disconnect();
        container.removeEventListener('focusin', onFocus);
        container.querySelectorAll('[data-motion-pending]').forEach(el => el.removeAttribute('data-motion-pending'));
        animations.forEach(animation => animation.cancel());
        bursts.forEach(spark => spark.remove());
        bursts.clear();
        cancelAnimationFrame(frame);
        window.removeEventListener('scroll', scroll);
        layers.forEach(el => { el.style.translate = ''; });
      };
    };

    setup();
    preference.addEventListener('change', setup);
    return () => { cleanup(); preference.removeEventListener('change', setup); };
  }, []);

  return <div ref={root} data-site-motion="">{children}<div ref={burstLayer} className="hero-bubble-layer" aria-hidden="true"/></div>;
}
