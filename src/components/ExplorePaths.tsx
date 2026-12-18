import { useState } from 'react';
import { MapPin, Camera, MessageCircle, Sparkles } from 'lucide-react';
import { explorePaths as paths } from '../config/school';
import { SchoolPhoto } from './SchoolPhoto';
import { Flower } from './PlayfulArt';

const icons = { map: MapPin, camera: Camera, message: MessageCircle };

export function ExplorePaths() {
  const [selected, setSelected] = useState(0);
  const active = paths[selected];
  return <section className="explore-section" aria-labelledby="explore-title">
    <div className="wrap explore-layout">
      <div className="explore-intro" data-reveal>
        <span className="explore-kicker"><Sparkles size={18}/> Um convite para descobrir</span>
        <h2 id="explore-title">Qual vai ser<br/><em>seu próximo passo?</em></h2>
        <p>Escolha por onde começar. Cada caminho revela um pouquinho mais dessa história.</p>
        <div className="explore-options" role="group" aria-label="Escolher caminho para explorar">
          {paths.map((path,index) => {
            const Icon = icons[path.icon];
            return <button key={path.name} type="button" aria-pressed={selected === index} className={selected === index ? 'explore-option selected' : 'explore-option'} onClick={() => setSelected(index)}>
            <Icon size={20}/><span>{path.name}</span><span className="explore-option-marker" aria-hidden="true"/>
          </button>;
          })}
        </div>
      </div>
      <div className="explore-card" data-photo-motion="lift">
        <div className="explore-art"><Flower className="explore-flower"/></div>
        <figure key={active.photo} className="explore-frame"><SchoolPhoto id={active.photo} alt={active.alt}/></figure>
        <div className="explore-card-content" key={active.title}>
          <span className="explore-card-eyebrow">{active.eyebrow}</span>
          <h3>{active.title}</h3>
          <p>{active.description}</p>
          {active.to.startsWith('#')
            ? <a href={active.to} className="explore-card-link">{active.action}</a>
            : <a href={active.to} target="_blank" rel="noopener noreferrer" className="explore-card-link">{active.action}</a>}
        </div>
      </div>
    </div>
  </section>;
}
