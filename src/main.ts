import './assets/fonts/fonts.css'
import './style.css'

const youtubeVideoId = 'M6te4xieQDg'

// The page content is static HTML (index.html); this script only adds behavior.

// Keep the footer year current, as the previous script-rendered footer did.
const copyright = document.querySelector<HTMLParagraphElement>('.footer-copyright')
if (copyright?.firstChild) {
  copyright.firstChild.nodeValue = (copyright.firstChild.nodeValue ?? '').replace(/\d{4}/, String(new Date().getFullYear()))
}

function loadYouTubeVideo() {
  const container = document.querySelector<HTMLDivElement>('#video-container')
  if (!container) return

  const iframe = document.createElement('iframe')
  iframe.src = `https://www.youtube-nocookie.com/embed/${youtubeVideoId}?autoplay=1`
  iframe.title = 'Lettore video di YouTube'
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
  iframe.referrerPolicy = 'strict-origin-when-cross-origin'
  iframe.allowFullscreen = true

  container.replaceChildren(iframe)
  iframe.focus()
}

document.querySelector<HTMLButtonElement>('#video-facade')?.addEventListener('click', loadYouTubeVideo)
