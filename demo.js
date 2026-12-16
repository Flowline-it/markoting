/* Markoting · dati di prova per la modalità demo (?demo nell'indirizzo).
   Stessa interfaccia del collegamento a Supabase, ma tutto resta nel browser. */
(function () {
  "use strict";
  function immagine(titolo, c1, c2) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="800" height="800" fill="url(#g)"/><circle cx="620" cy="180" r="120" fill="rgba(255,255,255,.18)"/><circle cx="160" cy="660" r="180" fill="rgba(0,0,0,.12)"/><text x="60" y="700" font-family="Arial" font-size="58" font-weight="700" fill="#fff">${titolo}</text></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg).replace(/'/g, "%27");
  }
  const pausa = (ms) => new Promise((r) => setTimeout(r, ms || 180));
  const copia = (x) => JSON.parse(JSON.stringify(x));
  const uuid = () => "d" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

  function creaApi() {
    const CID = "demo-cliente";
    const piani = [
      { codice: "base", nome: "Base", prezzo_mensile: 49, post_settimana: 3, post_max_giorno: 1, profili_inclusi: 1, approvazione_auto: false, prezzo_profilo_extra: 9, attivo: true },
      { codice: "plus", nome: "Plus", prezzo_mensile: 80, post_settimana: 5, post_max_giorno: 1, profili_inclusi: 3, approvazione_auto: true, prezzo_profilo_extra: 9, attivo: true },
      { codice: "pro", nome: "Pro", prezzo_mensile: 120, post_settimana: null, post_max_giorno: 2, profili_inclusi: 10, approvazione_auto: true, prezzo_profilo_extra: 9, attivo: true },
    ];
    const conf = new URLSearchParams(location.search).get("demo");
    const nuovo = conf === "nuovo";
    const db = {
      utente: { id: "demo-utente", email: "mario@pizzeriadamario.it" },
      cliente: { id: CID, nome: "Pizzeria Da Mario", settore: nuovo ? null : "Pizzeria", citta: nuovo ? null : "Padova", piano: "base", profili_extra: 0,
        stato: "attivo", avvio: nuovo ? "configurazione" : "completato", rinnovo_il: "2027-01-16", ultimo_caricamento_il: new Date(Date.now() - 3 * 864e5).toISOString() },
      imp: { cliente_id: CID, tono: nuovo ? null : "caldo", cose_da_evitare: nuovo ? null : "Niente prezzi nei post", orari_preferiti: nuovo ? [] : ["11:30", "18:30"],
        approvazione_auto: false, scadenza_approvazione: "11:00:00", avvisi_via: "email", email_avvisi: "mario@pizzeriadamario.it", whatsapp_avvisi: null,
        kit: nuovo ? {} : { colori: ["#C0392B", "#2C3E50", "#FDF6EC"] }, descrizione: nuovo ? null : "Pizzeria di famiglia dal 1998: impasto a 48 ore, forno a legna e ingredienti dei produttori della zona.",
        target: nuovo ? null : "Famiglie e coppie del quartiere", punti_forza: nuovo ? null : "La pizza del mese", stile_grafico: nuovo ? null : "caldo" },
      profili: nuovo ? [] : [{ id: "p1", cliente_id: CID, piattaforma: "instagram", nome_visualizzato: "@pizzeriadamario", stato: "collegato", collegato_il: "2026-12-01T10:00:00Z" }],
      contenuti: [], post: [], pagamenti: nuovo ? [] : [
        { id: 1, importo: 49, stato: "pagato", periodo_da: "2026-12-16", periodo_a: "2027-01-15", creato_il: "2026-12-16T09:00:00Z" },
        { id: 2, importo: 49, stato: "pagato", periodo_da: "2026-11-16", periodo_a: "2026-12-15", creato_il: "2026-11-16T09:00:00Z" }],
      file: {},
    };
    const foto = [["Margherita", "#C0392B", "#E67E22"], ["Il forno", "#5D4037", "#D35400"], ["La sala", "#2C3E50", "#7F8C8D"], ["Impasto", "#E6B88A", "#A0522D"],
      ["Diavola", "#922B21", "#F39C12"], ["Dolci", "#AF7AC5", "#F5B7B1"], ["Il team", "#1F618D", "#48C9B0"], ["Dehors", "#1E8449", "#F4D03F"]];
    if (!nuovo) foto.forEach(([t, a, b], k) => {
      const path = `${CID}/originali/foto-${k}.svg`; db.file[path] = immagine(t, a, b);
      db.contenuti.push({ id: "c" + k, cliente_id: CID, storage_path: path, tipo: "foto", nome_file: t + ".jpg", stato: k < 3 ? "usato" : "da_usare",
        descrizione_ai: t, caricato_il: new Date(Date.now() - (k + 2) * 864e5).toISOString() });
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
      limite_profili: piano().profili_inclusi + db.cliente.profili_extra, avvio: db.cliente.avvio });
    const trovaPost = (id) => { const p = db.post.find((x) => x.id === id); if (!p) throw new Error("Post non trovato"); return p; };
    let sessione = null;

    return {
      async sessione() { await pausa(150); sessione = sessione || (sessionStorage.getItem("mk-demo-uscito") ? null : db.utente); return sessione; },
      suCambioAccesso() {},
      async entra() { await pausa(400); sessionStorage.removeItem("mk-demo-uscito"); sessione = db.utente; setTimeout(() => location.reload(), 900); },
      async esci() { sessione = null; sessionStorage.setItem("mk-demo-uscito", "1"); },
      async caricaTutto() { await pausa(); return { utente: { id: db.utente.id, ruolo: "cliente", cliente_id: CID }, cliente: copia({ ...db.cliente, piani: piano() }), impostazioni: copia(db.imp), profili: copia(db.profili), avvio: statoAvvio() }; },
      async piani() { await pausa(); return copia(piani); },
      async statoAvvio() { return statoAvvio(); },
      async aggiornaAttivita(nome, settore, citta) { await pausa(); Object.assign(db.cliente, { nome, settore: settore || null, citta: citta || null }); },
      async salvaImpostazioni(patch) { await pausa(250); Object.assign(db.imp, copia(patch)); return copia(db.imp); },
      async completaConfigurazione() {
        await pausa(300); const s = statoAvvio();
        if (!s.locale || !s.tono) throw new Error("Completa prima il racconto del locale e il tono");
        if (s.profili < 1) throw new Error("Collega almeno un profilo social");
        if (s.foto < 5) throw new Error("Carica almeno 5 foto per partire");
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
      async nonPubblicare(id) { await pausa(); trovaPost(id).stato = "non_pubblicare"; },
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
    };
  }
  window.MarkotingDemo = { creaApi };
})();
