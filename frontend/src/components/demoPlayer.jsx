import { FiExternalLink } from 'react-icons/fi';
import { videoLink } from '../lib/videoLink';

/**
 * Mostra a demonstração: vídeo da biblioteca do site (em loop, sem som) ou link próprio.
 * YouTube, Google Drive e Instagram tocam dentro da janela; outros links abrem em nova aba.
 */
export default function DemoPlayer({ demo, url, title, classPrefix = 'aluno-demo', linkClassName }) {
  const link = videoLink(url);
  return <>
    {demo && <div className={`${classPrefix}-video` + (demo.portrait ? ' is-portrait' : '')}>
      <video src={demo.video} poster={demo.poster} autoPlay loop muted playsInline aria-label={`Demonstração: ${demo.name}`} />
    </div>}
    {!demo && link?.embed && <div className={`${classPrefix}-video ${classPrefix}-embed` + (link.portrait ? ' is-portrait' : '')}>
      <iframe src={link.embed} title={`Demonstração: ${title}`} loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
    </div>}
    {!demo && link?.image && <div className={`${classPrefix}-video ${classPrefix}-gif`}>
      <img src={link.image} alt={`Demonstração: ${title}`} loading="lazy" decoding="async" />
    </div>}
    {url && (demo || (!link?.embed && !link?.image)) && <a className={linkClassName} href={url} target="_blank" rel="noopener noreferrer"><FiExternalLink aria-hidden="true" /> {demo ? 'Ver mais sobre a execução' : 'Ver como fazer'}</a>}
  </>;
}
