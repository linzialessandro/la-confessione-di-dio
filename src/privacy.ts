import './assets/fonts/fonts.css'
import './style.css'

const THEME_KEY = 'lcd-theme'
const root = document.documentElement
const saved = localStorage.getItem(THEME_KEY)
if (saved === 'dark' || saved === 'light') {
  root.setAttribute('data-theme', saved)
}

const btn = document.querySelector<HTMLButtonElement>('#theme-toggle')
if (btn) {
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
