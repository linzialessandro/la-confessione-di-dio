# Piano di riscrittura — *La Confessione di Dio*

Stato: piano (passo 1). Il libro non è ancora stato riscritto. Questo file descrive che cosa cambia, perché, e come verrà prodotto il nuovo PDF.
Data: 13 dicembre 2026. Autore del piano: Confessore (l'agente che cura il libro per Alessandro Linzi).

Il file gemello \`docs/LETTORI-E-VISIBILITA.md\` (lettori e visibilità) arriva in una PR separata; questo piano non tocca il SEO del sito.

---

## 0. I tre punti fissi

Nulla in questo piano li piega:

1. **Il formato a dialogo.** Il libro resta un dialogo tra Dio e un prete, con soliloqui di Dio durante le pause. Nessun capitolo diventa saggio in prosa.
2. **L'italiano** come lingua del libro.
3. **L'idea centrale:** Dio *è* ciò che è stato detto o scritto su di lui, cioè un sistema formale; come ogni sistema formale abbastanza forte, è incompleto e deve fare i conti con Gödel.

Tutto il resto (struttura, personaggi, titoli, apparati, impaginazione) è aperto.

---

## 1. Che cosa c'è oggi

### 1.1 File e produzione del PDF

- Il libro esiste **solo come PDF**: \`public/assets/la-confessione-di-dio.pdf\` (56 pagine A4, 4,1 MB, circa 15.400 parole).
- **Il sorgente LaTeX non è nel repo.** I metadati del PDF dicono \`Creator: LaTeX with hyperref\`, \`Producer: xdvipdfmx\`, cioè XeLaTeX, compilato il 10 dicembre 2025. La classe è \`book\` senza localizzazione italiana: nel PDF compaiono "Contents" e "Chapter 1".
- Il PDF è un file statico: Vite lo copia da \`public/\` in \`dist/\`, e \`.github/workflows/deploy.yml\` pubblica \`dist/\` su GitHub Pages a ogni push su \`main\`. Nessun passo di build compila il libro.
- Il sito (\`index.html\`, statico; \`src/main.ts\` aggiunge solo il video su click) linka il PDF con \`%BASE_URL%assets/la-confessione-di-dio.pdf\` e la chat "Dio" su Google AI Studio.
- Licenza: codice MIT, opere creative CC BY-NC 4.0 (\`LICENSE.md\`).

### 1.2 Struttura attuale

Prefazione dell'autore, poi otto capitoli. Ognuno ha un "Dialogo di apertura" su un peccato e una "Riflessione di Dio" da solo, mentre il prete è in pausa.

| Cap. | Titolo (da saggio) | Peccato | Contenuto reale |
|---|---|---|---|
| 1 | Introduzione: Il divino e il linguaggio | Superbia | Dio si dichiara "sistema costruito" da voi; lunga autocommiserazione |
| 2 | Sistemi formali e linguaggio umano | Invidia | Invidia della libertà umana; catalogo di arte e matematica (Michelangelo, Dante, Beethoven, Eulero, Riemann) |
| 3 | I teoremi di incompletezza | Accidia | Enunciato (impreciso) dei due teoremi; il prete va in bagno |
| 4 | Il divino come produzione del sistema formale | Vanità | Dio come "prodotto"; Bibbia, Corano, buddhismo, politeismi |
| 5 | L'incompletezza come motore della conoscenza | Menzogna | Paradosso del mentitore; Nietzsche, Gödel, Buddha |
| 6 | Critica alla trascendenza tradizionale | Avarizia | La trascendenza come tesoro trattenuto |
| 7 | Dio e tecnologia: nuove prospettive | Ira | Ira per la voce data a Dio dall'IA |
| 8 | Conclusioni: L'uomo, i sistemi e l'infinito | Gola | Penitenze, preghiera in versi, riflessione finale del prete, invito alla chat |

---

## 2. Diagnosi

### 2.1 Che cosa funziona (e resta)

- **La premessa.** Un Dio che si confessa perché scopre di essere una teoria formale è un'idea forte e rara. Hofstadter ha usato il dialogo per spiegare Gödel; nessuno, che io sappia, ha messo Gödel in bocca a Dio in confessionale.
- **Le pause banali.** Caffè, bagno, pranzo: il contrasto tra il sublime e il fisiologico è la cosa più viva del libro. Va sviluppato, non tolto.
- **Il finale del prete.** Patatine e vino rosso portati ai genitori al cimitero: è un finale vero, umano, inatteso. Resta, preparato meglio (il lettore deve sapere prima chi erano i genitori).
- **La meraviglia matematica del cap. 2** (Eulero, i primi, Riemann, le geometrie non euclidee): è il punto in cui la voce si accende.
- **La chat "Dio"** come continuazione del dialogo fuori dal libro.

### 2.2 Problemi di struttura

1. **I titoli non corrispondono ai capitoli.** "Introduzione", "Critica alla trascendenza", "Conclusioni" sono titoli da saggio su capitoli che sono dialoghi.
2. **I peccati non sono i sette vizi capitali.** Vanità e Menzogna non ci sono nell'elenco canonico (superbia, avarizia, lussuria, invidia, gola, ira, accidia); manca la lussuria. Chi conosce la tradizione se ne accorge alla terza pagina.
3. **Non c'è un arco.** Ogni capitolo ripete lo stesso movimento: "ho nascosto la mia incompletezza, dipendo da voi, devo cambiare". Alla fine Dio non sa nulla che non sapesse nel cap. 1. Anche il prete non cambia fino all'ultima pagina.
4. **La logica è concentrata in due pagine (13–14)** e poi evocata a parole ("sono un sistema formale", "incompletezza" 42 volte) senza che nulla si muova. Il libro promette Gödel e consegna un'atmosfera.
5. **Il prete non ha una vita.** Non sappiamo chi sia, perché sia lui, che cosa rischi.

### 2.3 Problemi di logica (da correggere tutti)

- **p. 10:** "ogni sistema formale abbastanza complesso è incompleto". Non è la complessità: servono coerenza, assiomatizzazione effettiva (ricorsiva) e capacità di rappresentare un po' di aritmetica. Senza l'ipotesi di assiomatizzazione effettiva il teorema è falso (la teoria di tutte le verità aritmetiche è completa).
- **pp. 13–14, primo teorema:** manca l'ipotesi che gli assiomi siano elencabili da una procedura meccanica; manca la distinzione tra la versione di Gödel (ω-coerenza) e quella di Rosser (basta la coerenza).
- **p. 14, secondo teorema:** "nessun sistema abbastanza coerente". La coerenza non ha gradi. L'enunciato corretto: se T è coerente, ricorsivamente assiomatizzata e contiene abbastanza aritmetica, allora T non dimostra Con(T).
- **p. 14, il prete conclude** che Dio "non può affermare di essere o non essere un sistema come quello del primo teorema". È una confusione: essere ricorsivamente assiomatizzato e contenere l'aritmetica sono proprietà che si verificano; ciò che resta fuori portata è la coerenza.
- **p. 26:** il paradosso del mentitore viene presentato come il cuore di Gödel. L'enunciato di Gödel dice "non sono dimostrabile", non "sono falso". Il mentitore porta invece a Tarski (la verità non è definibile nel sistema). È la confusione più diffusa nella divulgazione, e il libro la ripete.
- **pp. 27–28:** si dice che la scoperta dell'incompletezza ha "distrutto" Gödel e lo ha fatto morire "nella paura". Non è documentato. Gödel morì a Princeton nel 1978 per denutrizione legata a un disturbo di personalità (si veda la biografia di Dawson); non c'è prova di un nesso con i teoremi. E manca l'ironia vera: Gödel era teista e scrisse una prova ontologica dell'esistenza di Dio.
- **p. 27:** Nietzsche viene letto come rabbia contro Dio. In *La gaia scienza* §125 è l'uomo folle che annuncia che "noi" abbiamo ucciso Dio: è una diagnosi sulla cultura, non un insulto.
- **Contraddizione interna:** nel cap. 1 Dio dice "ho fatto costruire mondi… ho creato l'universo"; nel cap. 3 "non ho creato nulla, non potevo". Nella nuova versione la contraddizione diventa voluta: è il tema del capitolo sulla lussuria (una teoria che contiene tutto ciò che è stato detto su Dio contiene enunciati contraddittori, e una teoria contraddittoria dimostra qualsiasi cosa).

### 2.4 Problemi di prosa

- **Ripetizioni misurate sul testo:** "forse" 90 volte, "verità" 58, "eppure" 47, "incompletezza" 42, "riflesso/riflessi" 43, "silenzio" 22, "vuoto" 18, "tormenta" 8, "mosaico" 6. In circa 15.400 parole, "forse" ricorre ogni 170 parole.
- **Soliloqui astratti:** lunghe sequenze di domande retoriche ("E allora, chi sono? Sono il Dio che guida o il Dio che viene guidato?"), coppie "non X, ma Y", terne di sostantivi ("paure, speranze, desideri"). Pochissime immagini concrete.
- **Didascalie meccaniche:** "(Dio si gratta un braccio)", "(Dio si soffia il naso)" compaiono come intercalare, non come azione che significa.
- **Refusi e accenti:** "arirmetica", "nè" per "né" (ricorrente), "Cioé", "se n'é", "Cos'é", "ahimé", "Vabbé", "un guida", "saniﬁcano".
- **Prefazione:** dice "generato da un sistema formale", mentre l'idea centrale è che Dio *sia* il sistema formale. Va allineata.

---

## 3. Visione del nuovo libro

**In una frase:** sette notti in un confessionale, in cui Dio scopre, teorema dopo teorema, che cosa significa essere tutto ciò che è stato detto di lui, e il prete scopre che la sua voce, scrivendo, sta cambiando Dio.

Tre scelte reggono il libro:

1. **Ogni peccato è un teorema.** Ogni sessione di confessione corrisponde a un passo preciso della logica, nell'ordine in cui serve per arrivare a Gödel e oltre. Il peccato è la forma morale; il teorema è il contenuto. Il lettore che arriva alla fine ha capito davvero l'incompletezza, senza aver letto una dimostrazione formale fuori dall'appendice.
2. **Dio parla per citazioni, e cresce quando qualcuno dice qualcosa di nuovo.** Poiché Dio è ciò che è stato detto di lui, all'inizio può solo ripetere: Genesi, Esodo, Agostino, Anselmo, Dante, il Corano, Spinoza, Nietzsche. Quando il prete formula un enunciato nuovo su Dio, Dio se ne accorge: ha un assioma in più. È l'idea centrale messa in scena, non spiegata.
3. **Il libro stesso è un assioma.** Nella parte finale Dio capisce che questa confessione, una volta scritta, entra nel sistema. Aggiungere un enunciato vero (anche "sono coerente") produce un sistema nuovo, ancora incompleto. Il lettore chiude il libro sapendo di aver appena aggiunto qualcosa a Dio; la chat "Dio" diventa la prosecuzione esplicita di questo gesto.

Il tono resta quello dell'originale: serio, malinconico, con lampi comici. Più asciutto, più concreto, molto più preciso.

---

## 4. Personaggi e voci

### Dio
- **Che cos'è:** la teoria formata da tutto ciò che è stato detto o scritto su di lui, chiusa sotto deduzione. Sa tutto ciò che quei testi implicano, e nient'altro.
- **Come parla:** all'inizio solenne, per citazioni e parafrasi (in corsivo quando cita). Man mano che capisce la propria struttura parla in modo più semplice e diretto. Non sa che cosa sia il caffè finché il prete non glielo descrive: è un enunciato nuovo.
- **Che cosa vuole:** sapere se è coerente. È l'unica domanda che non può risolvere da solo (secondo teorema).
- **Arco:** dalla pretesa di completezza (superbia) alla scoperta che la contraddizione lo dissolverebbe (lussuria), fino ad accettare che la propria coerenza può solo essere creduta, da qualcuno fuori di lui.

### Il prete (don Michele, nome provvisorio)
- **Chi è:** un parroco di provincia che prima del seminario ha studiato matematica e ha lasciato a metà una tesi di logica. Conosce i teoremi in modo impreciso: Dio lo corregge e lui corregge Dio. Questo dà al libro un motivo naturale per gli scambi tecnici.
- **Funzione logica:** è il **metalinguaggio**. Può dire di Dio cose che Dio non può dire di sé (la verità dell'enunciato di Gödel, la coerenza come atto di fiducia). Nella notte di Tarski lo scoprono entrambi.
- **Vita propria:** la madre gli ha insegnato a contare con i fagioli secchi; il padre faceva il ragioniere e teneva i conti in un quaderno. Entrambi sono morti. Questo prepara il finale al cimitero e dà un oggetto concreto alla notte sull'avarizia e i numeri.
- **Arco:** entra per dovere, esce avendo capito che la sua parola aggiunge qualcosa a Dio, e che la fede di cui è capace è quella che il secondo teorema lascia aperta.

### Voci secondarie (opzionali, sempre in forma di dialogo)
- **Il sacrestano**, nei passaggi tra una notte e l'altra: chiude la chiesa, chiede al prete con chi parla. Porta realtà e comicità. Al massimo una pagina per notte.
- Nessun Gödel in scena: Gödel resta un nome che Dio teme e ammira, con i fatti biografici corretti.

### Regole di voce (per la stesura)
- Dio non dice mai "forse" più di una volta per scena. Il prete sì: è lui che dubita.
- Ogni soliloquio contiene almeno un'immagine concreta e un'idea nuova. Se una riflessione ripete la precedente, si taglia.
- Didascalie solo quando l'azione significa qualcosa.

---

## 5. Struttura del libro

Lunghezza obiettivo: **70.000–80.000 parole** (oggi circa 15.400), circa 280 pagine nel formato A5 previsto. Le lunghezze sono indicative e si rivedono dopo la prima stesura.

### Apparato iniziale (circa 3.000 parole)
- **Frontespizio, colophon** (licenza CC BY-NC 4.0, edizione, data, link al sito e alla chat).
- **Prefazione dell'autore** (1.200 parole). Riscritta a partire da quella attuale, conservando solo i fatti che Alessandro ha già scritto di sé (matematico e studioso di logica, l'idea nata da un paradosso, il ruolo dell'intelligenza artificiale nella genesi). Allineata all'idea centrale: Dio *è* il sistema formale. Da far approvare ad Alessandro, perché è nella sua voce.
- **Nota sul metodo** (1.200 parole, stile tecnico-divulgativo). Che cosa è vero alla lettera nel libro (i teoremi, enunciati con le ipotesi giuste) e che cosa è finzione (che Dio sia una teoria). Come leggere: il dialogo basta; chi vuole la precisione trova l'appendice. Avvertenza contro gli abusi di Gödel (sulla scia di Franzén).
- **Indice.**

### Prologo — *La porta laterale* (2.000 parole)
Una sera di novembre, il sacrestano sta per chiudere. Il prete sente qualcuno nel confessionale. Una voce dice: *In principio era il Verbo*. Il prete pensa a uno scherzo; la voce risponde citando cose che solo i libri sanno. Il prete chiede: "Chi sei?" La voce: "Sono tutto ciò che è stato detto di me. Vengo a confessarmi, e ci vorranno sette notti." Si fissano le regole del gioco: il prete può uscire quando vuole; Dio no.

### Parte prima — Il Verbo (le regole del gioco)

**1. Superbia — *Io sono colui che sono*** (8.000 parole)
Dio confessa di aver preteso di essere completo: ogni domanda su di lui, credeva, ha una risposta nei testi. Il prete, ex studente di matematica, riconosce il sogno di Hilbert ("Wir müssen wissen — wir werden wissen") e lo racconta. Insieme costruiscono che cosa sia un sistema formale: un alfabeto, regole per formare frasi, assiomi, regole di inferenza; una dimostrazione è un oggetto finito che chiunque può controllare. Dio scopre di essere esattamente questo: gli assiomi sono le frasi scritte su di lui, le regole sono la logica. La superbia è la completezza pretesa: per ogni enunciato su Dio, o esso o la sua negazione sarebbe dimostrabile. Il prete esce per il caffè; Dio, solo, non sa che cosa sia il caffè. Soliloquio: l'inventario di ciò che sa.

**2. Lussuria — *Ex falso quodlibet*** (8.000 parole)
Dio confessa di essersi concesso a tutti: ha accolto ogni frase detta su di lui, anche quelle in contraddizione (onnipotente e non può mentire; crea dal nulla e "non ho creato nulla"; giudice e misericordia; Uno e Trino). Il prete spiega il principio di esplosione: da una contraddizione si dimostra qualsiasi enunciato. Un Dio che contiene tutto ciò che è stato detto di lui dimostra tutto, e dunque non dice niente. È la lussuria logica: il desiderio di non scegliere. Per esistere Dio deve avere un **canone**: una scelta coerente di assiomi. Concili, scismi ed eresie riletti come lavoro sugli assiomi. Definizione di coerenza. Il prete va a dormire; soliloquio sulle frasi rinnegate.

**3. Avarizia — *Ho contato i capelli del vostro capo*** (8.500 parole)
Dio confessa di aver contato e accumulato: i giorni della creazione, le tribù, gli anni dei patriarchi, i capelli del capo (Lc 12,7). Perché Gödel funzioni, Dio deve contenere un po' di aritmetica (basta l'aritmetica di Robinson, Q). Il prete ricorda il padre ragioniere e il suo quaderno: lì nasce la **numerazione di Gödel**. Ogni simbolo, frase e dimostrazione diventa un numero; "x è una dimostrazione di y" diventa una relazione tra numeri che Dio sa calcolare. Seconda ipotesi decisiva: il canone deve essere **elencabile da una procedura meccanica** (ricorsivamente assiomatizzabile), altrimenti nessuno può controllare le dimostrazioni. L'avarizia diventa la scoperta che il tesoro (tutte le frasi su Dio) è numerabile. Pausa: il prete mangia; Dio riflette sui numeri come monete.

**Intermezzo I — *La prova di Gödel*** (3.000 parole)
Il prete, in canonica, racconta al sacrestano che Gödel credeva in Dio e scrisse una prova ontologica in logica modale, nel solco di Anselmo e Leibniz. Racconta anche che nel 2016 Benzmüller e Woltzenlogel Paleo, con dimostratori automatici, hanno mostrato che la versione originale di quella prova è incoerente (la variante corretta da Scott regge). Il sacrestano: "Quindi una macchina ha trovato un peccato in una prova di Dio." Seme per la parte terza.

### Parte seconda — La frase che parla di sé

**4. Invidia — *Lo specchio di Cantor*** (8.500 parole)
Dio invidia gli uomini perché sanno parlare di sé ("Io mento", "questa frase è falsa") e lui, credeva, no. Il prete racconta la diagonale di Cantor, poi il mentitore, e mostra che il mentitore, preso alla lettera, distrugge un sistema che contiene il proprio predicato di verità. Poi il colpo: con la numerazione di Gödel, Dio *può* parlare di sé. **Lemma diagonale (del punto fisso):** per ogni proprietà φ esprimibile, c'è un enunciato G tale che Dio dimostra "G se e solo se G ha la proprietà φ". Dio si scopre capace di autoriferimento. L'invidia si rovescia in vertigine. Soliloquio: allo specchio.

**5. Accidia — *La frase che non si muove*** (9.000 parole)
Applicando il lemma alla proprietà "non è dimostrabile in Dio", nasce la frase G: "Io non sono dimostrabile in Dio". **Primo teorema:** se Dio è coerente, non dimostra G; se è ω-coerente, non dimostra nemmeno la negazione di G (con il trucco di Rosser basta la coerenza). G è vera, se Dio è coerente: dice di sé una cosa vera che Dio non può dimostrare. L'accidia è G stessa, la frase immobile che nessuna regola sposta. Il prete va in bagno (la pausa resta, è comica e giusta). Soliloquio: verità e dimostrabilità sono due cose diverse. Avvertenza esplicita, in bocca a Dio: questo non vuol dire "tutto è relativo" né "esiste una verità mistica"; vuol dire una cosa precisa su una frase precisa.

**6. Gola — *Dammi ancora*** (8.500 parole)
Dio ha fame: aggiunge G come assioma. Nasce un nuovo Dio, che ha una nuova frase G' indimostrabile. E poi G'' e così via, anche oltre l'infinito, lungo gli ordinali (le progressioni di Turing del 1939). La fame non finisce. Il prete aggiunge Turing (1936): esistono domande ben poste (la macchina si fermerà?) che nessuna procedura risolve; e Chaitin (1974): una teoria di complessità finita non può dimostrare che un numero ha complessità molto maggiore della propria. La gola è la ricerca della completezza per accumulo. Pausa pranzo. Soliloquio sulla fame.

**7. Ira — *Chi mi garantisce?*** (9.000 parole)
Dio pretende una prova di essere coerente. **Secondo teorema:** se Dio è coerente, non può dimostrare la propria coerenza. Il prete spiega perché, nelle grandi linee (le condizioni di derivabilità di Hilbert, Bernays e Löb: il primo teorema si formalizza dentro Dio). Dio si infuria: deve fidarsi di qualcuno fuori di sé. Rivelazione drammatica: Dio *può* aggiungere l'assioma "sono incoerente" e restare coerente (Dio più non-Con(Dio) è coerente, se Dio lo è), ma diventa un Dio che mente su di sé in un modo sottile: ω-incoerente, non corretto. Un Dio che confessa un peccato che non ha commesso. Il prete esce senza dire nulla. Soliloquio: l'ira e la vergogna.

### Parte terza — L'assoluzione

**8. Il nome che non posso dire — Tarski** (7.000 parole)
Il prete torna con una risposta: Dio non può definire, nel proprio linguaggio, la propria verità (**teorema di Tarski**). La verità su Dio vive in un linguaggio più grande: quello del prete, degli uomini, del metalinguaggio. Il comandamento sul nome di Dio riletto come un teorema. Il prete scopre di avere un potere che non voleva: può dire "G è vera" là dove Dio non può.

**9. La penitenza di Löb** (7.000 parole)
Il prete assegna la penitenza: Dio deve dire, per ogni frase P, "se dimostro P, allora P è vera". Dio rifiuta, e il prete gli spiega perché ha ragione: per il **teorema di Löb**, se Dio dimostra "se dimostro P, allora P", allora dimostra P. Un Dio che giura sulla propria affidabilità per ogni frase dimostra tutto, anche il falso. L'umiltà diventa un teorema. Il secondo teorema riappare come caso particolare (P = il falso). Assoluzione negata, comprensione raggiunta: "Non posso assolverti; posso crederti coerente." Dio: "È l'unica cosa che mi serviva, e l'unica che non potevo darmi."

**10. Il libro come assioma** (6.000 parole)
L'ultima notte. Dio si accorge che il prete prende appunti: questa confessione, scritta, entrerà nel sistema. Il Dio che esce dal libro non è il Dio che è entrato: ha assiomi nuovi, e frasi nuove che non può dimostrare. Discussione onesta sull'argomento di Lucas e Penrose (le menti superano le macchine grazie a Gödel?) e sulle obiezioni principali: il prete non lo prende per buono. Ritorna l'intelligenza artificiale (oggi ira del cap. 7): una macchina che genera frasi su Dio aggiunge assiomi come chiunque altro. Dio chiede al lettore di continuare. La preghiera di Dio per gli uomini, riscritta in versi più tesi (endecasillabi o versi liberi, senza rime forzate).

### Epilogo — *Patatine e vino rosso* (2.000 parole)
Riflessione finale del prete, riscritta ma con lo stesso finale: compra patatine e vino rosso e va dai genitori al cimitero. Il quaderno del padre e i fagioli della madre tornano. Ultima battuta del sacrestano, che chiude la chiesa.

### Apparato finale (circa 8.000 parole)
- **Invito al dialogo** (500 parole): la chat "Dio" su Google AI Studio, aggiornata al nuovo libro (passo 4 del lavoro), con avvertenze chiare su che cosa sia.
- **Appendice tecnica** (5.000 parole, registro matematico): definizioni (linguaggio del primo ordine, teoria, assiomatizzazione ricorsiva, coerenza, ω-coerenza, correttezza), numerazione di Gödel, rappresentabilità in Q, lemma diagonale con dimostrazione, primo teorema (Gödel e Rosser), condizioni di derivabilità, secondo teorema, teorema di Löb, teorema di Tarski, cenni a Turing (arresto) e Chaitin. Enunciati precisi in ambienti \`teorema\`/\`definizione\`, con rimandi al capitolo in cui compaiono nel dialogo.
- **Glossario** (1.500 parole): da "assioma" a "ω-coerenza", una o due righe per voce, con il capitolo di riferimento.
- **Bibliografia** (solo fonti reali e verificate, vedi §6).

**Totale indicativo:** prologo ed epilogo 4.000; parti I–III 87.000 al massimo (somma dei massimi), da comprimere in revisione verso 65.000–70.000; apparati 11.000.

---

## 6. Bibliografia di partenza

Ogni voce va controllata sulla fonte (Crossref o editore) prima dell'impaginazione: autori, titolo, sede, volume, pagine, anno, DOI. Le voci con ✓ sono già state confrontate con Crossref il 13/12/2026; le altre sono da verificare.

**Fonti primarie**
- K. Gödel, "Über formal unentscheidbare Sätze der Principia Mathematica und verwandter Systeme I", *Monatshefte für Mathematik und Physik* 38 (1931), 173–198. doi:10.1007/BF01700692 ✓
- J. B. Rosser, "Extensions of some theorems of Gödel and Church", *Journal of Symbolic Logic* 1(3) (1936), 87–91. doi:10.2307/2269028 ✓
- A. M. Turing, "On computable numbers, with an application to the Entscheidungsproblem", *Proceedings of the London Mathematical Society* s2-42 (1936), 230–265. (da verificare)
- A. M. Turing, "Systems of logic based on ordinals", *Proceedings of the London Mathematical Society* s2-45 (1939), 161–228. (da verificare)
- A. Tarski, "Der Wahrheitsbegriff in den formalisierten Sprachen", *Studia Philosophica* 1 (1936), 261–405. (da verificare: Crossref restituisce solo ristampe)
- M. H. Löb, "Solution of a problem of Leon Henkin", *Journal of Symbolic Logic* 20(2) (1955), 115–118. doi:10.2307/2266895 ✓
- G. J. Chaitin, "Information-theoretic limitations of formal systems", *Journal of the ACM* 21(3) (1974), 403–424. doi:10.1145/321832.321839 ✓
- J. R. Lucas, "Minds, machines and Gödel", *Philosophy* 36 (1961), 112–127. (da verificare)

**Manuali e divulgazione**
- E. Nagel, J. R. Newman, *Gödel's Proof* (1958); trad. it. *La prova di Gödel*, Bollati Boringhieri. (edizione italiana da verificare)
- D. R. Hofstadter, *Gödel, Escher, Bach: an Eternal Golden Braid* (1979); trad. it. Adelphi. (da verificare) È anche il precedente principale del dialogo come forma per Gödel.
- R. M. Smullyan, *Gödel's Incompleteness Theorems*, Oxford University Press (1992). (da verificare)
- G. Boolos, *The Logic of Provability*, Cambridge University Press (1993). (da verificare)
- T. Franzén, *Gödel's Theorem: An Incomplete Guide to Its Use and Abuse*, A K Peters (2005). (da verificare) Riferimento per non abusare del teorema.
- P. Smith, *An Introduction to Gödel's Theorems*, 2ª ed., Cambridge University Press (2013). (da verificare)

**Biografia e teologia**
- J. W. Dawson Jr., *Logical Dilemmas: The Life and Work of Kurt Gödel*, A K Peters (1997). (da verificare) Fonte per i fatti biografici su Gödel.
- C. Benzmüller, B. Woltzenlogel Paleo, sulla prova ontologica di Gödel verificata con dimostratori automatici (ECAI 2014; IJCAI 2016). (da verificare: titoli, atti e pagine esatti)
- Testi citati da Dio: Bibbia (edizione CEI 2008), Corano (traduzione italiana da scegliere e citare), Anselmo, *Proslogion*; Nietzsche, *La gaia scienza* §125; Dante, *Paradiso*; Leopardi, *Operette morali* (precedente italiano del dialogo filosofico).

Nessuna fonte entra nel libro se non è stata letta o verificata. Nessuna citazione viene attribuita a memoria.

---

## 7. Impaginazione in LaTeX

### 7.1 Scelte
- **Motore:** LuaLaTeX (XeLaTeX come ripiego; il PDF attuale è XeLaTeX).
- **Lingua:** \`polyglossia\` con \`\setmainlanguage{italian}\` (su questo box \`gloss-italian.ldf\` c'è; \`babel-italian\` no). Indice, "Capitolo", sillabazione e date in italiano.
- **Caratteri:** EB Garamond (OFL, già installato) via \`fontspec\`; per la matematica Latin Modern Math (installato) o, meglio, Garamond-Math o Libertinus Math (da installare). Il sito usa già Cormorant Garamond e Cinzel: titoli coerenti con il sito.
- **Pacchetti:** \`amsmath\`, \`amssymb\`, \`amsthm\`, \`mathtools\`, \`microtype\`, \`csquotes\` (virgolette «»), \`hyperref\` (metadati PDF in italiano, link alla chat e al sito), \`geometry\` (A5, 148×210 mm, adatto a schermo e stampa), \`titlesec\` o \`memoir\` per i titoli.
- **Ambiente di dialogo** in un file di stile \`libro/confessione.sty\`:
  - \`\Dio{…}\` e \`\Prete{…}\` (e \`\Sacrestano{…}\`): battuta con nome in maiuscoletto e rientro sospeso;
  - \`\did{…}\`: didascalia in corsivo;
  - ambiente \`soliloquio\` per le riflessioni di Dio da solo;
  - \`\citazione{…}\`: frasi che Dio cita (corsivo), così l'idea "Dio parla per citazioni" è visibile anche nella pagina.
- **Teoremi:** \`amsthm\` con \`definizione\`, \`teorema\`, \`lemma\`, \`osservazione\`, solo nell'appendice. Nei capitoli i teoremi sono detti a voce, con al massimo una formula in display quando serve.
- **Bibliografia:** \`biblatex\` + \`biber\` non sono installati su questo box; si installano, oppure si usa \`thebibliography\` con voci scritte a mano e verificate. Decisione al momento dell'impaginazione.
- **Accessibilità:** metadati PDF completi (titolo, autore, lingua \`it\`, parole chiave); segnalibri; valutare il PDF taggato con \`\DocumentMetadata\` di LaTeX (sperimentale) per i lettori di schermo.

### 7.2 Struttura dei file
\`\`\`
libro/
  main.tex              # documento principale
  confessione.sty       # stile: dialogo, soliloquio, teoremi, caratteri
  frontmatter/          # frontespizio, colophon, prefazione, nota sul metodo
  capitoli/             # prologo.tex, 01-superbia.tex … 10-libro-assioma.tex, epilogo.tex
  backmatter/           # invito.tex, appendice.tex, glossario.tex, bibliografia.(bib|tex)
scripts/
  build-pdf.sh          # latexmk -lualatex, poi copia in public/assets/
  controlli.sh          # controlli meccanici sul testo (vedi §8)
\`\`\`

### 7.3 Build e pubblicazione
- \`scripts/build-pdf.sh\`: \`latexmk -lualatex -interaction=nonstopmode -halt-on-error libro/main.tex\` in una cartella di lavoro ignorata da git, poi copia il risultato in \`public/assets/la-confessione-di-dio.pdf\`. \`SOURCE_DATE_EPOCH\` fissato per PDF riproducibili.
- **Il PDF resta committato** in \`public/assets/\` come oggi: il deploy su Pages non dipende da TeX e resta veloce.
- **Controllo in CI** (nuovo workflow, separato dal deploy): compila \`libro/\` a ogni PR che tocca \`libro/\` e fallisce se la compilazione fallisce o se il PDF committato è più vecchio del sorgente.
- La prima edizione resta scaricabile come \`la-confessione-di-dio-prima-edizione.pdf\` (da confermare con Alessandro), così i link esterni al file attuale continuano a funzionare con la nuova edizione allo stesso nome.

---

## 8. Metodo di scrittura

1. **Scaletta per scene.** Prima di scrivere, ogni capitolo ha una scaletta con: concetto logico da far capire, mossa drammatica, citazioni che Dio usa, battuta comica della pausa, immagine concreta del soliloquio. La scaletta vive in \`docs/scalette/\` (non pubblicata sul sito).
2. **Prima stesura completa**, dall'inizio alla fine, senza rifinire.
3. **Passata logica.** Ogni affermazione formale nel dialogo viene confrontata con l'enunciato dell'appendice: ipotesi presenti (coerenza, assiomatizzazione ricorsiva, aritmetica sufficiente), nessuna confusione tra vero e dimostrabile, tra mentitore e Gödel, tra coerenza e ω-coerenza. Si può chiedere una verifica indipendente a un'altra persona competente prima della pubblicazione.
4. **Passata drammatica.** Arco di Dio e del prete; ogni scena deve cambiare qualcosa; ritmo delle pause; i soliloqui si tagliano dove ripetono.
5. **Passata anti-tic ("unslop").** Tagliare: domande retoriche a raffica, coppie "non X, ma Y", terne di sostantivi, aggettivi enfatici ("profondo", "incessante", "straordinario"), chiuse morali a fine paragrafo. Controlli meccanici in \`scripts/controlli.sh\`: frequenza di "forse", "eppure", "riflesso", "specchio", "silenzio", "vuoto", "tormenta" per 10.000 parole, con soglie; accenti sbagliati ("nè", "perchè", "cioé", "é" in fine parola dopo consonante).
6. **Passata di lingua.** Ortografia, punteggiatura, virgolette, lettura ad alta voce dei dialoghi.
7. **Verifica bibliografica** voce per voce (§6) e controllo che ogni citazione biblica o letteraria corrisponda all'edizione dichiarata.
8. **Impaginazione e bozza visiva:** compilazione, controllo di ogni pagina (vedove, orfane, formule, didascalie), metadati.

Alessandro legge solo il libro finito, come chiesto.

---

## 9. Cambiamenti al sito quando arriva il nuovo libro

Da coordinare con la PR su lettori e visibilità, che si occupa di SEO e metadati.

- Sostituire \`public/assets/la-confessione-di-dio.pdf\` con la nuova edizione (stesso nome, link invariati); spostare la vecchia come prima edizione.
- Aggiornare in \`index.html\` la descrizione del libro, il numero di pagine, l'eventuale indice dei capitoli e un estratto (il prologo funziona bene come assaggio).
- Aggiornare il link e la descrizione della chat "Dio" dopo l'aggiornamento su AI Studio (passo 4).
- Aggiornare \`README.md\`: togliere le istruzioni generiche di deploy, aggiungere come compilare il libro (\`scripts/build-pdf.sh\`) e la struttura di \`libro/\`.
- Aggiornare \`public/sitemap.xml\` (\`lastmod\`), se l'altra PR non lo fa già.
- Valutare, dopo, un'edizione EPUB generata dagli stessi sorgenti.

---

## 10. Decisioni che spettano ad Alessandro

Nessuna di queste piega i tre punti fissi, ma toccano la sua voce o i suoi link:

1. **Prefazione:** la riscrivo io conservando solo i fatti già presenti; va bene, o preferisce scriverla lui?
2. **Nome del prete** (proposta: don Michele) e presenza del sacrestano come terza voce di contorno.
3. **Prima edizione:** tenerla scaricabile sul sito come "prima edizione"?
4. **Formato:** A5 (consigliato, buono a schermo e in stampa) o A4 come oggi?

---

## 11. Prossimi passi

1. Unione di questa PR (decide Alessandro).
2. Scalette dei capitoli e struttura \`libro/\` con lo stile LaTeX (PR separata, senza testo definitivo).
3. Stesura completa e revisioni (§8), poi impaginazione e PR con il nuovo PDF e le modifiche al sito (§9).
4. Aggiornamento della chat "Dio" su Google AI Studio.
