import './assets/fonts/fonts.css'
import './style.css'

const youtubeVideoId = 'M6te4xieQDg'
const THEME_KEY = 'lcd-theme'

function initThemeToggle() {
  const root = document.documentElement
  const saved = localStorage.getItem(THEME_KEY)
  if (saved === 'dark' || saved === 'light') {
    root.setAttribute('data-theme', saved)
  }

  const btn = document.querySelector<HTMLButtonElement>('#theme-toggle')
  if (!btn) return

  const currentTheme = (): 'dark' | 'light' => {
    const attr = root.getAttribute('data-theme')
    if (attr === 'dark' || attr === 'light') return attr
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }

  const syncLabel = () => {
    btn.textContent = currentTheme() === 'dark' ? 'Tema chiaro' : 'Tema scuro'
  }

  syncLabel()
  btn.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark'
    root.setAttribute('data-theme', next)
    localStorage.setItem(THEME_KEY, next)
    syncLabel()
  })
}

initThemeToggle()

const copyright = document.querySelector<HTMLParagraphElement>('.footer-copyright')
if (copyright?.firstChild) {
  copyright.firstChild.nodeValue = (copyright.firstChild.nodeValue ?? '').replace(/d{4}/, String(new Date().getFullYear()))
}

function loadYouTubeVideo() {
  const container = document.querySelector<HTMLDivElement>('#video-container')
  if (!container) return

  const iframe = document.createElement('iframe')
  iframe.src = `https://www.youtube-nocookie.com/embed/${youtubeVideoId}?autoplay=1`
  iframe.title = 'One of Us di Joan Osborne — lettore video di YouTube'
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
  iframe.referrerPolicy = 'strict-origin-when-cross-origin'
  iframe.allowFullscreen = true

  container.replaceChildren(iframe)
  iframe.focus()
}

document.querySelector<HTMLButtonElement>('#video-facade')?.addEventListener('click', loadYouTubeVideo)
