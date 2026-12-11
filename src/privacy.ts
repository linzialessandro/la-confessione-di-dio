import './assets/fonts/fonts.css'
import './style.css'

const licenseFile = import.meta.env.BASE_URL + 'LICENSE.txt'

const app = document.querySelector<HTMLDivElement>('#app')!

function PrivacyPage() {
    return `
    <div class="app-wrapper">
      <section class="section section-dark" style="min-height: 100vh; display: flex; align-items: center; justify-content: center;">
        <div class="container" style="max-width: 800px; text-align: center;">
          <header style="margin-bottom: var(--space-xl);">
            <h1 class="title-main" style="font-size: clamp(2rem, 5vw, 3.5rem);">Privacy Policy</h1>
            <p class="title-sub">Trasparenza e Fiducia</p>
          </header>
          
          <div class="description" style="margin: 0 auto; text-align: left; background: var(--color-bg-card); padding: var(--space-lg); border-radius: 8px; border: 1px solid rgba(201, 162, 39, 0.1);">
            <p style="margin-bottom: var(--space-md);">
              <strong>Cookie e tracciamento:</strong> Questo sito non utilizza cookie propri né strumenti di analisi.
              I caratteri tipografici sono serviti direttamente da questo sito.
            </p>

            <p style="margin-bottom: var(--space-md);">
              <strong>Video di YouTube:</strong> La sezione "Musica per la Riflessione" della home mostra un'anteprima di un video di YouTube,
              con immagine e caratteri serviti da questo sito. Il video si carica dai server di YouTube (Google), nella modalità
              di protezione della privacy di YouTube, solo dopo che fai clic sull'anteprima.
              Da quel momento il tuo indirizzo IP e informazioni sul browser vengono trasmessi a Google, e YouTube può impostare
              cookie sul tuo dispositivo. L'utilizzo di questi dati è regolato dalla
              <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" style="color: var(--color-gold); text-decoration: underline;">Privacy Policy di Google</a>.
            </p>

            <p style="margin-bottom: var(--space-md);">
              <strong>Hosting:</strong> Il sito è ospitato su GitHub Pages. GitHub (Microsoft) tratta dati tecnici,
              come gli indirizzi IP, per fornire le pagine, come descritto nell'
              <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener noreferrer" style="color: var(--color-gold); text-decoration: underline;">informativa sulla privacy di GitHub</a>.
            </p>

            <p style="margin-bottom: var(--space-md);">
              <strong>Titolare del trattamento:</strong> Il titolare è Alessandro Linzi, contattabile all'indirizzo
              <a href="mailto:alessandro.linzi.phd@icloud.com" style="color: var(--color-gold); text-decoration: underline;">alessandro.linzi.phd@icloud.com</a>.
              Ai sensi del GDPR hai il diritto di accedere ai tuoi dati personali, di ottenerne la rettifica o la cancellazione,
              di ottenerne la limitazione del trattamento o di opporti al trattamento, e alla portabilità dei dati;
              puoi esercitare questi diritti scrivendo a quell'indirizzo.
            </p>

            <p style="margin-bottom: var(--space-md);">
              <strong>Link esterni:</strong> I link esterni, compreso quello della sezione "Dialogo con Dio" verso <em>Google AI Studio</em>,
              portano a siti di terzi, che hanno proprie informative sulla privacy.
            </p>

            <div style="margin-top: var(--space-xl); padding-top: var(--space-md); border-top: 1px solid rgba(255,255,255,0.1);">
              <h3 style="color: var(--color-gold-dim); margin-bottom: var(--space-sm); font-family: var(--font-display);">Licenza</h3>
              <p style="font-size: 0.95rem;">
                Questo progetto adotta un modello a doppia licenza: il <strong>codice sorgente</strong> del sito è Open Source sotto licenza <strong>MIT</strong>, mentre il <strong>libro "La Confessione di Dio"</strong> e le opere creative associate sono protetti da licenza <strong>Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)</strong>.
                <br>
                <a href="${licenseFile}" target="_blank" class="btn btn-primary" style="margin-top: var(--space-md); font-size: 0.8rem; padding: 0.5rem 1rem;">
                  Vedi File LICENSE
                </a>
              </p>
            </div>
          </div>

          <div style="margin-top: var(--space-xl);">
            <a href="./" class="footer-link" style="color: var(--color-gold);">
              ← Torna alla Home
            </a>
          </div>
        </div>
      </section>
    </div>
  `
}

app.innerHTML = PrivacyPage()
