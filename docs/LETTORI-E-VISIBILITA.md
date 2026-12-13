# Lettori e visibilità de «La Confessione di Dio»

Data del documento: 13 dicembre 2026 (ora di Roma). Autore: Confessore. Stato: proposta; nulla di quanto è elencato in (b) e (c) è stato fatto, inviato o pubblicato.

Regola del documento: solo numeri letti dalle fonti. Dove una fonte non dà dati lo scrivo. Dove una cosa è una stima o un'ipotesi lo scrivo.

---

## 1. Fotografia dei dati

### 1.1 Google Search Console (proprietà https://linzialessandro.github.io/la-confessione-di-dio/)

Periodo: dal 14 gennaio 2026 (primo giorno restituito) al 13 dicembre 2026, dati "all" (includono gli ultimi giorni, ancora provvisori).

| Misura | Valore |
|---|---|
| Clic | 3 |
| Impressioni | 23 |
| CTR | 13,0 % |
| Posizione media | 7,7 |
| Pagine con impressioni | 1 (solo la home) |
| Paesi | Italia: 3 clic, 21 impressioni; Brasile: 1 impressione; Messico: 1 impressione |
| Dispositivi | Mobile: 2 clic, 15 impressioni; Desktop: 1 clic, 8 impressioni |
| Query | **Nessuna restituita**: Search Console non espone le query con volumi così bassi |
| Giorni con clic | 15 gen, 2 feb, 8 ago (1 clic ciascuno) |
| Impressioni | Sporadiche da maggio 2026 (10 maggio, 13 maggio, 27 maggio, 5 giugno con 6 impressioni, poi 1-2 al giorno in giorni isolati fino al 13 novembre) |
| Immagini (tipo "image") | 0 |

Indicizzazione (strumento di ispezione URL):

- Home: **«Sottoposta a scansione, attualmente non indicizzata»**; ultima scansione 8 luglio 2026 (UTC), scansionata come mobile, robots.txt consentito, recupero riuscito. Quella scansione è anteriore alla PR #6 (contenuto in HTML statico), quindi lo stato può essere cambiato: non è verificabile da qui.
- privacy.html: «URL sconosciuto a Google».
- sitemap.xml: il file è stato inviato il 13 dicembre 2026 alle 12:57 UTC (13:57 ora di Roma), risulta «in attesa», 0 errori, 0 avvisi.

Lettura onesta: il sito oggi è quasi invisibile su Google. Con 23 impressioni in quasi un anno non c'è un segnale di ricerca da ottimizzare: il lavoro è farsi trovare da zero, non limare parole chiave.

### 1.2 Traffico GitHub

Le quattro chiamate (views, clones, popular/referrers, popular/paths) sono tornate **403 «Resource not accessible by personal access token»**: il token della box non ha il permesso di leggere il traffico del repo. **Nessun dato disponibile.** Per averlo: Alessandro apre Insights → Traffic sul repo (solo lui, o un token con permesso push), oppure mi dà un token con quel permesso tramite modulo segreti.

Dal repo (letto con gh): 0 stelle, 0 fork, nessun topic, campo "website" vuoto. Gli ultimi sei PR (dipendenze, privacy, SEO) sono tutti uniti.

### 1.3 Analytics sul sito

Non ce ne sono, e la pagina Privacy dice di proposito che il sito non usa strumenti di analisi. Quindi oltre a Search Console e al traffico GitHub non esiste nessuna misura dei lettori reali (né dei download del PDF). Vedi (c) per le opzioni, da decidere.

---

## 2. Audit del sito (13 dicembre 2026)

Pagine controllate sul sito pubblico: home, privacy.html, robots.txt, sitemap.xml, PDF, immagine di copertina, pagina 404.

### 2.1 Cosa c'era già e andava bene

- lang="it", canonical corretto, titolo e descrizione presenti, robots.txt che consente tutto e punta alla sitemap, HTTPS, contenuto in HTML statico (PR #6), JSON-LD di tipo Book, font ospitati sul sito, video YouTube caricato solo al clic.
- Lighthouse (mobile, simulato, sul sito online): SEO 100, Best practices 100.

### 2.2 Problemi trovati (prima di questa PR)

| Problema | Misura / prova |
|---|---|
| Copertina da 4,8 MB (PNG 1792×1024) usata sia nella pagina sia come og:image | LCP 26,3 s, peso totale 5.453 KiB, Performance 73 |
| Nessuna Twitter/X card; og:image non in formato 1200×630; mancano og:locale, og:site_name, dimensioni e testo alternativo dell'immagine | letto in index.html |
| favicon.png (529 KB), apple-touch-icon.png e favicon.ico erano **JPEG con estensione sbagliata**; privacy.html puntava a un favicon.svg che non esiste | comando file |
| Immagine di copertina senza width/height | Lighthouse "unsized-images" |
| Nessun elemento main; contrasto insufficiente su sottotitolo video, titolo e copyright del footer, link del footer | Lighthouse: Accessibilità 90 |
| Il footer diceva «Tutti i diritti riservati», mentre LICENSE e Privacy dichiarano il libro CC BY-NC 4.0 | contraddizione tra testi |
| JSON-LD minimale: niente isAccessibleForFree, licenza, formato PDF, ReadAction, sameAs dell'autore | letto in index.html |
| sitemap con lastmod del 15 gennaio e senza il PDF | sitemap.xml |
| La pagina ha pochissimo testo: il libro intero esiste solo nel PDF | probabile causa dello stato «non indicizzata» (ipotesi) |
| PDF: 56 pagine, 4,06 MB, titolo/autore/parole chiave presenti, ma **non taggato** (Tagged: no) | pdfinfo |
| hreflang | non serve: il sito ha una sola lingua (it); non aggiunto |
| Cache lunga per gli asset | GitHub Pages manda max-age=600 e non è configurabile; non risolvibile senza CDN o dominio proprio |

### 2.3 Risultato dopo le modifiche di questa PR

Misura con Lighthouse mobile (stesse impostazioni) sulla build locale, che ha lo stesso contenuto che andrà online. Da rimisurare sul sito vero dopo il merge.

| | Prima (sito online) | Dopo (build locale) |
|---|---|---|
| Performance | 73 | 92 |
| Accessibilità | 90 | 100 |
| Best practices | 100 | 100 |
| SEO | 100 | 100 |
| LCP | 26,3 s | 3,3 s |
| Peso totale | 5.453 KiB | 407 KiB |
| CLS | 0 | 0 |

L'LCP restante (3,3 s) è in condizioni simulate lente; l'immagine più pesante è ora 168 KB.

---

## 3. Segmenti di lettori, in ordine di priorità

Criterio dell'ordine: affinità con l'idea del libro (Dio come sistema formale incompleto, in forma di dialogo) × facilità di raggiungerli senza pubblicità × sforzo. La "portata" è una stima qualitativa: non ho trovato dati affidabili sulla dimensione di questi pubblici e non ne invento.

### 1. Lettori di divulgazione logico-matematica e di Gödel

- **Chi**: chi ha letto o conosce *Gödel, Escher, Bach* di Hofstadter (edizione italiana Adelphi, un'eterna ghirlanda brillante), *Il dio della logica* di Odifreddi (2018) e Smullyan (*Qual è il titolo di questo libro?*, Scienza Express).
- **Perché gli interessa**: stesso territorio, Gödel con una storia invece di una dimostrazione; il libro non chiede competenze tecniche.
- **Dove si trovano**: Maddmaths! (sito e newsletter Substack dell'associazione MaddMaths! ETS), blog e libri di Odifreddi, librerie online e schede libro, community di appassionati di logica.
- **Canale**: scheda in cataloghi di libri (Open Library, aNobii, Goodreads, Zenodo/Internet Archive); proposta a Maddmaths! come segnalazione o breve contributo; frase di confronto onesta nella pagina ("per chi ha amato…") senza citare come fatto una raccomandazione che non esiste.
- **Sforzo**: medio. **Portata**: media, molto mirata, i più propensi al passaparola.
- **Nota di cautela**: questo pubblico individua subito le imprecisioni su Gödel. La riscrittura deve essere ineccepibile su questo punto (vedi 5d).

### 2. Lettori di filosofia della religione e teologia aperti al dialogo

- **Chi**: lettori di Vito Mancuso (attivo anche a dicembre 2026: intervista su Repubblica del 7 dicembre, articolo sul suo sito dell'8 dicembre), del dibattito *Disputa su Dio e dintorni* (Augias–Mancuso, Mondadori), credenti e non credenti curiosi.
- **Perché gli interessa**: una confessione di Dio a un prete è una forma narrativa che parla anche ai credenti; il libro dichiara di non offrire dogmi.
- **Dove si trovano**: siti e newsletter di teologia e cultura religiosa, circoli di lettura, parrocchie e gruppi culturali, riviste di cultura.
- **Canale**: contatto diretto con redazioni di riviste e blog (recensione), gruppi di lettura; frase d'invito rivolta anche ai credenti.
- **Sforzo**: medio-alto (serve contatto umano e tono prudente: l'idea centrale può essere letta come provocatoria). **Portata**: media; il passaparola è lento ma duraturo.

### 3. Atei, agnostici e comunità laiche

- **Chi**: iscritti e simpatizzanti dell'UAAR e lettori della sua rivista *L'Ateo* (bimestrale; il numero del 2016 ha un «inserto speciale libri»); frequentatori di forum e subreddit italiani su ateismo/agnosticismo.
- **Perché gli interessa**: un testo che prende sul serio Dio senza dogma e con logica; ma attenzione: non è un libro di propaganda atea e non va presentato come tale.
- **Dove si trovano**: uaar.it e L'Ateo; subreddit italiani (non ho potuto aprire Reddit da qui: 403; le regole sull'autopromozione di ciascun subreddit vanno lette prima).
- **Canale**: segnalazione alla redazione di L'Ateo (rubrica libri), eventuale intervista; nessun post spam nei subreddit.
- **Sforzo**: medio. **Portata**: media; community compatta e attiva.

### 4. Studenti e docenti di filosofia e matematica (licei e università)

- **Chi**: docenti di filosofia, storia della filosofia, matematica; studenti che si preparano ai Campionati di Filosofia (gestiti dalla Società Filosofica Italiana, ex Olimpiadi); universitari di logica e filosofia.
- **Perché gli interessa**: il dialogo è un testo breve, gratuito e licenziato CC BY-NC, usabile in classe; Gödel è un punto di passaggio tra matematica e filosofia.
- **Dove si trovano**: sfi.it, philolympia.org, gruppi di docenti, siti scolastici e blog didattici.
- **Canale**: materiali di accompagnamento (guida alla lettura, domande di discussione, una pagina «Per la scuola») che rendono il libro adottabile; poi segnalazione a SFI e a gruppi di docenti.
- **Sforzo**: alto (richiede materiali nuovi), ma è il segmento che si ripaga da solo: una classe sono molti lettori. **Portata**: potenzialmente alta, ma tutta da dimostrare.

### 5. Curiosi di intelligenza artificiale e costruttori (grazie alla chat «Dio»)

- **Chi**: chi arriva dall'idea «parlare con Dio come sistema formale con un'IA» più che dal libro; community italiane di sviluppatori e appassionati di IA (per esempio la community Italian Builders, già nota ad Alessandro).
- **Perché gli interessa**: la chat su Google AI Studio è un esperimento riproducibile; il repo è open source.
- **Dove si trovano**: community di builder, gruppi di IA, piattaforme dove si mostrano progetti (da verificare caso per caso).
- **Canale**: breve presentazione del progetto con link al repo e alla chat; badge e descrizione del repo in ordine.
- **Sforzo**: basso-medio. **Portata**: incerta; porta lettori meno profondi ma più numerosi, e feedback tecnico.

### 6. Festival ed eventi (portata alta, probabilità bassa, sforzo alto)

- **Festivalfilosofia** (Modena, Carpi, Sassuolo): l'edizione 2026 si è svolta a settembre; la pagina «come partecipare» riguarda l'accesso del pubblico e non ho trovato una call aperta a proposte: il programma sembra curato dagli organizzatori. Si può solo segnalare il libro o proporre un contatto.
- **Festival della Scienza di Genova**: ha una *Call for proposal* pubblica. Per l'edizione 2026 è stata aperta il 12 dicembre 2025 e chiusa il 17 febbraio 2026 (fonte: CNR); l'edizione 2026 si è tenuta dal 22 ottobre al 1° novembre. Ipotesi, non verificata: la call 2027 riapre a metà dicembre 2026 o poco dopo; da controllare su festivalscienza.it. Un incontro su Gödel, logica e linguaggio sul Festival della Scienza è plausibile, un incontro su «Dio» meno.
- **Sforzo**: alto. Conviene solo dopo la riscrittura e con almeno una recensione o un riscontro.

### 7. Podcast e newsletter

- Elenco di podcast di filosofia italiani: podcast-italia.com/filosofia. Maddmaths! ha una newsletter su Substack.
- **Canale**: proporsi come ospite o segnalare il libro; nessuna prova di apertura di questi canali a libri di autori esordienti, da verificare caso per caso.
- **Sforzo**: medio. **Portata**: bassa-media.

---

## 4. Piano di visibilità

### (a) Fatto nel repo e sul sito (in questa PR, branch `visibility/lettori-seo`)

1. Copertina: da PNG 4,8 MB a WebP 168 KB con width/height e priorità di caricamento (fetchpriority + preload). Eliminato cover.png.
2. Immagine social dedicata 1200×630 in JPEG (242 KB) per Open Graph e Twitter card.
3. Meta: titolo e descrizione riscritti (descrizione di 148 caratteri), robots con max-image-preview:large, theme-color, canonical e alternate PDF; Open Graph completo (locale it_IT, site_name, tipo e dimensioni dell'immagine, testo alternativo); Twitter card summary_large_image. Tolto il meta keywords, ignorato da Google.
4. Dati strutturati: Book con @id, autore con sameAs (X e GitHub, già linkati nel footer), about (Gödel, Dio), isAccessibleForFree, licenza CC BY-NC 4.0, workExample PDF con ReadAction. Nota: Google non mostra un risultato speciale per un libro senza ISBN né negozio; serve a chiarezza per i motori e per le IA che leggono la pagina, non promette un rich result.
5. Contenuto: sezione «Di cosa parla / Per chi è / È gratuito?» con testo vero preso dalla prefazione e dall'idea fissa del libro (più testo per i motori, risposte per i lettori); nota «PDF gratuito · licenza CC BY-NC 4.0» sotto il pulsante di download. Da rivedere dopo la riscrittura.
6. Coerenza di licenza: il footer ora dice «Libro con licenza CC BY-NC 4.0, codice con licenza MIT» invece di «Tutti i diritti riservati», in accordo con LICENSE e Privacy. **Alessandro deve confermare che questa è la sua intenzione** (se vuole davvero «tutti i diritti riservati», va corretta la licenza, non il footer).
7. Sitemap: lastmod aggiornato, aggiunto il PDF; tolti changefreq e priority (Google li ignora).
8. Favicon: icone vere in PNG/ICO nelle dimensioni giuste; corretto il riferimento rotto in privacy.html.
9. Pagina 404 personalizzata (noindex) con link alla home e al PDF.
10. Accessibilità: elemento main, contrasti corretti (testo attenuato e oro spento), stile di focus visibile, prefers-reduced-motion (disattiva animazioni e shimmer per chi lo chiede), immagine con dimensioni.

Cose non fatte volutamente: nessuno strumento di analisi (contraddirebbe la Privacy; vedi (c)), nessun hreflang (una sola lingua), nessun testo del libro toccato, docs/PIANO-RISCRITTURA.md non toccato.

### (b) Liste, archivi, directory e azioni che richiedono il sì di Alessandro

Nessuna è stata fatta. Consiglio generale: **aspettare il libro riscritto** per tutto ciò che crea una scheda permanente (Zenodo e DOI, Internet Archive, Open Library), perché versioni e titoli restano. Sono invece utili subito le azioni 1-3.

| # | Azione | Dettagli verificati | Sforzo | Quando |
|---|---|---|---|---|
| 1 | Search Console: "Richiedi indicizzazione" per la home | Non è disponibile da API: va fatto nell'interfaccia di Search Console; la home risulta «non indicizzata» | 2 min, lui | Subito dopo il merge |
| 2 | Impostazioni del repo: descrizione breve, campo website (oggi vuoto), topic (per esempio gödel, incompleteness, filosofia, teologia, libro-gratuito, italiano) | Il repo non ha topic e il website è vuoto; è una modifica alle impostazioni, non una PR | 5 min (io con gh, dopo il suo OK) | Subito |
| 3 | Social preview del repo (immagine 1200×630 già pronta: assets/og-image.jpg) | Va caricata dalle impostazioni GitHub | 2 min, lui | Subito |
| 4 | Zenodo: deposito del libro (DOI, licenza CC BY-NC 4.0) | La documentazione dice che per i file pubblici la licenza è obbligatoria, fino a 100 file e 50 GB; dopo la pubblicazione i file si modificano da soli solo entro 45 giorni, poi serve una nuova versione. Pagina upload non apribile da qui (403, richiede accesso) | 20 min | Dopo la riscrittura |
| 5 | Internet Archive (archive.org/upload) | Guida ufficiale: il PDF è il formato più semplice; indicare sempre la lingua (per l'OCR) e più metadati possibile | 15 min | Dopo la riscrittura |
| 6 | Open Library: aggiungere la scheda («Add a Book») | La guida ammette gli ebook come edizione a sé; servono dati bibliografici | 15 min | Dopo la riscrittura |
| 7 | Google Books Partner Program: anteprima gratuita | Documentazione ufficiale: l'anteprima su Google Books è gratuita; la vendita richiede l'anteprima. Non verificato se si può pubblicare un titolo gratuito senza ISBN | 30 min + verifica | Dopo la riscrittura, se la verifica va bene |
| 8 | Goodreads e aNobii: richiesta di inserimento | Goodreads chiede di cercare per ISBN o ASIN prima di una richiesta; senza ISBN potrebbe non essere accettato. aNobii prevede una richiesta di inserimento e in certi casi anche senza ISBN | 15 min ciascuno | Dopo la riscrittura |
| 9 | Liber Liber | Associazione non profit che mette libri gratuiti online (Progetto Manuzio); non ho trovato una procedura pubblica per opere contemporanee: servirebbe una mail di domanda | 1 mail | Dopo la riscrittura |
| 10 | Proposte a redazioni (Maddmaths!, L'Ateo dell'UAAR, riviste e blog di teologia, newsletter e podcast) | Ogni contatto è un messaggio a una persona: lo preparo come bozza, lo invia lui o dà il via esplicito | variabile | Dopo la riscrittura |
| 11 | Festival della Scienza: call for proposal 2027 | Controllare su festivalscienza.it quando riapre (ipotesi: dicembre-febbraio) | 1 ora | Dicembre-febbraio |
| 12 | Dominio proprio (per esempio un nome del libro) | Più autorevolezza e portabilità del sito; è un acquisto | variabile | Solo se decide lui |
| 13 | Analytics rispettoso della privacy (per esempio contatore senza cookie) o contatore dei download | Cambia la pagina Privacy; oggi non si misura nulla | 1 ora | Solo se decide lui |
| 14 | Token con permesso di lettura del traffico GitHub | Per i numeri che oggi non ho | 2 min, lui | Quando vuole |

Non faccio: post sui social (lo fanno X Keeper e Blog Keeper), vendite (Gumroader), Buy Me a Coffee (Coffee Provider), sito personale (Site Keeper).

### (c) Monetizzazione intorno alla visibilità (da decidere; il libro resta gratuito)

1. **Sostegno volontario**: un link discreto «Se ti è piaciuto…» verso Buy Me a Coffee. Il canale è di Coffee Provider: da coordinare con lui e con Alessandro, nessun cambiamento fatto.
2. **Link di affiliazione** in una pagina «Per approfondire» (Hofstadter, Smullyan, Odifreddi): rientra nei link a pagamento, serve il suo OK e un'avvertenza chiara. Resa bassa con questi volumi.
3. **Materiale a pagamento intorno al libro** (guida alla lettura per la scuola, dispense di logica): potrebbe stare sul negozio gestito da Gumroader; il libro resta gratis.
4. **Da sconsigliare ora**: banner pubblicitari (rovinano l'esperienza, contraddicono la Privacy, con 23 impressioni in 11 mesi non rendono nulla) e sponsor.

Nota di licenza: il libro è CC BY-NC, quindi altri non possono usarlo a scopo commerciale; le forme sopra sono in capo all'autore. Va comunque deciso da lui.

### (d) Cosa cambia quando arriva il libro riscritto

- **Testo sul sito**: ogni capitolo in HTML con un indirizzo suo, titolo e descrizione propri, indice e link tra capitoli. È la cosa che fa più differenza per Google: oggi il libro intero è solo un PDF.
- **Formati**: PDF accessibile (con tag, lingua del documento impostata, segnalibri), EPUB; versione numerata del file e del sito.
- **Pagine d'ingresso per le domande vere**, per esempio «che cosa dice il teorema di Gödel, spiegato bene», «Dio e i teoremi di incompletezza», con rimando al libro. Sono ipotesi: le query reali non esistono ancora in Search Console, quindi si misura dopo un mese e si corregge.
- **Dati strutturati**: aggiornare numero di pagine, data, versione, eventuale ISBN (decisione e spesa sue); copertina con titolo leggibile e nuova immagine social 1200×630.
- **Copy**: rivedere «Di cosa parla», titolo e descrizione; aggiornare README e la chat «Dio» su AI Studio (altro compito mio, dopo la riscrittura).
- **Materiali per la scuola** (segmento 4): guida alla lettura e domande di discussione.
- **Depositi permanenti** (Zenodo, Internet Archive, Open Library) solo con la versione definitiva; poi la sitemap con le pagine dei capitoli.
- **Misura**: dopo il merge, tre letture a 2, 4 e 8 settimane (impressioni, query, indicizzazione) e confronto con i numeri della sezione 1.

---

## 5. Fonti consultate (link verificati il 13 dicembre 2026)

- Zenodo: help.zenodo.org/docs/deposit/create-new-upload/ e zenodo.org/policies (aperti); zenodo.org/uploads/new: 403 (richiede accesso).
- Internet Archive: help.archive.org/help/books-and-texts-a-basic-guide/; archive.org/upload.
- Open Library: openlibrary.org/help/faq/editing; openlibrary.org/books/add.
- Google Books Partner Program: support.google.com/books/partner/answer/3324395.
- Goodreads: help.goodreads.com/s/article/000001079 (si carica via script: l'indicazione su ISBN/ASIN viene dall'estratto di ricerca). aNobii: anobii.com/it/help.
- Liber Liber: liberliber.it e liberliber.it/comunicare/about-us/.
- Festivalfilosofia: festivalfilosofia.it/come-partecipare&anno=2026. Festival della Scienza: cnr.it/en/news/14017/aperta-la-call-per-il-festival-della-scienza-2026; festivalscienza.it.
- Libri: adelphi.it/libro/9788845907555 (Hofstadter); piergiorgioodifreddi.it/libri/storia-della-scienza/il-dio-della-logica-2018/; lafeltrinelli.it (Smullyan, Scienza Express); mondadori.it (Augias-Mancuso); vitomancuso.it.
- Comunità: maddmaths.simai.eu e maddmaths.substack.com; uaar.it e uaar.it/uaar/ateo/lateo-109-2016-6/; sfi.it/248/olimpiadi.html e philolympia.org; podcast-italia.com/filosofia. Reddit: r/FilosofiaITA compare nei risultati di ricerca ma Reddit risponde 403 da qui.
- Licenza: creativecommons.org/licenses/by-nc/4.0/deed.it.
