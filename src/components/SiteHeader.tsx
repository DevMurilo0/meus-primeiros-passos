import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Camera, Heart, MapPin, MessageCircle, Sparkles } from 'lucide-react';
import { Brand } from './Brand';
import { school } from '../config/school';

const items = [
  { label: 'Nossa escola', href: '#escola', Icon: Heart },
  { label: 'Descobertas', href: '#descobertas', Icon: Sparkles },
  { label: 'Nossos momentos', href: '#momentos', Icon: Camera },
  { label: 'Onde estamos', href: '#localizacao', Icon: MapPin },
  { label: 'Vamos conversar', href: school.whatsapp, Icon: MessageCircle },
] as const;
const desktopQuery = '(min-width: 960px)';
const reduceQuery = '(prefers-reduced-motion: reduce)';
type Phase = 'closed' | 'open' | 'closing';
const offscreen = 'translate3d(calc(100% + 22px), 0, 0) rotate(2.5deg)';
const depart = 'translate3d(calc(100% + 22px), 0, 0) rotate(2deg)';

export function SiteHeader() {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const motion = useRef<Animation[]>([]);
  const unlock = useRef<(() => void) | null>(null);
  const phaseRef = useRef<Phase>('closed');
  const [phase, setPhase] = useState<Phase>('closed');
  const navigate = useNavigate();

  function changePhase(next: Phase) {
    phaseRef.current = next;
    setPhase(next);
  }

  function cancelMotion() {
    for (const animation of motion.current) animation.cancel();
    motion.current = [];
  }

  function releaseScroll() {
    unlock.current?.();
    unlock.current = null;
  }

  function openMenu() {
    const element = dialog.current;
    if (!element || phaseRef.current !== 'closed' || matchMedia(desktopQuery).matches) return;

    const previousBody = document.body.style.overflow;
    const previousRoot = document.documentElement.style.overflow;
    element.showModal();
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    unlock.current = () => {
      document.body.style.overflow = previousBody;
      document.documentElement.style.overflow = previousRoot;
    };
    changePhase('open');
    closeButton.current?.focus({ preventScroll: true });

    if (matchMedia(reduceQuery).matches) return;
    // Posicione e foque o diálogo antes de começar o deslocamento.
    motion.current = [
      panel.current!.animate([
        { transform: offscreen, easing: 'cubic-bezier(.22,.73,.3,1)' },
        { transform: 'translate3d(-5px, 0, 0) rotate(-.65deg)', offset: .74, easing: 'cubic-bezier(.2,.68,.32,1)' },
        { transform: 'none' },
      ], { duration: 420 }),
      backdrop.current!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 255, easing: 'ease-out' }),
    ];
  }

  function closeMenu(next: string | null = null) {
    if (phaseRef.current !== 'open') return;
    changePhase('closing');

    const finish = () => {
      changePhase('closed');
      dialog.current?.close();
      cancelMotion();
      releaseScroll();
      if (next === '/portal-escolar') { navigate(next); return; }
      const target = next && document.getElementById(next.slice(1));
      if (target) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
        target.scrollIntoView({ behavior: matchMedia(reduceQuery).matches ? 'instant' : 'smooth' });
      } else {
        opener.current?.focus({ preventScroll: true });
      }
    };

    if (matchMedia(reduceQuery).matches) { finish(); return; }

    const card = panel.current!;
    const shade = backdrop.current!;
    // Capture o quadro em exibição antes de cancelar a entrada.
    const transform = getComputedStyle(card).transform;
    const opacity = getComputedStyle(shade).opacity;
    const x = new DOMMatrixReadOnly(transform === 'none' ? undefined : transform).m41;
    const remaining = Math.max(0, 1 - x / (card.offsetWidth + 22));
    const duration = Math.min(290, 105 + 185 * remaining);
    cancelMotion();

    const exit = card.animate([{ transform }, { transform: depart }], {
      duration, easing: 'cubic-bezier(.32,.04,.45,1)', fill: 'forwards',
    });
    motion.current = [
      exit,
      shade.animate([{ opacity }, { opacity: 0 }], { duration, easing: 'ease-out', fill: 'forwards' }),
    ];
    void exit.finished.then(() => {
      if (motion.current[0] === exit) finish();
    }, () => { /* O redimensionamento ou a desmontagem pode cancelar a saída. */ });
  }

  useEffect(() => {
    const desktop = matchMedia(desktopQuery);
    const reduced = matchMedia(reduceQuery);
    const element = dialog.current;
    const resize = () => {
      if (!desktop.matches || phaseRef.current === 'closed') return;
      changePhase('closed');
      element?.close();
      cancelMotion();
      releaseScroll();
    };
    const reduce = () => {
      if (!reduced.matches) return;
      if (phaseRef.current === 'closing') {
        for (const animation of motion.current) animation.finish();
      } else {
        cancelMotion();
      }
    };
    desktop.addEventListener('change', resize);
    reduced.addEventListener('change', reduce);
    return () => {
      desktop.removeEventListener('change', resize);
      reduced.removeEventListener('change', reduce);
      element?.close();
      cancelMotion();
      releaseScroll();
      phaseRef.current = 'closed';
    };
  }, []);

  function select(event: MouseEvent<HTMLAnchorElement>, next: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    if (next.startsWith("https://")) { closeMenu(); return; }
    event.preventDefault();
    closeMenu(next);
  }

  return <>
    <header className="site-header wrap">
      <Brand sticker/>
      <nav className="desktop-nav" aria-label="Navegação principal">
        {items.map(item => <a key={item.href} href={item.href} target={item.href === school.whatsapp ? "_blank" : undefined} rel={item.href === school.whatsapp ? "noopener noreferrer" : undefined}>{item.label}</a>)}
      </nav>
      <Link className="portal-link" to="/portal-escolar"><BookOpen size={18} aria-hidden="true"/> Portal Escolar</Link>
      <button ref={opener} type="button" className="icon-btn site-menu-trigger" aria-label="Abrir menu" aria-haspopup="dialog" aria-expanded={phase !== 'closed'} aria-controls="mobile-nav" onClick={openMenu}>
        <span className={`menu-glyph ${phase !== "closed" ? "is-cross" : ""}`} aria-hidden="true"><i/><i/><i/></span><span>Menu</span>
      </button>
    </header>
    <dialog ref={dialog} id="mobile-nav" className="school-menu-dialog" data-phase={phase} aria-labelledby="school-menu-title"
      onCancel={event => { event.preventDefault(); closeMenu(); }}
      onKeyDown={event => {
        if (event.key !== 'Tab') return;
        if (phase === 'closing') { event.preventDefault(); return; }
        const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]),a[href]')];
        const first = controls[0], last = controls.at(-1);
        if (!first || !last) return;
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }}
      onClick={event => { if (event.target === event.currentTarget) closeMenu(); }}>
      <div ref={backdrop} className="school-menu-backdrop" aria-hidden="true"/>
      <div ref={panel} className="school-menu-panel">
        <div className="school-menu-top">
          <div><p className="school-menu-kicker">Meus Primeiros Passos</p><h2 id="school-menu-title">Por onde vamos?</h2></div>
          <button ref={closeButton} className="icon-btn school-menu-close" type="button" aria-label="Fechar menu" onClick={() => closeMenu()}>
            <span className={`menu-glyph ${phase === "open" ? "is-cross" : ""}`} aria-hidden="true"><i/><i/><i/></span>
          </button>
        </div>
        <nav aria-label="Navegação mobile" className="school-menu-links">
          {items.map(({ label, href, Icon }, index) => <a key={href} href={href} target={href === school.whatsapp ? "_blank" : undefined} rel={href === school.whatsapp ? "noopener noreferrer" : undefined} style={{ animationDelay: (24 + index * 18) + 'ms' }} onClick={event => select(event, href)}>
            <span className="school-menu-icon"><Icon size={21} aria-hidden="true"/></span><span>{label}</span>
          </a>)}
          <Link className="school-menu-portal" style={{ animationDelay: (24 + items.length * 18) + 'ms' }} to="/portal-escolar" onClick={event => select(event, '/portal-escolar')}><BookOpen size={21} aria-hidden="true"/><span>Portal Escolar<small>Professor, aluno e responsável</small></span></Link>
        </nav>
      </div>
    </dialog>
  </>;
}
