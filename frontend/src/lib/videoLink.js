// Reconhece links de vídeo para tocar dentro do app (sem sair da tela) e mostrar miniatura.
// YouTube (watch, youtu.be, shorts), Google Drive (arquivo compartilhado) e Instagram (post/reel).
// GIFs/imagens (.gif, .webp, .png, .jpg) aparecem direto no app. Outros links https abrem em nova aba.
const YT = /^(?:www\.|m\.)?(?:youtube\.com|youtube-nocookie\.com)$/i;

export function videoLink(url) {
  let parsed;
  try { parsed = new URL(String(url || '').trim()); } catch { return null; }
  if (parsed.protocol !== 'https:') return null;
  const host = parsed.hostname.toLowerCase();
  let id;
  if (host === 'youtu.be') id = parsed.pathname.split('/')[1];
  else if (YT.test(host)) id = parsed.searchParams.get('v') || parsed.pathname.match(/^\/(?:shorts|embed|live)\/([^/?#]+)/)?.[1];
  if (id && /^[A-Za-z0-9_-]{6,20}$/.test(id)) {
    const portrait = /\/shorts\//.test(parsed.pathname);
    return { kind: 'youtube', label: 'YouTube', portrait, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      embed: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&playsinline=1&rel=0` };
  }
  if (host === 'drive.google.com') {
    const file = parsed.pathname.match(/\/file\/d\/([A-Za-z0-9_-]{10,})/)?.[1] || parsed.searchParams.get('id');
    if (file && /^[A-Za-z0-9_-]{10,}$/.test(file)) return { kind: 'drive', label: 'Google Drive', portrait: false, thumb: null, embed: `https://drive.google.com/file/d/${file}/preview` };
  }
  if (host === 'www.instagram.com' || host === 'instagram.com') {
    const post = parsed.pathname.match(/^\/(?:[^/]+\/)?(?:p|reel|reels|tv)\/([A-Za-z0-9_-]{5,})/)?.[1];
    if (post) return { kind: 'instagram', label: 'Instagram', portrait: true, thumb: null, embed: `https://www.instagram.com/p/${post}/embed/` };
  }
  // GIF/imagem de demonstração (ex.: banco de GIFs servido pelo jsDelivr): mostra direto no app.
  if (/\.(gif|webp|png|jpe?g)$/i.test(parsed.pathname)) return { kind: 'image', label: 'GIF', portrait: false, thumb: parsed.href, embed: null, image: parsed.href };
  return { kind: 'link', label: host.replace(/^www\./, ''), portrait: false, thumb: null, embed: null };
}
