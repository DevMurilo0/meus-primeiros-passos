import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Camera, Heart, MapPin, MessageCircle, Sparkles } from 'lucide-react';
import { Brand } from './Brand';


const items = [
  { label: 'Nossa escola', href: '#escola', Icon: Heart },
  { label: 'Descobertas', href: '#descobertas', Icon: Sparkles },
  { label: 'Nossos momentos', href: '#momentos', Icon: Camera },
  { label: 'Onde estamos', href: '#localizacao', Icon: MapPin },
  { label: 'Vamos conversar', href: '#contato', Icon: MessageCircle },
] as const;
const desktopQuery = '(min-width: 960px)';
const reduceQuery = '(prefers-reduced-motion: reduce)';
type Destination = string | null;

export function SiteHeader() {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const destination = useRef<Destination>(null);
  const unlock = useRef<(() => void) | null>(null);
  const phaseRef = useRef<'closed' | 'open' | 'closing'>('closed');
  const [phase, setPhase] = useState<'closed' | 'open' | 'closing'>('closed');
  const navigate = useNavigate();

  function openMenu() {
    if (phaseRef.current !== 'closed' || matchMedia(desktopQuery).matches || !dialog.current) return;
    const previousBody = document.body.style.overflow;
    const previousRoot = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    unlock.current = () => {
      document.body.style.overflow = previousBody;
      document.documentElement.style.overflow = previousRoot;
    };
    phaseRef.current = 'open';
    dialog.current.showModal();
    setPhase('open');
    closeButton.current?.focus({ preventScroll: true });
  }

  function finishClose() {
    window.clearTimeout(timer.current);
    if (phaseRef.current === 'closed') return;
    phaseRef.current = 'closed';
    setPhase('closed');
    dialog.current?.close();
    unlock.current?.();
    unlock.current = null;
    const next = destination.current;
    destination.current = null;
    if (next === '/portal') { navigate('/portal'); return; }
    if (next) {
      const target = document.getElementById(next.slice(1));
      if (target) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
        target.scrollIntoView({ behavior: matchMedia(reduceQuery).matches ? 'instant' : 'smooth' });
      }
    } else if (!matchMedia(desktopQuery).matches) opener.current?.focus({ preventScroll: true });
  }

  function closeMenu(next: Destination = null) {
    if (phaseRef.current !== 'open') return;
    destination.current = next;
    phaseRef.current = 'closing';
    setPhase('closing');
    if (matchMedia(reduceQuery).matches) finishClose();
    else timer.current = window.setTimeout(finishClose, 680);
  }

  useEffect(() => {
    const media = matchMedia(desktopQuery);
    const resize = () => {
      if (!media.matches || phaseRef.current === 'closed') return;
      window.clearTimeout(timer.current);
      phaseRef.current = 'closed';
      destination.current = null;
      dialog.current?.close();
      unlock.current?.();
      unlock.current = null;
      setPhase('closed');
    };
    media.addEventListener('change', resize);
    const element = dialog.current;
    return () => {
      media.removeEventListener('change', resize);
      window.clearTimeout(timer.current);
      element?.close();
      unlock.current?.();
      unlock.current = null;
      phaseRef.current = 'closed';
    };
  }, []);

  function select(event: MouseEvent<HTMLAnchorElement>, next: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    closeMenu(next);
  }

  return <>
    <header className="site-header wrap">
      <Brand/>
      <nav className="desktop-nav" aria-label="Navegação principal">
        {items.map(item => <a key={item.href} href={item.href}>{item.label}</a>)}
      </nav>
      <Link className="portal-link" to="/portal"><BookOpen size={18} aria-hidden="true"/> Portal do Professor</Link>
      <button ref={opener} type="button" className="icon-btn site-menu-trigger" aria-label="Abrir menu" aria-haspopup="dialog" aria-expanded={phase !== 'closed'} aria-controls="mobile-nav" onClick={openMenu}>
        <span className="menu-glyph" aria-hidden="true"><i/><i/><i/></span><span>Menu</span>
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
      <div className="school-menu-panel" onAnimationEnd={event => { if (event.target === event.currentTarget && event.animationName === 'school-menu-out') finishClose(); }}>
        <div className="school-menu-top">
          <div><p className="school-menu-kicker">Meus Primeiros Passos</p><h2 id="school-menu-title">Por onde vamos?</h2></div>
          <button ref={closeButton} className="icon-btn school-menu-close" type="button" aria-label="Fechar menu" onClick={() => closeMenu()}>
            <span className="menu-glyph is-cross" aria-hidden="true"><i/><i/><i/></span>
          </button>
        </div>
        <nav aria-label="Navegação mobile" className="school-menu-links">
          {items.map(({ label, href, Icon }, index) => <a key={href} href={href} style={{ animationDelay: (120 + index * 44) + 'ms' }} onClick={event => select(event, href)}>
            <span className="school-menu-icon"><Icon size={21} aria-hidden="true"/></span><span>{label}</span>
          </a>)}
          <Link className="school-menu-portal" to="/portal" onClick={event => select(event, '/portal')}><BookOpen size={21} aria-hidden="true"/><span>Portal do Professor<small>Acessar a demonstração</small></span></Link>
        </nav>
      </div>
    </dialog>
  </>;
}
