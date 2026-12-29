/* Markoting · dati di prova per la modalità demo (?demo nell'indirizzo).
   Stessa interfaccia del collegamento a Supabase, ma tutto resta nel browser. */
(function () {
  "use strict";
  function immagine(titolo, c1, c2) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="800" height="800" fill="url(#g)"/><circle cx="620" cy="180" r="120" fill="rgba(255,255,255,.18)"/><circle cx="160" cy="660" r="180" fill="rgba(0,0,0,.12)"/><text x="60" y="700" font-family="Arial" font-size="58" font-weight="700" fill="#fff">${titolo}</text></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg).replace(/'/g, "%27");
  }
  // grafica finta 4:5 per la demo dell'assistente
  function provaGrafica(titolo, modello, c1, c2) {
    const chiaro = modello === "avviso";
    const ink = chiaro ? "#2C2C2C" : "#fff";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000"><rect width="800" height="1000" fill="${c1}"/>` +
      (modello === "novita" ? `<rect width="800" height="560" fill="${c2}"/><circle cx="400" cy="280" r="170" fill="#F5D7A1"/><circle cx="400" cy="280" r="140" fill="#D35400"/><circle cx="350" cy="240" r="22" fill="#fff"/><circle cx="450" cy="300" r="22" fill="#fff"/><circle cx="380" cy="330" r="18" fill="#7B241C"/><circle cx="660" cy="560" r="90" fill="#141414"/><text x="660" y="578" text-anchor="middle" font-family="Arial" font-weight="800" font-size="52" fill="#fff">9 €</text><text x="50" y="680" font-family="Arial" font-weight="800" font-size="56" fill="#fff">PIZZA ZUCCA</text><text x="50" y="745" font-family="Arial" font-weight="800" font-size="56" fill="#fff">E SALSICCIA</text>`
      : modello === "promo" ? `<circle cx="700" cy="80" r="260" fill="rgba(0,0,0,.12)"/><text x="400" y="430" text-anchor="middle" font-family="Arial" font-weight="900" font-size="190" fill="#fff">-20%</text><text x="400" y="530" text-anchor="middle" font-family="Arial" font-weight="800" font-size="44" fill="#fff">SU TUTTE LE PIZZE</text><rect x="250" y="860" width="300" height="64" rx="32" fill="#141414"/><text x="400" y="902" text-anchor="middle" font-family="Arial" font-weight="700" font-size="28" fill="#fff">SOLO SABATO</text>`
      : `<rect width="800" height="16" fill="${c2}"/><rect y="984" width="800" height="16" fill="${c2}"/><text x="400" y="420" text-anchor="middle" font-family="Georgia" font-size="64" fill="${ink}">Da oggi in carta</text><text x="400" y="500" text-anchor="middle" font-family="Georgia" font-size="64" fill="${ink}">la pizza del mese</text>`) +
      `<text x="400" y="${modello === "novita" ? 950 : 140}" text-anchor="middle" font-family="Arial" font-weight="700" font-size="30" fill="${ink}" opacity=".8">PIZZERIA DA MARIO</text></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg).replace(/'/g, "%27");
  }
  const pausa = (ms) => new Promise((r) => setTimeout(r, ms || 180));
  const copia = (x) => JSON.parse(JSON.stringify(x));
  const uuid = () => "d" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

  function creaApi() {
    const CID = "demo-cliente";
    const piani = [
      { codice: "base", nome: "Base", prezzo_mensile: 49, post_settimana: 3, post_max_giorno: 1, profili_inclusi: 1, approvazione_auto: false, prezzo_profilo_extra: 9, attivo: true, contenuti_automatici: false },
      { codice: "plus", nome: "Plus", prezzo_mensile: 80, post_settimana: 5, post_max_giorno: 1, profili_inclusi: 3, approvazione_auto: true, prezzo_profilo_extra: 9, attivo: true, contenuti_automatici: true },
      { codice: "pro", nome: "Pro", prezzo_mensile: 120, post_settimana: null, post_max_giorno: 2, profili_inclusi: 10, approvazione_auto: true, prezzo_profilo_extra: 9, attivo: true, contenuti_automatici: true },
    ];
    const conf = new URLSearchParams(location.search).get("demo");
    const nuovo = conf === "nuovo";
    const amministratore = conf === "admin";
    const db = {
      utente: { id: "demo-utente", email: "mario@pizzeriadamario.it" },
      cliente: { id: CID, nome: "Pizzeria Da Mario", settore: nuovo ? null : "Pizzeria", citta: nuovo ? null : "Padova", piano: "base", profili_extra: 1,
        stato: "attivo", avvio: nuovo ? "configurazione" : "completato", rinnovo_il: "2027-01-16", ultimo_caricamento_il: new Date(Date.now() - 3 * 864e5).toISOString() },
      imp: { cliente_id: CID, tono: nuovo ? null : "caldo", cose_da_evitare: nuovo ? null : "Niente prezzi nei post", orari_preferiti: nuovo ? [] : ["11:30", "18:30"],
        approvazione_auto: false, scadenza_approvazione: "11:00:00", avvisi_via: "email", email_avvisi: "mario@pizzeriadamario.it", whatsapp_avvisi: null,
        kit: nuovo ? {} : { colori: ["#C0392B", "#2C3E50", "#FDF6EC"] }, descrizione: nuovo ? null : "Pizzeria di famiglia dal 1998: impasto a 48 ore, forno a legna e ingredienti dei produttori della zona.",
        target: nuovo ? null : "Famiglie e coppie del quartiere", punti_forza: nuovo ? null : "La pizza del mese", stile_grafico: nuovo ? null : "caldo",
        fonte_contenuti: "foto", temi_automatici: null, fonti_automatiche: [], formato_post: "automatico" },
      profili: nuovo ? [] : [{ id: "p1", cliente_id: CID, piattaforma: "instagram", nome_visualizzato: "@pizzeriadamario", stato: "collegato", collegato_il: "2026-12-01T10:00:00Z" }, { id: "p2", cliente_id: CID, piattaforma: "facebook", nome_visualizzato: "Pizzeria Da Mario", stato: "collegato", collegato_il: "2026-12-01T10:05:00Z" }],
      contenuti: [], post: [], pagamenti: nuovo ? [] : [
        { id: 1, importo: 49, stato: "pagato", periodo_da: "2026-12-16", periodo_a: "2027-01-15", creato_il: "2026-12-16T09:00:00Z" },
        { id: 2, importo: 49, stato: "pagato", periodo_da: "2026-11-16", periodo_a: "2026-12-15", creato_il: "2026-11-16T09:00:00Z" }],
      file: {},
      assist: { messaggi: [], proposte: [], n: 0, usati: 1 },
    };
    const usoA = () => ({ usati: db.assist.usati, limite: { base: 5, plus: 12 }[db.cliente.piano] ?? null });
    const foto = [["Margherita", "#C0392B", "#E67E22"], ["Il forno", "#5D4037", "#D35400"], ["La sala", "#2C3E50", "#7F8C8D"], ["Impasto", "#E6B88A", "#A0522D"],
      ["Diavola", "#922B21", "#F39C12"], ["Dolci", "#AF7AC5", "#F5B7B1"], ["Il team", "#1F618D", "#48C9B0"], ["Dehors", "#1E8449", "#F4D03F"]];
    if (!nuovo) foto.forEach(([t, a, b], k) => {
      const path = `${CID}/originali/foto-${k}.svg`; db.file[path] = immagine(t, a, b);
      db.contenuti.push({ id: "c" + k, cliente_id: CID, storage_path: path, tipo: "foto", nome_file: t + ".jpg", stato: k < 3 ? "usato" : "da_usare",
        descrizione_ai: k === 6 ? `${t}: tutta la squadra davanti al bancone, sorridenti; luce scarsa.` : `${t}: foto ben illuminata, inquadratura pulita.`, qualita: k === 6 ? "discreta" : "buona",
        problema: k === 6 ? "un po' buia" : null, consiglio: k === 6 ? "Rifalla vicino alla finestra, con più luce." : null,
        caricato_il: new Date(Date.now() - (k + 2) * 864e5).toISOString() });
    });
    if (!nuovo) {
      const oggi = new Date(); oggi.setHours(0, 0, 0, 0);
      const giorno = (d, h, m) => { const x = new Date(oggi); x.setDate(x.getDate() + d); x.setHours(h, m || 0, 0, 0); return x.toISOString(); };
      const temi = [
        [-6, "pubblicato", "Il segreto dell'impasto", "48 ore di lievitazione per una pizza leggera e digeribile. 🍕\nVieni a sentire la differenza!"],
        [-4, "pubblicato", "La sala si prepara", "Tavoli apparecchiati, forno acceso: stasera vi aspettiamo."],
        [-2, "errore", "Pizza del mese", "Dicembre sa di zucca, salsiccia e provola affumicata."],
        [0, "da_approvare", "Weekend in pizzeria", "Il weekend è fatto per stare insieme.\nPrenota il tuo tavolo: ti aspettiamo con il forno a legna acceso! 🔥\n\n#pizzeria #padova #fornoalegna"],
        [2, "da_approvare", "Dietro le quinte", "Ogni mattina alle 7 si comincia dall'impasto. Ecco il nostro pizzaiolo Luca al lavoro."],
        [4, "approvato", "Dolci della casa", "Avete mai provato il nostro tiramisù al pistacchio? Fatto in casa, ogni giorno."],
        [7, "da_creare", "Natale in pizzeria", ""],
        [9, "serve_foto", "Il team", ""]];
      temi.forEach(([d, stato, titolo, testo], k) => {
        const media = testo ? [`${CID}/post/p${k}-1.svg`, `${CID}/post/p${k}-2.svg`] : [];
        media.forEach((m, j) => { db.file[m] = immagine(j ? "Prenota ora" : titolo, j ? "#141414" : "#C0392B", j ? "#F59322" : "#E67E22"); });
        db.post.push({ id: "post" + k, cliente_id: CID, uscita_il: giorno(d, d % 2 ? 18 : 11, 30), titolo, tema: titolo, testo, formato: media.length > 1 ? "carosello" : "immagine",
          media_paths: media, piattaforme: ["instagram"], stato, approvato_da: stato === "approvato" ? "cliente" : null, richiesta_modifica: null });
      });
    }
    const piano = () => piani.find((p) => p.codice === db.cliente.piano);
    const statoAvvio = () => ({
      locale: !!db.imp.descrizione, tono: !!db.imp.tono, kit: !!(db.imp.kit.logo_path || (db.imp.kit.colori || []).length),
      profili: db.profili.filter((p) => p.stato === "collegato").length, foto: db.contenuti.filter((c) => c.stato !== "scartato").length,
      fonte: db.imp.fonte_contenuti, automatici_nel_piano: piano().contenuti_automatici,
      limite_profili: piano().profili_inclusi + db.cliente.profili_extra, avvio: db.cliente.avvio });
    const trovaPost = (id) => { const p = db.post.find((x) => x.id === id); if (!p) throw new Error("Post non trovato"); return p; };
    let sessione = null;

    return {
      async sessione() { await pausa(150); sessione = sessione || (sessionStorage.getItem("mk-demo-uscito") ? null : db.utente); return sessione; },
      suCambioAccesso() {},
      async entra() { await pausa(400); sessionStorage.removeItem("mk-demo-uscito"); sessione = db.utente; setTimeout(() => location.reload(), 900); },
      async esci() { sessione = null; sessionStorage.setItem("mk-demo-uscito", "1"); },
      async caricaTutto() { await pausa(); return { utente: { id: db.utente.id, ruolo: amministratore ? "admin" : "cliente", cliente_id: CID }, admin: amministratore, cliente: copia({ ...db.cliente, piani: piano() }), impostazioni: copia(db.imp), profili: copia(db.profili), avvio: statoAvvio() }; },
      async piani() { await pausa(); return copia(piani); },
      async statoAvvio() { return statoAvvio(); },
      async aggiornaAttivita(nome, settore, citta) { await pausa(); Object.assign(db.cliente, { nome, settore: settore || null, citta: citta || null }); },
      async salvaImpostazioni(patch) {
        await pausa(250);
        if (patch.fonte_contenuti && patch.fonte_contenuti !== "foto" && !piano().contenuti_automatici) throw new Error("I contenuti automatici sono disponibili nei piani Plus e Pro");
        Object.assign(db.imp, copia(patch)); return copia(db.imp);
      },
      async completaConfigurazione() {
        await pausa(300); const s = statoAvvio();
        if (!s.locale || !s.tono) throw new Error("Completa prima il racconto del locale e il tono");
        if (s.profili < 1) throw new Error("Collega almeno un profilo social");
        if (s.fonte === "foto" && s.foto < 5) throw new Error("Carica almeno 5 foto per partire");
        db.cliente.avvio = "completato"; return "completato";
      },
      async caricaLogo(file) { await pausa(300); const p = `${CID}/kit/logo-${Date.now()}`; db.file[p] = URL.createObjectURL(file); return p; },
      async contenuti() { await pausa(); return copia(db.contenuti).sort((a, b) => b.caricato_il.localeCompare(a.caricato_il)); },
      async caricaFile(file, nota) {
        await pausa(500); const path = `${CID}/originali/${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        db.file[path] = URL.createObjectURL(file);
        const c = { id: uuid(), cliente_id: CID, storage_path: path, tipo: file.type.startsWith("video") ? "video" : "foto", nome_file: file.name, nota_cliente: nota || null, stato: "da_analizzare", caricato_il: new Date().toISOString() };
        db.contenuti.push(c); db.cliente.ultimo_caricamento_il = c.caricato_il; return copia(c);
      },
      async eliminaContenuto(c) { await pausa(); db.contenuti = db.contenuti.filter((x) => x.id !== c.id); },
      async urlFirmati(paths) { const m = {}; paths.forEach((p) => { if (db.file[p]) m[p] = db.file[p]; }); return m; },
      async post(da, a) { await pausa(); return copia(db.post.filter((p) => new Date(p.uscita_il) >= da && new Date(p.uscita_il) < a)).sort((x, y) => x.uscita_il.localeCompare(y.uscita_il)); },
      async postDaVedere() {
        const oggi = new Date(); oggi.setHours(0, 0, 0, 0);
        return copia(db.post.filter((p) => ["da_approvare", "modifica_richiesta", "approvato", "serve_foto"].includes(p.stato) && new Date(p.uscita_il) >= oggi)).sort((x, y) => x.uscita_il.localeCompare(y.uscita_il));
      },
      async approva(id) { await pausa(); const p = trovaPost(id); if (p.stato !== "da_approvare") throw new Error("Post non trovato o non da approvare"); Object.assign(p, { stato: "approvato", approvato_da: "cliente" }); return copia(p); },
      async richiediModifica(id, testo) { await pausa(); Object.assign(trovaPost(id), { stato: "modifica_richiesta", richiesta_modifica: testo }); },
      async scegliFormato(id, formato) {
        await pausa(); const p = trovaPost(id);
        p.piano_dati = { ...(p.piano_dati || {}), formato_scelto: formato };
        if (["da_creare", "serve_foto"].includes(p.stato)) p.formato = formato;
        else Object.assign(p, { stato: "modifica_richiesta", richiesta_modifica: formato === "carosello" ? "Rifallo come carosello (più immagini da scorrere)." : "Rifallo come post singolo (una sola immagine)." });
        return p;
      },
      async nonPubblicare(id) { await pausa(); trovaPost(id).stato = "non_pubblicare"; },
      async pubblicaIl(id, quando, piattaforme) { await pausa(); const p = trovaPost(id); if (piattaforme) { if (!piattaforme.length) throw new Error("Scegli almeno un social"); p.piattaforme = piattaforme.slice(); } if (p.stato === "pubblicato") throw new Error("Questo post è già stato pubblicato"); Object.assign(p, { stato: "approvato", uscita_il: new Date(Math.max(quando.getTime(), Date.now() + 5 * 60000)).toISOString(), errore: null, approvato_da: "cliente" }); return copia(p); },
      async impostaPiattaforme(id, lista) { await pausa(); trovaPost(id).piattaforme = lista.slice(); },
      async pagamenti() { await pausa(); return copia(db.pagamenti); },
      async linkCollegamento(piattaforma) {
        await pausa(400); const s = statoAvvio();
        if (s.profili >= s.limite_profili) throw new Error(`Il tuo piano comprende ${s.limite_profili} profilo. Per collegarne un altro aggiungi un profilo dalla pagina Abbonamento.`);
        const esiste = db.profili.find((p) => p.piattaforma === piattaforma);
        const nomi = { instagram: "@pizzeriadamario", facebook: "Pizzeria Da Mario", googlebusiness: "Pizzeria Da Mario – Padova", tiktok: "@pizzeriadamario", linkedin: "Pizzeria Da Mario" };
        if (esiste) Object.assign(esiste, { stato: "collegato" });
        else db.profili.push({ id: uuid(), cliente_id: CID, piattaforma, nome_visualizzato: nomi[piattaforma] || piattaforma, stato: "collegato", collegato_il: new Date().toISOString() });
        return "#";
      },
      async verificaCollegamenti() { await pausa(); return copia(db.profili); },
      async scollega(id) { await pausa(); const p = db.profili.find((x) => x.id === id); if (p) p.stato = "scollegato"; },
      // ---- assistente (demo: risposte preparate, nessun modello vero)
      async usoAssistente() { return usoA(); },
      async analizzaFoto() {
        await pausa(900);
        const da = db.contenuti.filter((c) => c.stato === "da_analizzare" && c.tipo === "foto");
        da.forEach((c) => Object.assign(c, { stato: "da_usare", descrizione_ai: "Foto caricata ora: si vede il soggetto in primo piano, luce buona.", qualita: "buona", analizzato_il: new Date().toISOString() }));
        return { ok: true, gruppi: da.length ? [{ analizzate: da.length }] : [] };
      },
      async piano(azione, extra) {
        await pausa(400);
        if (azione === "crea") return { ok: true, preparati: [], in_coda: 0 };
        return { ok: true, esito: azione === "avvia" ? "piano con 12 post" : extra && extra.rifai ? "piano rifatto con 12 post" : "piano già fatto" };
      },
      async assistente(azione, extra) {
        const A = db.assist;
        const pac = () => copia({ ok: true, messaggi: A.messaggi, proposte: A.proposte, allegati: db.contenuti.filter((c) => A.messaggi.some((m) => (m.allegati || []).includes(c.id))), uso: usoA() });
        if (azione === "stato") { await pausa(); return pac(); }
        if (azione === "scrivi") {
          await pausa(2200);
          const t = String(extra.testo || "");
          A.messaggi.push({ id: ++A.n, ruolo: "utente", testo: t, allegati: extra.allegati || [], creato_il: new Date().toISOString() });
          const fotoId = (extra.allegati || [])[0] || "c4";
          if (/piano/i.test(t)) {
            const m = { id: ++A.n, ruolo: "assistente", testo: "Ecco un piano per le prossime due settimane, con 3 post a settimana come prevede il tuo piano. Se ti va bene lo metto nel calendario.", allegati: [], creato_il: new Date().toISOString() };
            A.messaggi.push(m);
            const g = (d, o) => { const x = new Date(); x.setDate(x.getDate() + d); return [x.toISOString().slice(0, 10), o]; };
            const voci = [[1, "11:30", "Dietro le quinte", "L'impasto del mattino", "Video breve delle mani che lavorano l'impasto.", "video", true], [3, "18:30", "Novità", "La pizza del mese", "Foto della pizza appena sfornata con il prezzo.", "immagine", true], [5, "11:30", "Recensione", "Dicono di noi", "Una recensione di Google in grafica.", "immagine", false], [8, "18:30", "Promo", "Martedì famiglia", "Bibita in omaggio per i bambini il martedì.", "immagine", false], [10, "11:30", "Il team", "Chi c'è dietro il bancone", "Foto del team con due righe su ognuno.", "carosello", true], [12, "18:30", "Evento", "Serata birre artigianali", "Annuncio della serata con data e orario.", "immagine", false]]
              .map(([d, o, tema, titolo, idea, formato, sf]) => { const [data] = g(d); return { data, ora: o, tema, titolo, idea, formato, serve_foto: sf }; });
            A.proposte.push({ id: "pp" + A.n, messaggio_id: m.id, tipo: "piano", modello: "piano", stato: "proposta", dati: { titolo: "Piano delle prossime due settimane", voci } });
          } else {
            const m = { id: ++A.n, ruolo: "assistente", testo: "Ti propongo tre versioni: una con la tua foto e il prezzo, una più grafica per la promo e una per le storie. Scegli quella che ti piace o dimmi cosa cambiare.", allegati: [], creato_il: new Date().toISOString() };
            A.messaggi.push(m);
            const dom = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
            [["Foto con prezzo", "novita", "#C0392B", "#E67E22"], ["Grafica della promo", "promo", "#C0392B", "#922B21"], ["Annuncio semplice", "avviso", "#FDF6EC", "#E6B88A"]].forEach(([tb, mod, a, b], k) => {
              const path = `${CID}/proposte/demo-${A.n}-${k}.svg`;
              db.file[path] = provaGrafica(tb, mod, a, b);
              A.proposte.push({ id: "pr" + A.n + k, messaggio_id: m.id, tipo: "grafica", modello: mod, stato: "proposta", media_path: path,
                dati: { titolo_breve: tb, foto_id: k === 0 ? fotoId : null, didascalia: "Da oggi la trovi in carta! 🍕\nCrema di zucca, salsiccia e fiordilatte: vieni ad assaggiarla.\n\n#pizzeria #padova #novità", uscita: `${dom} ${k === 1 ? "18:30" : "11:30"}` } });
            });
          }
          return pac();
        }
        if (azione === "scegli") {
          await pausa(500);
          const u = usoA(); if (u.limite !== null && u.usati >= u.limite) throw new Error(`Questo mese hai già usato i ${u.limite} contenuti dell'assistente del tuo piano.`);
          const p = A.proposte.find((x) => x.id === extra.proposta_id); p.stato = "scelta"; A.usati++;
          const uscita = new Date(p.dati.uscita.replace(" ", "T"));
          db.post.push({ id: "post-a" + A.n, cliente_id: CID, uscita_il: uscita.toISOString(), titolo: p.dati.titolo_breve, tema: p.modello, testo: p.dati.didascalia, formato: "immagine", media_paths: [p.media_path], piattaforme: ["instagram"], stato: "approvato", origine: "assistente" });
          A.messaggi.push({ id: ++A.n, ruolo: "assistente", testo: `Fatto: «${p.dati.titolo_breve}» è nel calendario per ${uscita.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })} alle ${uscita.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}.`, allegati: [], creato_il: new Date().toISOString() });
          return pac();
        }
        if (azione === "metti_piano") {
          await pausa(500);
          const p = A.proposte.find((x) => x.id === extra.proposta_id); p.stato = "scelta";
          p.dati.voci.forEach((v, k) => db.post.push({ id: "post-pi" + A.n + k, cliente_id: CID, uscita_il: new Date(v.data + "T" + v.ora).toISOString(), titolo: v.titolo, tema: v.tema, testo: v.idea, formato: v.formato, media_paths: [], piattaforme: ["instagram"], stato: v.serve_foto ? "serve_foto" : "da_creare", origine: v.serve_foto ? "foto" : "grafica" }));
          A.messaggi.push({ id: ++A.n, ruolo: "assistente", testo: `Ho messo ${p.dati.voci.length} post nel calendario.`, allegati: [], creato_il: new Date().toISOString() });
          return pac();
        }
        if (azione === "riprova") { await pausa(800); return pac(); }
        if (azione === "scarta") { const p = A.proposte.find((x) => x.id === extra.proposta_id); if (p) p.stato = "scartata"; return { ok: true }; }
        throw new Error("Azione sconosciuta");
      },
      admin: creaAdmin(),
    };

    // ---------------------------------------------------------------- pannello Flowline (demo)
    function creaAdmin() {
      const giorni = (n) => new Date(Date.now() - n * 864e5).toISOString();
      const altri = [
        { id: "c-bar", nome: "Bar Centrale", settore: "Bar o caffetteria", citta: "Vicenza", piano: "plus", profili_extra: 0, stato: "attivo", avvio: "completato", creato_il: giorni(40), ultimo_caricamento_il: giorni(18), email: "bar@centrale.it",
          profili: [["instagram", "collegato"], ["facebook", "da_ricollegare"]], post: [[1, "approvato", "Colazione del sabato"], [-1, "errore", "Aperitivo"], [3, "approvato", "Nuove brioche"]] },
        { id: "c-gel", nome: "Gelateria Polo", settore: "Gelateria", citta: "Treviso", piano: "base", profili_extra: 0, stato: "in_prova", avvio: "configurazione", creato_il: giorni(2), ultimo_caricamento_il: null, email: "ciao@gelateriapolo.it", profili: [], post: [] },
        { id: "c-par", nome: "Studio Capelli Anna", settore: "Parrucchiere o estetica", citta: "Padova", piano: "pro", profili_extra: 1, stato: "pagamento_non_riuscito", avvio: "completato", creato_il: giorni(90), ultimo_caricamento_il: giorni(4), email: "anna@studiocapelli.it",
          profili: [["instagram", "collegato"], ["facebook", "collegato"], ["tiktok", "collegato"], ["googlebusiness", "collegato"]], post: [[0, "da_approvare", "Colore di stagione"], [2, "programmato", "Prima e dopo"]] },
      ].map((c) => ({ ...c, piani: piani.find((p) => p.codice === c.piano) }));
      const postAltri = [];
      altri.forEach((c) => c.post.forEach(([d, stato, titolo], k) => { const x = new Date(); x.setDate(x.getDate() + d); x.setHours(12, 0, 0, 0);
        postAltri.push({ id: c.id + "-p" + k, cliente_id: c.id, uscita_il: x.toISOString(), titolo, tema: titolo, testo: "Testo di prova per " + titolo + ".", media_paths: [], piattaforme: ["instagram"], stato, errore: stato === "errore" ? "Instagram ha rifiutato la pubblicazione: account da ricollegare." : null }); }));
      const avvisi = [
        { id: 1, cliente_id: "c-bar", tipo: "profilo", livello: "critico", testo: "Facebook va ricollegato: i post lì non escono.", risolto: false, creato_il: giorni(1) },
        { id: 2, cliente_id: "c-par", tipo: "pagamento", livello: "critico", testo: "Pagamento di dicembre non riuscito.", risolto: false, creato_il: giorni(2) },
        { id: 3, cliente_id: "c-gel", tipo: "avvio", livello: "info", testo: "Nuovo cliente: Gelateria Polo (piano base). Avvio da completare.", risolto: false, creato_il: giorni(2) },
        { id: 4, cliente_id: "c-bar", tipo: "caricamenti", livello: "attenzione", testo: "Nessuna foto nuova da 18 giorni.", risolto: true, creato_il: giorni(5) },
      ];
      const tutti = () => [{ ...db.cliente, piani: piano(), profili_social: db.profili, utenti: [{ email: db.utente.email }] },
        ...altri.map((c) => ({ ...c, profili_social: c.profili.map(([p, st], i) => ({ id: c.id + i, piattaforma: p, stato: st, nome_visualizzato: "@" + c.nome.toLowerCase().replace(/\s+/g, ""), collegato_il: c.creato_il })), utenti: [{ email: c.email }] }))];
      const trova = (id) => tutti().find((c) => c.id === id);
      const tuttiPost = () => [...db.post, ...postAltri];
      return {
        async clienti() { await pausa(); return copia(tutti()); },
        async postPeriodo(da, a) { await pausa(); return copia(tuttiPost().filter((p) => new Date(p.uscita_il) >= da && new Date(p.uscita_il) < a)); },
        async avvisi(soloAperti) { await pausa(); return copia(avvisi.filter((x) => !soloAperti || !x.risolto).map((x) => ({ ...x, clienti: { nome: (trova(x.cliente_id) || {}).nome } }))); },
        async risolviAvviso(id) { await pausa(); const x = avvisi.find((y) => String(y.id) === String(id)); if (x) { x.risolto = true; } },
        async cliente(id) {
          await pausa(); const c = trova(id); if (!c) throw new Error("Cliente non trovato");
          const imp = id === CID ? db.imp : { tono: c.avvio === "completato" ? "amichevole" : null, descrizione: c.avvio === "completato" ? "Locale di prova della demo." : null, kit: {}, approvazione_auto: c.piani.approvazione_auto, avvisi_via: "email", email_avvisi: c.email, scadenza_approvazione: "11:00:00" };
          return copia({ cliente: c, impostazioni: imp, profili: c.profili_social, pagamenti: id === CID ? db.pagamenti : [], avvisi: avvisi.filter((x) => x.cliente_id === id),
            eventi: [{ id: 1, fonte: "app", tipo: "nuovo_cliente", ricevuto_il: c.creato_il }] });
        },
        async contenuti(id) { await pausa(); return id === CID ? copia(db.contenuti) : []; },
        async post(id, da, a) { await pausa(); return copia(tuttiPost().filter((p) => p.cliente_id === id && new Date(p.uscita_il) >= da && new Date(p.uscita_il) < a)).sort((x, y) => x.uscita_il.localeCompare(y.uscita_il)); },
        async aggiornaCliente(id, patch) { await pausa(); const c = id === CID ? db.cliente : altri.find((x) => x.id === id); Object.assign(c, patch); if (patch.piano) c.piani = piani.find((p) => p.codice === patch.piano); return copia(c); },
        async aggiornaImpostazioni(id, patch) { await pausa(); if (id === CID) Object.assign(db.imp, patch); return {}; },
        async aggiornaPost(id, patch) { await pausa(); const p = tuttiPost().find((x) => x.id === id); Object.assign(p, patch); return copia(p); },
        async aggiornaContenuto(id, patch) { await pausa(); const x = db.contenuti.find((y) => y.id === id); Object.assign(x, patch); return copia(x); },
        async nuovoCliente(dati) {
          await pausa(600); const id = "c-" + Math.random().toString(36).slice(2, 7);
          altri.unshift({ id, nome: dati.nome, settore: dati.settore || null, citta: dati.citta || null, piano: dati.piano, profili_extra: dati.profili_extra || 0, stato: "in_prova", avvio: "configurazione",
            creato_il: new Date().toISOString(), ultimo_caricamento_il: null, email: dati.email, profili: [], post: [], piani: piani.find((p) => p.codice === dati.piano) });
          avvisi.unshift({ id: Date.now(), cliente_id: id, tipo: "avvio", livello: "info", testo: `Nuovo cliente: ${dati.nome} (piano ${dati.piano}). Avvio da completare.`, risolto: false, creato_il: new Date().toISOString() });
          return { ok: true, nuovo: true, cliente_id: id, zernio_profile_id: "demo-profilo", email_inviata: dati.invia_email };
        },
        async linkAccesso(email) { await pausa(); return location.origin + location.pathname + "?demo#accesso-di-prova-per-" + encodeURIComponent(email); },
      };
    }
  }
  window.MarkotingDemo = { creaApi };
})();
