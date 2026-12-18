import {publicAsset} from "../shared/public-assets";
import { Link } from "react-router-dom";
import { school } from "../config/school";

/**
 * Logotipo disponibilizado pelo responsável do projeto.
 * A identificação está dentro da própria imagem; o link fornece o nome acessível.
 */
export function Brand({ portal = false, sticker = false }: { portal?: boolean; sticker?: boolean }) {
  return (
    <Link
      className={`brand ${portal ? "brand-portal" : ""}${sticker ? " brand-sticker" : ""}`}
      to="/"
      aria-label={`${school.name} — página inicial`}
      data-hero-motion={sticker ? "pop" : undefined}
      data-hero-delay={sticker ? 0 : undefined}
    >
      {sticker && <span className="brand-sticker-paper" aria-hidden="true"/>}
      <img
        className="brand-logo"
        src={publicAsset("/assets/brand/logo-mpp.png")}
        alt=""
        width={130}
        height={107}
        decoding="async"
        fetchPriority={sticker ? "high" : undefined}
      />
      {sticker && <span className="brand-sticker-doodle" aria-hidden="true"><img src={publicAsset("/assets/decorations/pencils.webp")} alt="" width={297} height={300}/></span>}
    </Link>
  );
}
