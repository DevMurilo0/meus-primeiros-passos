import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Minus, Instagram, MapPin, Navigation2, Heart, MessageCircle, ChevronDown } from 'lucide-react';
import { Brand } from '../components/Brand';
import { SiteHeader } from '../components/SiteHeader';
import { SiteMotion } from '../components/SiteMotion';
import { SchoolPhoto } from '../components/SchoolPhoto';
import { PhotoGallery } from '../components/PhotoGallery';
import { ExplorePaths } from '../components/ExplorePaths';
import { ReadingProgress } from '../components/ReadingProgress';
import { SchoolMap } from '../components/SchoolMap';
import { Flower, PlaySticker, Trail } from '../components/PlayfulArt';
import { school, schoolEditorial, questions } from '../config/school';
import { publicAsset } from '../shared/public-assets';
import '../styles/home.css';
import '../styles/navigation.css';

export default function Home() {
  const [discovery, setDiscovery] = useState(0);
  const [question, setQuestion] = useState<number | null>(0);
  const [locationIndex, setLocationIndex] = useState(0);
  const activeLocation = school.locations[locationIndex];
  const selected = schoolEditorial.discoveries[discovery];
  return <SiteMotion><div className="site"><ReadingProgress/>
    <SiteHeader/>
    <main id="main">
      <section className="hero wrap">
        <div className="hero-copy">
          <h1><span className="hero-small" data-hero-motion="words" data-hero-delay="135">Pequenos passos.</span><span className="hero-word" data-hero-motion="words" data-hero-delay="270">Grandes</span><span className="hero-word hero-last" data-hero-motion="words" data-hero-delay="405">descobertas<span className="title-dot">.</span></span></h1>
          <p className="hero-description" data-hero-motion="words" data-hero-delay="810">A infância tem pressa de descobrir.<br/>Aqui, cada passo vira uma história.</p>
          <div className="hero-actions"><a className="button" data-hero-motion="words" data-hero-delay="945" href="#escola">Conheça a escola</a><a className="text-link" data-hero-motion="words" data-hero-delay="1080" href={school.whatsapp} target="_blank" rel="noopener noreferrer">Vamos conversar <MessageCircle size={17} aria-hidden="true"/></a></div>
          <p className="hero-location" data-hero-motion="words" data-hero-delay="1215">{school.stages[0]} ao 5º ano <span>·</span> {school.location}</p>
        </div>
        <div className="hero-scene">
          <div className="hero-sun" data-hero-motion="pop" data-hero-delay="540" aria-hidden="true"/>
          <figure className="hero-main-photo" data-hero-motion="photo" data-hero-delay="675"><SchoolPhoto id="corrida-em-familia" alt="Criança e adulto em movimento na Corrida do Dia dos Pais da escola." priority/><figcaption>Corrida do Dia dos Pais</figcaption></figure>
          <figure className="hero-small-photo" data-hero-motion="photo" data-hero-delay="1350"><SchoolPhoto id="semana-maluca-amizade" alt="Duas crianças com cabelos criativos na Semana Maluca da escola." eager/><figcaption>Imaginar sem tamanho.</figcaption></figure>
          <PlaySticker/>
          <Trail className="hero-trail"/>
          <span className="hero-photo-note" data-hero-motion="words" data-hero-delay="1620">Registros reais da nossa comunidade</span>
        </div>
        <div className="hero-decorations" aria-hidden="true">
          {([['rainbow', 300, 189], ['kite', 251, 300], ['pencils', 297, 300], ['stars', 300, 216]] as const).map(([motif, width, height], index) => (
            <img key={motif} className={`hero-decoration hero-decoration-${motif}`}
              src={publicAsset(`/assets/decorations/${motif}.webp`)} alt=""
              width={width} height={height} decoding="async"
              data-hero-motion="pop" data-hero-delay={1890 + index * 135}/>
          ))}
        </div>
      </section>
      <div className="word-ribbon"><div className="ribbon-track" aria-hidden="true">{[0,1,2,3].map(i => <span key={i}>aprender <Flower/> brincar <Flower/> imaginar <Flower/> crescer <Flower/></span>)}</div><span className="sr-only">Aprender, brincar, imaginar, crescer.</span></div>
      <section id="escola" className="story-section">
        <div className="wrap story-grid">
          <div className="story-visual" data-photo-motion="bloom"><SchoolPhoto id="abraco-em-familia" alt="Pai e filha abraçados durante um evento da comunidade escolar."/><span className="photo-label">Afeto que acompanha.</span><Flower className="story-flower"/></div>
          <div className="story-copy"><h2 data-reveal>Amor no começo.<br/><em>Mundo pela frente.</em></h2><p className="large-copy" data-reveal>{school.positioning}</p><p data-reveal>{schoolEditorial.about}</p><p data-reveal>{schoolEditorial.intro}</p><a className="text-link" href={school.instagram} target="_blank" rel="noreferrer">Conheça nossa escola</a></div>
        </div>
        <Trail className="story-trail"/>
      </section>
      <section id="descobertas" className="discover-section">
        <div className="wrap"><div className="section-intro"><h2 data-reveal>É assim que<br/><em>a gente descobre.</em></h2><p data-reveal>Tem cor. Tem movimento. Tem imaginação.<br/>E histórias da escola para contar.</p></div>
          <div className="discovery-layout"><div className={`discovery-picture discovery-${discovery}`} data-photo-motion="rise"><div key={selected.photo} className="discovery-image"><SchoolPhoto id={selected.photo} alt={selected.alt}/></div><span key={`caption-${selected.photo}`} className="discovery-photo-label">{discovery === 1 ? 'Capa da publicação · Infantil I' : discovery === 2 ? 'Corrida do Dia dos Pais' : 'Semana Maluca · recorte do registro oficial'}</span><Flower className="discovery-flower"/></div>
            <div className="discovery-index">{schoolEditorial.discoveries.map((item,i) => {
              const expanded = i === discovery;
              return <div key={item.title} className={`discovery-item ${expanded ? 'selected' : ''}`}>
                <h3><button type="button" aria-expanded={expanded} aria-controls={`discovery-${i}`} onClick={() => setDiscovery(i)}>{item.title}<ChevronDown aria-hidden="true"/></button></h3>
                <div className="accordion-collapse" id={`discovery-${i}`} data-expanded={expanded} inert={!expanded} aria-hidden={!expanded}>
                  <div className="accordion-inner"><div className="discovery-text"><h4>{item.subtitle}</h4><p>{item.text}</p><a href={item.source} target="_blank" rel="noreferrer">Ver registro da escola</a></div></div>
                </div>
              </div>;
            })}</div>
          </div>
        </div>
      </section>
      <section className="stages-section"><div className="wrap"><h2 data-reveal>Crescer tem<br/><em>tantos caminhos.</em></h2><div className="stages-grid"><article className="stage infant" data-reveal><div className="stage-arch" aria-hidden="true"><span/><span/><span/></div><div><h3>{school.stages[0]}</h3><p>As primeiras descobertas.<br/>O começo de tantas histórias.</p><a href={school.whatsapp} target="_blank" rel="noopener noreferrer">Converse sobre as turmas</a></div></article><article className="stage fundamental" data-reveal><div className="step-shape" aria-hidden="true"><span/><span/><span/></div><div><h3>Ensino Fundamental</h3><p>Do 1º ao 5º ano.<br/>Novos horizontes a cada passo.</p><a href={school.instagram} target="_blank" rel="noreferrer">Conheça essa etapa</a></div></article></div></div></section>
      <section id="momentos" className="gallery-section"><div className="wrap"><div className="gallery-heading"><h2 data-reveal>A infância<br/><em>acontece aqui.</em></h2><div><Flower className="gallery-flower"/><p>Um álbum de ideias, encontros<br/>e momentos para guardar.</p></div></div><PhotoGallery/></div></section>
      <section className="community-section"><div className="wrap community-layout"><div className="community-copy"><h2 data-reveal>Juntos é<br/><em>mais bonito.</em></h2><p data-reveal>{schoolEditorial.community}</p><a className="button" href="https://www.instagram.com/p/DcHT8nZCUxI/" target="_blank" rel="noreferrer"><Instagram size={19}/> Veja esse encontro</a></div><figure className="community-photo" data-photo-motion="swing"><SchoolPhoto id="comunidade-reunida" alt="Famílias reunidas para a Corrida do Dia dos Pais da Escola Meus Primeiros Passos."/><figcaption>Um registro da nossa comunidade.</figcaption></figure><Trail className="community-trail"/></div></section>
      <ExplorePaths/>
      <section className="faq-section wrap"><h2 data-reveal>Antes do<br/><em>primeiro passo.</em></h2><div className="faq-list">{questions.map((q,i) => {
        const expanded = question === i;
        return <article key={q.question} className={expanded ? 'faq-open' : ''}>
          <h3><button type="button" aria-expanded={expanded} aria-controls={`faq-${i}`} onClick={() => setQuestion(expanded ? null : i)}>{q.question}<span className="faq-toggle-icon" aria-hidden="true"><Minus size={21}/><Plus size={21}/></span></button></h3>
          <div className="accordion-collapse" id={`faq-${i}`} data-expanded={expanded} inert={!expanded} aria-hidden={!expanded}><div className="accordion-inner"><p>{q.answer}{q.contact && <><br/><a className="faq-contact-link" href={school.whatsapp} target="_blank" rel="noopener noreferrer">Fale com a escola pelo WhatsApp</a></>}</p></div></div>
        </article>;
      })}</div></section>
      <section id="contato" className="contact-section"><div className="wrap contact-layout"><Flower className="contact-flower"/><h2 data-reveal>O próximo passo<br/><em>começa com um oi.</em></h2><div className="contact-bottom"><p>Vamos conhecer essa história de perto?<br/>Converse com a escola pelo WhatsApp.</p><a className="button contact-button" href={school.whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={21} aria-hidden="true"/> Diga oi pelo WhatsApp</a></div><Trail className="contact-trail"/></div></section>
    </main>
    <footer className="site-footer">
      <div className="footer-visit-band">
        <section id="localizacao" className="footer-visit wrap" aria-labelledby="visit-heading">
          <div className="footer-visit-info">
            <span className="footer-eyebrow"><MapPin size={18}/> Nosso cantinho em Gravatá</span>
            <h2 id="visit-heading">A próxima descoberta<br/><em>fica logo ali.</em></h2>
            <p>Conheça as duas unidades da Escola Meus Primeiros Passos em Gravatá.</p>
            <div className="school-location-list" role="group" aria-label="Unidades da escola">
              {school.locations.map((unit,index) => <article key={unit.id} className={`school-location-card ${locationIndex===index?'selected':''}`}>
                <button type="button" aria-pressed={locationIndex===index} aria-controls="school-map-region" onClick={() => setLocationIndex(index)} className="school-location-choice">
                  <span className="school-location-icon"><MapPin size={20} aria-hidden="true"/></span>
                  <span><strong>{unit.name} · {unit.neighborhood}</strong><span className="school-location-address">{unit.address}</span>{unit.reference&&<small>{unit.reference}</small>}</span>
                </button>
                <a className="school-location-route" href={unit.mapsUrl} target="_blank" rel="noopener noreferrer" aria-label={`Ver ${unit.name} no Google Maps`}>{unit.reference?"Ver região no mapa":"Ver localização no mapa"} <Navigation2 size={15} aria-hidden="true"/></a>
              </article>)}
            </div>
            <small className="address-source">Escola 02: localização por referência. Confirme o ponto exato com a escola antes da visita.</small>
            <div className="footer-visit-sticker" aria-hidden="true"><Heart size={26}/><span>Vem conhecer!</span></div>
          </div>
          <div id="school-map-region" role="region" className="school-map-region" aria-label={`Mapa da ${activeLocation.name}`}><SchoolMap key={activeLocation.id} location={activeLocation}/></div>
          <Flower className="footer-map-flower"/>
        </section>
      </div>
      <div className="footer-ribbon" aria-hidden="true"><div className="footer-ribbon-track">
        {[0,1,2,3].map(i=><span key={i}>imaginar <b>✳</b> aprender <b>✳</b> crescer <b>✳</b> descobrir <b>✳</b></span>)}
      </div></div>
      <div className="footer-core">
        <div className="wrap">
          <div className="footer-intro-line"><span>COM CARINHO, DE GRAVATÁ PARA O MUNDO</span><Flower className="footer-intro-flower"/></div>
          <p className="footer-statement">Todo grande sonho<br/><em>começa com um passo.</em></p>
          <div className="footer-main-grid">
            <div className="footer-identity">
              <div className="footer-logo-panel"><Brand/></div>
              <p>{school.positioning}<br/>Uma história de descobertas que começa aqui.</p>
              <div className="footer-education"><span>Educação Infantil</span><span>Ensino Fundamental · 1º ao 5º ano</span></div>
            </div>
            <nav className="footer-links" aria-label="Links do rodapé">
              <h2>Explore</h2>
              <a href="#escola">Nossa escola</a>
              <a href="#descobertas">Descobertas</a>
              <a href="#momentos">Nossos momentos</a>
              <a href="#localizacao">Onde estamos</a>
              <Link to="/portal">Portal do Professor</Link>
            </nav>
            <div className="footer-connect">
              <h2>Vamos conversar?</h2>
              <p>Fale com a equipe pelo WhatsApp e acompanhe o dia a dia da escola no Instagram.</p>
              <a className="footer-social-link footer-whatsapp-link" href={school.whatsapp} target="_blank" rel="noopener noreferrer">
                <span className="footer-social-icon"><MessageCircle size={22} aria-hidden="true"/></span>
                <span>Converse pelo WhatsApp<small>(81) 99421-9573</small></span>
              </a>
              <a className="footer-social-link" href={school.instagram} target="_blank" rel="noopener noreferrer">
                <span className="footer-social-icon"><Instagram size={22}/></span>
                <span>Nos acompanhe no Instagram<small>@escola_meus_primeiros_passos</small></span>
</a>
              <a className="footer-directions" href="#localizacao"><MapPin size={18}/> Como chegar às unidades</a>
            </div>
          </div>
        </div>
      </div>
      <div className="footer-bottom-band"><div className="wrap footer-bottom">
        <span>Escola Meus Primeiros Passos <b aria-hidden="true">✳</b> {school.location}</span>
        <a className="developer-credit" href="https://murilogabriel.com.br" target="_blank" rel="noopener noreferrer">
          <span className="developer-credit-copy">Desenvolvido por <strong>Murilo Gabriel</strong><small>murilogabriel.com.br</small></span>
</a>
      </div></div>
    </footer>
  </div></SiteMotion>;
}
