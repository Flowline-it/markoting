/* Markoting · area clienti
   Pagina unica: accesso, configurazione guidata, panoramica, carica, calendario,
   approva, impostazioni, abbonamento. Dati su Supabase (regole di accesso per cliente).
   Con ?demo nell'indirizzo usa dati di prova nel browser (window.MarkotingDemo). */
(function () {
  "use strict";
  const C = window.MARKOTING;
  const DEMO = new URLSearchParams(location.search).has("demo");

  // ------------------------------------------------------------------ costanti
  const SETTORI = ["Ristorante", "Pizzeria", "Bar o caffetteria", "Pasticceria o panificio", "Gelateria", "Negozio",
    "Parrucchiere o estetica", "Palestra o studio", "Hotel o B&B", "Servizi alle imprese", "Altro"];
  const TONI = [
    ["amichevole", "Amichevole e alla mano"], ["caldo", "Caldo e familiare"], ["simpatico", "Simpatico e ironico"],
    ["elegante", "Elegante e curato"], ["professionale", "Professionale e chiaro"]];
  const ORARI = [["09:00", "Mattina"], ["11:30", "Prima di pranzo"], ["13:00", "Ora di pranzo"], ["15:00", "Pomeriggio"], ["18:00", "Fine giornata"], ["18:30", "Prima di cena"], ["21:00", "Dopocena"]];
  const STILI = [["pulito", "Pulito e luminoso"], ["caldo", "Caldo e rustico"], ["colorato", "Colorato e vivace"], ["elegante", "Scuro ed elegante"]];
  const SOCIAL = {
    instagram: { nome: "Instagram", sigla: "IG", colore: "linear-gradient(135deg,#F58529,#DD2A7B,#8134AF)" },
    facebook: { nome: "Facebook", sigla: "f", colore: "#1877F2" },
    googlebusiness: { nome: "Google (scheda attività)", sigla: "G", colore: "#34A853" },
    tiktok: { nome: "TikTok", sigla: "TT", colore: "#111" },
    linkedin: { nome: "LinkedIn", sigla: "in", colore: "#0A66C2" },
  };
  const STATI_POST = {
    da_creare: ["In preparazione", ""], serve_foto: ["Serve una foto", "arancio"], in_creazione: ["In preparazione", ""],
    da_approvare: ["Da approvare", "arancio"], modifica_richiesta: ["Modifica chiesta", "arancio"],
    approvato: ["Approvato", "blu"], programmato: ["Programmato", "blu"], pubblicato: ["Pubblicato", "verde"],
    errore: ["Non uscito", "rosso"], saltato: ["Saltato", ""], non_pubblicare: ["Annullato", ""],
  };
  const STATI_CONTENUTO = { da_analizzare: ["La stiamo guardando", ""], da_usare: ["Pronta", "verde"], usato: ["Usata", "blu"], scartato: ["Scartata", "rosso"] };
  const MODIFICABILE = ["da_creare", "serve_foto", "in_creazione", "da_approvare", "modifica_richiesta", "approvato"];

  // ------------------------------------------------------------------ utilità
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const euro = (n) => Number(n || 0).toLocaleString("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).replace(",00", "");
  const dataLunga = (d) => new Date(d).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
  const dataBreve = (d) => new Date(d).toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" });
  const ora = (d) => new Date(d).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  const giornoKey = (d) => { const x = new Date(d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
  const tag = (testo, tipo) => `<span class="tag ${tipo || ""}">${esc(testo)}</span>`;
  const statoPost = (s) => tag(...(STATI_POST[s] || [s, ""]));
  // scadenza per approvare (come sul server): ora di scadenza del cliente nel giorno di uscita, e comunque 40 minuti prima dell'uscita
  function scadenzaApprovazione(p) {
    const u = new Date(p.uscita_il), limite = new Date(u.getTime() - 40 * 60000);
    const hhmm = String((S.imp && S.imp.scadenza_approvazione) || "").slice(0, 5);
    if (!/^\d\d:\d\d$/.test(hhmm)) return limite;
    const giorno = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(u);
    const guess = new Date(`${giorno}T${hhmm}:00Z`);
    const visto = new Date(guess.toLocaleString("en-US", { timeZone: "Europe/Rome" }));
    const locale = new Date(guess.toLocaleString("en-US", { timeZone: "UTC" }));
    const s0 = new Date(guess.getTime() - (visto - locale));
    return s0 < limite ? s0 : limite;
  }

  // riduce le foto grandi (lato lungo max 2000 px) prima del caricamento: si caricano prima e le grafiche si compongono più in fretta
  async function riduciFoto(file) {
    try {
      if (!file || !/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) || file.size < 1.5e6) return file;
      const bmp = await createImageBitmap(file);
      const sc = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
      if (sc === 1 && file.size < 4e6) return file;
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.88));
      if (!blob) return file;
      return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
    } catch (_) { return file; }
  }

  function toast(msg, errore) {
    const t = $("#toast");
    t.textContent = msg; t.className = "visibile" + (errore ? " errore" : "");
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.className = ""), errore ? 6000 : 3200);
  }
  function errore(e) { console.warn(e); toast(messaggio(e), true); }
  function messaggio(e) {
    const m = (e && (e.message || e.error_description || e.msg)) || String(e || "");
    if (/Failed to fetch|NetworkError/i.test(m)) return "Connessione assente: riprova tra poco.";
    if (/JWT|session|not authenticated/i.test(m)) return "La sessione è scaduta: entra di nuovo.";
    return m || "Qualcosa non ha funzionato. Riprova.";
  }
  async function conAttesa(btn, fn) {
    const testo = btn ? btn.innerHTML : "";
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="rotella"></span>'; }
    try { return await fn(); } catch (e) { errore(e); } finally { if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = testo; } }
  }

  const ICONE = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    carica: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="15" rx="3"/><circle cx="9" cy="11" r="2"/><path d="m21 17-5-5-8 8"/><path d="M12 2v5M9.5 4.5 12 2l2.5 2.5"/></svg>',
    calendario: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/></svg>',
    approva: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    impostazioni: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    abbonamento: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/></svg>',
    altro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>',
    clienti: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></svg>',
    avvisi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>',
    assistente: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/><path d="M12 8.5l.9 1.9 2.1.3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.4 2.1-.3z" fill="currentColor" stroke="none"/></svg>',
    invia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    graffetta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="15" rx="3"/><circle cx="9" cy="11" r="2"/><path d="m21 17-5-5-8 8"/></svg>',
    microfono: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    nuovo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
  };

  // ------------------------------------------------------------------ dati (Supabase)
  function creaApi() {
    const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit" },
    });
    let utente = null, clienteId = null;
    const ok = (r) => { if (r.error) throw r.error; return r.data; };

    async function funzione(azione, extra, nome) {
      const { data, error } = await sb.functions.invoke(nome || "social-app", { body: { azione, ...extra } });
      if (error) {
        let msg = error.message;
        try { const j = await error.context.json(); if (j && j.errore) msg = j.errore; } catch (_) { /* risposta non leggibile */ }
        throw new Error(msg);
      }
      if (data && data.ok === false) throw new Error(data.errore);
      return data;
    }

    return {
      async sessione() { const { data } = await sb.auth.getSession(); utente = data.session ? data.session.user : null; return utente; },
      suCambioAccesso(cb) { sb.auth.onAuthStateChange((_e, s) => { utente = s ? s.user : null; cb(utente); }); },
      async entra(email) {
        ok(await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: false } }));
      },
      async esci() { await sb.auth.signOut(); utente = null; clienteId = null; },
      async caricaTutto() {
        const u = ok(await sb.from("utenti").select("*").eq("id", utente.id).maybeSingle());
        if (!u) return { utente: null };
        if (u.ruolo === "admin" && !u.cliente_id) return { utente: u, admin: true };
        clienteId = u.cliente_id;
        const [cliente, imp, profili, avvio] = await Promise.all([
          sb.from("clienti").select("*, piani(*)").eq("id", clienteId).single().then(ok),
          sb.from("impostazioni").select("*").eq("cliente_id", clienteId).single().then(ok),
          sb.from("profili_social").select("*").eq("cliente_id", clienteId).order("collegato_il").then(ok),
          sb.rpc("stato_avvio").then(ok),
        ]);
        return { utente: u, admin: u.ruolo === "admin", cliente, impostazioni: imp, profili, avvio };
      },
      async piani() { return ok(await sb.from("piani").select("*").eq("attivo", true).order("prezzo_mensile")); },
      async statoAvvio() { return ok(await sb.rpc("stato_avvio")); },
      async aggiornaAttivita(nome, settore, citta) { ok(await sb.rpc("aggiorna_attivita", { p_nome: nome, p_settore: settore, p_citta: citta })); },
      async salvaImpostazioni(patch) { return ok(await sb.from("impostazioni").update(patch).eq("cliente_id", clienteId).select().single()); },
      async completaConfigurazione() { return ok(await sb.rpc("completa_configurazione")); },
      async caricaLogo(file) {
        const est = (file.name.split(".").pop() || "png").toLowerCase();
        const path = `${clienteId}/kit/logo-${Date.now()}.${est}`;
        ok(await sb.storage.from("contenuti").upload(path, file, { contentType: file.type, upsert: true }));
        return path;
      },
      async contenuti() { return ok(await sb.from("contenuti").select("*").eq("cliente_id", clienteId).order("caricato_il", { ascending: false }).limit(300)); },
      async caricaFile(file, nota) {
        file = await riduciFoto(file);
        const est = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
        const casuale = Math.random().toString(36).slice(2, 8);
        const path = `${clienteId}/originali/${Date.now()}-${casuale}.${est}`;
        ok(await sb.storage.from("contenuti").upload(path, file, { contentType: file.type }));
        try {
          return ok(await sb.from("contenuti").insert({
            cliente_id: clienteId, storage_path: path, tipo: file.type.startsWith("video") ? "video" : "foto",
            nome_file: file.name.slice(0, 200), nota_cliente: nota || null, canale: "app", caricato_da: utente.id,
          }).select().single());
        } catch (e) { await sb.storage.from("contenuti").remove([path]); throw e; }
      },
      async eliminaContenuto(c) {
        ok(await sb.from("contenuti").delete().eq("id", c.id));
        await sb.storage.from("contenuti").remove([c.storage_path]);
      },
      async urlFirmati(paths) {
        const validi = paths.filter(Boolean);
        if (!validi.length) return {};
        const r = ok(await sb.storage.from("contenuti").createSignedUrls(validi, 3600));
        const m = {}; r.forEach((x) => { if (x.signedUrl) m[x.path] = x.signedUrl; }); return m;
      },
      async post(da, a) {
        return ok(await sb.from("post").select("*").eq("cliente_id", clienteId).gte("uscita_il", da.toISOString()).lt("uscita_il", a.toISOString()).order("uscita_il"));
      },
      async postDaVedere() {
        const ora = new Date(); ora.setHours(0, 0, 0, 0);
        return ok(await sb.from("post").select("*").eq("cliente_id", clienteId)
          .in("stato", ["da_approvare", "modifica_richiesta", "approvato", "serve_foto"])
          .gte("uscita_il", ora.toISOString()).order("uscita_il").limit(50));
      },
      async approva(id) { return ok(await sb.rpc("approva_post", { p_post: id })); },
      async richiediModifica(id, testo) { return ok(await sb.rpc("richiedi_modifica", { p_post: id, p_testo: testo })); },
      async scegliFormato(id, formato) { return ok(await sb.rpc("scegli_formato", { p_post: id, p_formato: formato })); },
      async nonPubblicare(id) { return ok(await sb.rpc("non_pubblicare", { p_post: id })); },
      async pubblicaIl(id, quando, piattaforme) { return ok(await sb.rpc("pubblica_il", { p_post: id, p_uscita: quando.toISOString(), p_piattaforme: piattaforme || null })); },
      async impostaPiattaforme(id, lista) { return ok(await sb.rpc("imposta_piattaforme", { p_post: id, p_piattaforme: lista })); },
      async pagamenti() { return ok(await sb.from("pagamenti").select("*").eq("cliente_id", clienteId).order("creato_il", { ascending: false }).limit(24)); },
      async linkCollegamento(piattaforma) {
        const ritorno = location.origin + location.pathname + "?collegato=1";
        return (await funzione("link_collegamento", { piattaforma, ritorno })).url;
      },
      async verificaCollegamenti() { return (await funzione("verifica_collegamenti")).profili; },
      async scollega(id) { await funzione("scollega", { profilo_id: id }); },
      // ---- assistente "Chiedi a Markoting"
      async assistente(azione, extra) { return await funzione(azione, extra || {}, "social-assistente"); },
      async piano(azione, extra) { return await funzione(azione, extra || {}, "social-piano"); },
      async analizzaFoto() { return await funzione("analizza", {}, "social-contenuti"); },
      async usoAssistente() { return ok(await sb.rpc("mio_uso_assistente")); },
      // ---- pannello Flowline (le regole del database danno accesso solo agli admin)
      admin: {
        async clienti() { return ok(await sb.from("clienti").select("*, piani(*), profili_social(id, piattaforma, stato), utenti(email)").order("creato_il", { ascending: false })); },
        async postPeriodo(da, a) { return ok(await sb.from("post").select("id, cliente_id, stato, uscita_il, titolo, tema, origine").gte("uscita_il", da.toISOString()).lt("uscita_il", a.toISOString()).order("uscita_il")); },
        async avvisi(soloAperti) {
          let q = sb.from("avvisi").select("*, clienti(nome)").order("creato_il", { ascending: false }).limit(200);
          if (soloAperti) q = q.eq("risolto", false);
          return ok(await q);
        },
        async risolviAvviso(id) { ok(await sb.from("avvisi").update({ risolto: true, risolto_il: new Date().toISOString() }).eq("id", id)); },
        async cliente(id) {
          const [cliente, impostazioni, profili, pagamenti, avvisi, eventi] = await Promise.all([
            sb.from("clienti").select("*, piani(*), utenti(email, nome, ruolo)").eq("id", id).single().then(ok),
            sb.from("impostazioni").select("*").eq("cliente_id", id).maybeSingle().then(ok),
            sb.from("profili_social").select("*").eq("cliente_id", id).order("collegato_il").then(ok),
            sb.from("pagamenti").select("*").eq("cliente_id", id).order("creato_il", { ascending: false }).limit(24).then(ok),
            sb.from("avvisi").select("*").eq("cliente_id", id).order("creato_il", { ascending: false }).limit(50).then(ok),
            sb.from("eventi").select("*").eq("cliente_id", id).order("ricevuto_il", { ascending: false }).limit(30).then(ok),
          ]);
          return { cliente, impostazioni, profili, pagamenti, avvisi, eventi };
        },
        async contenuti(id) { return ok(await sb.from("contenuti").select("*").eq("cliente_id", id).order("caricato_il", { ascending: false }).limit(200)); },
        async post(id, da, a) { return ok(await sb.from("post").select("*").eq("cliente_id", id).gte("uscita_il", da.toISOString()).lt("uscita_il", a.toISOString()).order("uscita_il")); },
        async aggiornaCliente(id, patch) { return ok(await sb.from("clienti").update(patch).eq("id", id).select("*, piani(*)").single()); },
        async aggiornaPost(id, patch) { return ok(await sb.from("post").update(patch).eq("id", id).select().single()); },
        async aggiornaImpostazioni(id, patch) { return ok(await sb.from("impostazioni").update(patch).eq("cliente_id", id).select().single()); },
        async aggiornaContenuto(id, patch) { return ok(await sb.from("contenuti").update(patch).eq("id", id).select().single()); },
        async nuovoCliente(dati) { return await funzione("admin_nuovo_cliente", dati); },
        async linkAccesso(email) { return (await funzione("admin_link_accesso", { email })).link; },
      },
    };
  }

  const api = DEMO ? window.MarkotingDemo.creaApi() : creaApi();

  // ------------------------------------------------------------------ stato e navigazione
  const S = { utente: null, cliente: null, imp: null, profili: [], avvio: null, admin: false, meseCal: null, cacheUrl: {} };
  const PAGINE = {
    home: { titolo: "Panoramica", icona: "home", render: paginaHome },
    assistente: { titolo: "Assistente", icona: "assistente", render: paginaAssistente },
    carica: { titolo: "Carica", icona: "carica", render: paginaCarica },
    calendario: { titolo: "Calendario", icona: "calendario", render: paginaCalendario },
    approva: { titolo: "Approva", icona: "approva", render: paginaApprova },
    impostazioni: { titolo: "Impostazioni", icona: "impostazioni", render: paginaImpostazioni },
    abbonamento: { titolo: "Abbonamento", icona: "abbonamento", render: paginaAbbonamento },
    avvio: { titolo: "Configurazione", icona: "home", render: paginaAvvio },
    altro: { titolo: "Altro", icona: "altro", render: paginaAltro },
  };
  const pagina = () => { const h = location.hash.replace(/^#\/?/, "").split("?")[0]; return PAGINE[h] ? h : ""; };
  const vai = (p) => { if (location.hash !== "#/" + p) location.hash = "#/" + p; else mostra(); };
  window.addEventListener("hashchange", () => mostra());

  function urlFirmato(path) { return /^(https?:\/\/|data:)/.test(path || "") ? path : S.cacheUrl[path] || ""; }
  async function preparaUrl(paths) {
    const mancanti = [...new Set(paths.filter((p) => p && !/^https?:\/\//.test(p) && !S.cacheUrl[p]))];
    if (!mancanti.length) return;
    try { Object.assign(S.cacheUrl, await api.urlFirmati(mancanti)); } catch (e) { console.warn(e); }
  }

  // ------------------------------------------------------------------ avvio
  async function inizia() {
    try {
      const u = await api.sessione();
      api.suCambioAccesso((nuovo) => { if (!!nuovo !== !!S.utente) { S.utente = nuovo; if (nuovo) caricaECorri(); else schermataAccesso(); } });
      if (!u) return schermataAccesso();
      S.utente = u;
      await caricaECorri();
    } catch (e) { console.error(e); schermataErrore(e); }
  }

  async function caricaECorri() {
    try {
      const d = await api.caricaTutto();
      if (!d.utente) return schermataNessunCliente();
      S.admin = !!d.admin;
      if (S.admin && !d.cliente) { if (!inAdmin()) location.replace("#/admin"); return mostra(); }
      S.cliente = d.cliente; S.imp = d.impostazioni; S.profili = d.profili || []; S.avvio = d.avvio;
      const q = new URLSearchParams(location.search);
      if (q.has("collegato") || q.has("connected") || q.has("error")) return ritornoCollegamento(q);
      if (!pagina() && !(S.admin && inAdmin())) location.replace("#/" + (S.admin ? "admin" : S.cliente.avvio === "configurazione" ? "avvio" : "home"));
      mostra();
    } catch (e) { console.error(e); schermataErrore(e); }
  }

  async function ritornoCollegamento(q) {
    const err = q.get("error");
    const pulito = location.pathname + (DEMO ? "?demo" : "") + "#/" + (S.cliente.avvio === "configurazione" ? "avvio" : "impostazioni");
    history.replaceState(null, "", pulito);
    if (err) toast("Collegamento non riuscito: " + err.replace(/_/g, " "), true);
    try { S.profili = await api.verificaCollegamenti(); S.avvio = await api.statoAvvio(); if (!err) toast("Profilo collegato!"); }
    catch (e) { errore(e); }
    mostra();
  }

  // ------------------------------------------------------------------ schermate fuori dall'area
  function bandaDemo() { return DEMO ? '<div class="demo-banda">Modalità <b>demo</b>: dati di prova, niente viene salvato davvero.</div>' : ""; }

  function schermataAccesso(inviata) {
    $("#app").innerHTML = bandaDemo() + `
      <div class="accesso">
        <aside class="accesso-lato">
          <div class="marchio"><span class="m">M</span><span>${esc(C.nome)}</span></div>
          <div>
            <h2>I tuoi social, <span class="accento">senza pensieri</span>.</h2>
            <ul><li>Carichi foto e video quando vuoi</li><li>Noi prepariamo il piano e scriviamo i post</li><li>Tu approvi con un tocco, al resto pensiamo noi</li></ul>
          </div>
          <p class="piccolo-testo" style="color:#9A9A9A">Un servizio Flowline</p>
        </aside>
        <main class="accesso-box">
          <div class="marchio" style="margin-bottom:28px"><span class="m">M</span><span>${esc(C.nome)}<small>Area clienti</small></span></div>
          ${inviata ? `
            <h1>Controlla la tua email</h1>
            <p>Ti abbiamo mandato un link per entrare a <b>${esc(inviata)}</b>. Aprilo da questo dispositivo: vale un'ora.</p>
            <p class="piccolo-testo">Non arriva? Guarda nello spam o <a href="#" id="riprova">riprova</a>.</p>` : `
            <h1>Entra</h1>
            <p>Scrivi l'email con cui ti sei iscritto: ti mandiamo un link per entrare, senza password.</p>
            <form id="form-accesso">
              <div class="campo"><label for="email">Email</label><input id="email" type="email" autocomplete="email" required placeholder="nome@locale.it"></div>
              <button class="btn primario pieno" type="submit">Mandami il link</button>
            </form>
            <p class="piccolo-testo" style="margin-top:18px">Problemi? Scrivi a <a href="mailto:${esc(C.emailAssistenza)}">${esc(C.emailAssistenza)}</a>.</p>`}
        </main>
      </div>`;
    const f = $("#form-accesso");
    if (f) f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const email = $("#email").value.trim().toLowerCase();
      await conAttesa(f.querySelector("button"), async () => {
        try { await api.entra(email); schermataAccesso(email); }
        catch (e) {
          if (/signups not allowed|not found|Signups/i.test(e.message || "")) throw new Error("Questa email non risulta iscritta. Controlla di averla scritta bene.");
          throw e;
        }
      });
    });
    const r = $("#riprova"); if (r) r.addEventListener("click", (e) => { e.preventDefault(); schermataAccesso(); });
  }

  function schermataSemplice(titolo, testo, conEsci) {
    $("#app").innerHTML = bandaDemo() + `<div class="accesso"><main class="accesso-box">
      <div class="marchio" style="margin-bottom:28px"><span class="m">M</span><span>${esc(C.nome)}</span></div>
      <h1>${esc(titolo)}</h1><p>${testo}</p>
      ${conEsci ? '<button class="btn" id="esci-semplice">Esci</button>' : '<button class="btn" onclick="location.reload()">Riprova</button>'}
    </main></div>`;
    const b = $("#esci-semplice"); if (b) b.addEventListener("click", async () => { await api.esci(); schermataAccesso(); });
  }
  const schermataNessunCliente = () => schermataSemplice("Accesso non collegato", `Questa email non è ancora collegata a un abbonamento. Scrivi a <a href="mailto:${esc(C.emailAssistenza)}">${esc(C.emailAssistenza)}</a> e sistemiamo subito.`, true);
  const schermataErrore = (e) => schermataSemplice("Qualcosa non ha funzionato", esc(messaggio(e)), false);

  // ------------------------------------------------------------------ guscio
  function daApprovare() { return S._daApprovare || 0; }
  const partiHash = () => location.hash.replace(/^#\/?/, "").split("?")[0].split("/");
  const inAdmin = () => partiHash()[0] === "admin";
  let ADMIN = null;
  function mostra() {
    if (S.admin && inAdmin()) return mostraAdmin(partiHash().slice(1));
    if (!S.cliente) { if (S.admin) location.replace("#/admin"); return; }
    const p = pagina() || "home";
    const def = PAGINE[p];
    document.title = def.titolo + " · " + C.nome;
    const voci = ["home", "assistente", "carica", "calendario", "approva", "impostazioni", "abbonamento"];
    const voce = (k, perMobile) => {
      const d = PAGINE[k]; const n = k === "approva" ? daApprovare() : 0;
      const attiva = p === k || (k === "altro" && ["impostazioni", "abbonamento", "altro", "carica"].includes(p)) || (k === "home" && p === "avvio");
      return `<a href="#/${k}" class="${attiva ? "attivo" : ""}" ${attiva ? 'aria-current="page"' : ""}>${ICONE[d.icona]}<span>${perMobile && k === "altro" ? "Altro" : d.titolo}</span>${n ? `<span class="pallino">${n}</span>` : ""}</a>`;
    };
    $("#app").innerHTML = bandaDemo() + `
      <div class="guscio">
        <nav class="barra-lato" aria-label="Menu">
          <div class="marchio"><span class="m">M</span><span>${esc(C.nome)}<small>${esc(S.cliente.nome)}</small></span></div>
          ${voci.map((k) => voce(k)).join("")}
          ${S.admin ? `<a href="#/admin" class="link-pannello">${ICONE.clienti}<span>Pannello Flowline</span></a>` : ""}
          <div class="fondo-lato">
            <div>${esc(S.utente.email || "")}</div>
            <button class="btn leggero piccolo" data-esci style="padding-left:0">Esci</button>
          </div>
        </nav>
        <div>
          <header class="mobile-testa">
            <div class="marchio"><span class="m">M</span><span>${esc(C.nome)}</span></div>
            <span class="piccolo-testo">${esc(S.cliente.nome)}</span>
          </header>
          <main class="contenuto" id="vista"><div class="vuoto"><span class="rotella"></span></div></main>
        </div>
        <nav class="nav-basso" aria-label="Menu">
          ${["home", "assistente", "calendario", "approva", "altro"].map((k) => voce(k, true)).join("")}
        </nav>
      </div>`;
    $$("[data-esci]").forEach((b) => b.addEventListener("click", esci));
    Promise.resolve(def.render($("#vista"))).catch((e) => { errore(e); $("#vista").innerHTML = `<div class="vuoto">${esc(messaggio(e))}</div>`; });
    aggiornaContatore();
    window.scrollTo(0, 0);
  }
  // ------------------------------------------------------------------ pannello Flowline
  function mostraAdmin(parti) {
    if (!ADMIN) {
      if (!window.MarkotingAdmin) { $("#app").innerHTML = '<div class="vuoto">Pannello non disponibile.</div>'; return; }
      ADMIN = window.MarkotingAdmin({ api, S, $, $$, esc, euro, tag, toast, errore, conAttesa, dataBreve, dataLunga, ora, statoPost, SOCIAL, STATI_POST, preparaUrl, urlFirmato, vai, mostra });
    }
    const chiave = ADMIN.pagine[parti[0] || ""] ? parti[0] || "" : "";
    const def = ADMIN.pagine[chiave];
    document.title = def.titolo + " · Pannello " + C.nome;
    const attiva = def.menu !== undefined ? def.menu : chiave;
    const voce = (k2) => { const d = ADMIN.pagine[k2]; const on = attiva === k2;
      return `<a href="#/admin${k2 ? "/" + k2 : ""}" class="${on ? "attivo" : ""}" ${on ? 'aria-current="page"' : ""}>${ICONE[d.icona]}<span>${d.titolo}</span></a>`; };
    $("#app").innerHTML = bandaDemo() + `
      <div class="guscio admin">
        <nav class="barra-lato" aria-label="Menu Flowline">
          <div class="marchio"><span class="m">M</span><span>${esc(C.nome)}<small>Pannello Flowline</small></span></div>
          ${ADMIN.menu.map(voce).join("")}
          ${S.cliente ? `<a href="#/home" class="link-pannello">${ICONE.home}<span>Area cliente · ${esc(S.cliente.nome)}</span></a>` : ""}
          <div class="fondo-lato"><div>${esc(S.utente.email || "")}</div><button class="btn leggero piccolo" data-esci style="padding-left:0">Esci</button></div>
        </nav>
        <div>
          <header class="mobile-testa"><div class="marchio"><span class="m">M</span><span>Pannello</span></div>
            ${S.cliente ? '<a class="piccolo-testo" href="#/home">Area cliente →</a>' : '<button class="btn leggero piccolo" data-esci>Esci</button>'}</header>
          <main class="contenuto" id="vista"><div class="vuoto"><span class="rotella"></span></div></main>
        </div>
        <nav class="nav-basso quattro" aria-label="Menu Flowline">${ADMIN.menu.map(voce).join("")}</nav>
      </div>`;
    $$("[data-esci]").forEach((b) => b.addEventListener("click", esci));
    Promise.resolve(def.render($("#vista"), parti[1])).catch((e) => { errore(e); $("#vista").innerHTML = `<div class="vuoto">${esc(messaggio(e))}</div>`; });
    window.scrollTo(0, 0);
  }

  async function esci() { await api.esci(); S.cliente = null; S.utente = null; S.admin = false; ADMIN = null; history.replaceState(null, "", location.pathname + (DEMO ? "?demo" : "")); schermataAccesso(); }
  async function aggiornaContatore() {
    try {
      const lista = await api.postDaVedere();
      const n = lista.filter((x) => x.stato === "da_approvare" && x.origine !== "esterno").length;
      if (n !== S._daApprovare) { S._daApprovare = n; $$('a[href="#/approva"]').forEach((a) => { const v = a.querySelector(".pallino"); if (v) v.remove(); if (n) a.insertAdjacentHTML("beforeend", `<span class="pallino">${n}</span>`); }); }
    } catch (_) { /* il contatore non è essenziale */ }
  }

  // ------------------------------------------------------------------ panoramica
  function passiAvvio(a) {
    return [
      { k: "locale", fatto: a.locale, testo: "Racconta il tuo locale", passo: 1 },
      { k: "tono", fatto: a.tono, testo: "Scegli il tono dei post", passo: 2 },
      { k: "kit", fatto: a.kit, testo: "Logo e colori", passo: 3 },
      { k: "profili", fatto: a.profili > 0, testo: "Collega i tuoi social", passo: 4 },
      { k: "foto", fatto: a.foto >= 10, testo: `Carica le prime foto (${Math.min(a.foto, 10)}/10)`, passo: 5 },
    ];
  }

  async function paginaHome(v) {
    const a = S.avvio || {};
    const inAvvio = S.cliente.avvio === "configurazione";
    const oggi = new Date(); oggi.setHours(0, 0, 0, 0);
    const fra = new Date(oggi); fra.setDate(fra.getDate() + 14);
    const [prossimi, daVedere, cont] = await Promise.all([api.post(oggi, fra), api.postDaVedere(), api.contenuti()]);
    const daApp = daVedere.filter((x) => x.stato === "da_approvare" && x.origine !== "esterno");
    const pronte = cont.filter((c) => c.stato === "da_usare" || c.stato === "da_analizzare").length;
    const nome = (S.imp && S.imp.referente) || S.cliente.nome;
    const passi = passiAvvio(a); const fatti = passi.filter((x) => x.fatto).length;
    const ultimo = S.cliente.ultimo_caricamento_il ? Math.floor((Date.now() - new Date(S.cliente.ultimo_caricamento_il)) / 864e5) : null;
    const profiliKo = S.profili.filter((p) => p.stato === "da_ricollegare");
    v.innerHTML = `
      <div class="testata"><div><h1>Ciao, ${esc(nome)}</h1><p>${esc(dataLunga(new Date()))}</p></div>
        <div class="riga" style="gap:8px;flex-wrap:wrap"><a class="btn primario" href="#/assistente">${ICONE.assistente} Chiedi un post</a><a class="btn" href="#/carica">${ICONE.carica} Carica foto</a></div></div>
      ${inAvvio ? `
        <div class="scheda" style="margin-bottom:16px">
          <div class="riga spazio"><h2 style="margin:0">Completa l'avvio</h2><span class="piccolo-testo">${fatti} di ${passi.length}</span></div>
          <div class="barra-progresso" style="margin:12px 0 16px"><div style="width:${fatti / passi.length * 100}%"></div></div>
          <ul class="lista-avvio">${passi.map((x) => `<li class="${x.fatto ? "fatto" : ""}"><span class="spunta">${x.fatto ? "✓" : ""}</span><span>${esc(x.testo)}</span>${x.fatto ? "" : `<a class="btn piccolo" href="#/avvio" data-passo="${x.passo}">Fai ora</a>`}</li>`).join("")}</ul>
        </div>` : ""}
      ${daApp.length ? (() => { const sc = daApp.map(scadenzaApprovazione).sort((a, b) => a - b)[0]; return `<div class="avviso attenzione"><span>🔔</span><p><b>${daApp.length === 1 ? "Hai un post da approvare" : `Hai ${daApp.length} post da approvare`}.</b> Il primo va approvato entro ${esc(dataLunga(sc))} alle ${esc(ora(sc))}, altrimenti non esce. <a href="#/approva">Approva ora</a></p></div>`; })() : ""}
      ${profiliKo.length ? `<div class="avviso attenzione"><span>⚠️</span><p><b>${profiliKo.map((p) => esc((SOCIAL[p.piattaforma] || {}).nome || p.piattaforma)).join(", ")}</b> va ricollegato: finché non lo fai lì non pubblichiamo. <a href="#/impostazioni">Ricollega</a></p></div>` : ""}
      ${!inAvvio && ultimo !== null && ultimo > 10 ? `<div class="avviso info"><span>📸</span><p>Sono ${ultimo} giorni che non carichi foto nuove: con materiale fresco i post vengono meglio. <a href="#/carica">Carica ora</a></p></div>` : ""}
      <div class="griglia tre" style="margin-bottom:16px">
        <a class="scheda" href="#/approva" style="text-decoration:none"><div class="numero">${daApp.length}</div><div class="etichetta">post da approvare</div></a>
        <a class="scheda" href="#/calendario" style="text-decoration:none"><div class="numero">${prossimi.filter((p) => !["non_pubblicare", "saltato"].includes(p.stato)).length}</div><div class="etichetta">post nei prossimi 14 giorni</div></a>
        <a class="scheda" href="#/carica" style="text-decoration:none"><div class="numero">${pronte}</div><div class="etichetta">foto e video pronti da usare</div></a>
      </div>
      <div class="scheda">
        <div class="riga spazio"><h2 style="margin:0">Prossimi post</h2><a href="#/calendario" class="piccolo-testo">Calendario →</a></div>
        ${prossimi.length ? `<div class="lista-prossimi">${prossimi.slice(0, 6).map((p) => `
          <button class="prossimo" data-post="${esc(p.id)}"><span class="quando"><b>${esc(dataLunga(p.uscita_il))}</b><span class="piccolo-testo"> · ore ${esc(ora(p.uscita_il))}</span></span>
          <span class="cosa">${esc(p.titolo || p.tema || "Post")}</span>${statoPost(p.stato)}</button>`).join("")}</div>`
        : `<div class="vuoto"><div class="icona-vuoto">🗓️</div>${inAvvio ? "Il primo piano arriva appena completi l'avvio." : "Stiamo preparando i prossimi post."}</div>`}
      </div>`;
    $$("[data-passo]", v).forEach((b) => b.addEventListener("click", () => { S.passoAvvio = Number(b.dataset.passo); }));
    $$("[data-post]", v).forEach((r) => r.addEventListener("click", () => apriPost(prossimi.find((p) => p.id === r.dataset.post))));
  }

  // ------------------------------------------------------------------ configurazione guidata
  const PASSI = ["Il tuo locale", "Il tono", "Logo e colori", "I tuoi social", "Le prime foto"];

  async function paginaAvvio(v) {
    S.avvio = await api.statoAvvio();
    if (!S.passoAvvio) { const p = passiAvvio(S.avvio).find((x) => !x.fatto); S.passoAvvio = p ? p.passo : 5; }
    const n = S.passoAvvio;
    v.innerHTML = `
      <div class="testata"><div><h1>Configuriamo i tuoi social</h1><p>Passo ${n} di ${PASSI.length} · ${PASSI[n - 1]} · circa 10 minuti in tutto</p></div>
        ${S.cliente.avvio !== "configurazione" ? '<a class="btn" href="#/home">Torna alla panoramica</a>' : ""}</div>
      <div class="passi" aria-hidden="true">${PASSI.map((_, i) => `<span class="${i < n ? "fatto" : ""}"></span>`).join("")}</div>
      <div class="scheda" id="passo"></div>`;
    const box = $("#passo", v);
    const avanti = (dove) => { S.passoAvvio = dove; mostra(); };
    if (n === 1) passoLocale(box, () => avanti(2));
    if (n === 2) passoTono(box, () => avanti(1), () => avanti(3));
    if (n === 3) passoKit(box, () => avanti(2), () => avanti(4));
    if (n === 4) passoSocial(box, () => avanti(3), () => avanti(5));
    if (n === 5) await passoFoto(box, () => avanti(4));
  }

  function formLocale(i, c) {
    return `
      <div class="campo"><label for="f-nome">Nome del locale</label><input id="f-nome" type="text" required maxlength="120" value="${esc(c.nome)}"></div>
      <div class="griglia due">
        <div class="campo"><label for="f-settore">Che attività è</label><select id="f-settore"><option value="">Scegli…</option>${SETTORI.map((s) => `<option ${c.settore === s ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></div>
        <div class="campo"><label for="f-citta">Città</label><input id="f-citta" type="text" maxlength="80" value="${esc(c.citta || "")}" placeholder="Es. Padova"></div>
      </div>
      <div class="campo"><label for="f-descr">Raccontaci il locale</label>
        <p class="aiuto">Cosa fate, cosa vi rende diversi, la storia. Bastano poche righe, come le diresti a un cliente.</p>
        <textarea id="f-descr" maxlength="1500" placeholder="Es. Pizzeria di famiglia dal 1998, impasto a 48 ore, forno a legna, ingredienti dei produttori della zona…">${esc(i.descrizione || "")}</textarea></div>
      <div class="griglia due">
        <div class="campo"><label for="f-target">A chi vi rivolgete</label><input id="f-target" type="text" maxlength="300" value="${esc(i.target || "")}" placeholder="Es. famiglie, coppie, studenti"></div>
        <div class="campo"><label for="f-forza">Cosa volete far conoscere</label><input id="f-forza" type="text" maxlength="300" value="${esc(i.punti_forza || "")}" placeholder="Es. la pizza del mese, il pranzo veloce"></div>
      </div>`;
  }
  async function salvaLocale() {
    const nome = $("#f-nome").value.trim();
    if (!nome) throw new Error("Scrivi il nome del locale.");
    const descr = $("#f-descr").value.trim();
    if (descr.length < 20) throw new Error("Racconta il locale in almeno una riga: ci serve per scrivere post che vi somiglino.");
    await api.aggiornaAttivita(nome, $("#f-settore").value, $("#f-citta").value.trim());
    S.imp = await api.salvaImpostazioni({ descrizione: descr, target: $("#f-target").value.trim() || null, punti_forza: $("#f-forza").value.trim() || null });
    Object.assign(S.cliente, { nome, settore: $("#f-settore").value || null, citta: $("#f-citta").value.trim() || null });
  }
  function passoLocale(box, dopo) {
    box.innerHTML = `<h2>Il tuo locale</h2>${formLocale(S.imp, S.cliente)}<div class="azioni"><button class="btn primario" id="ok">Salva e continua</button></div>`;
    $("#ok", box).addEventListener("click", (e) => conAttesa(e.currentTarget, async () => { await salvaLocale(); dopo(); }));
  }

  function formTono(i) {
    const scelto = TONI.find((t) => t[0] === i.tono) ? i.tono : (i.tono ? "altro" : "");
    const orari = Array.isArray(i.orari_preferiti) ? i.orari_preferiti : [];
    return `
      <div class="campo"><span class="titolo-campo">Come volete parlare ai clienti?</span>
        <div class="scelte" role="radiogroup">${TONI.map(([k, t]) => `<label class="scelta"><input type="radio" name="tono" value="${k}" ${scelto === k ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}
        <label class="scelta"><input type="radio" name="tono" value="altro" ${scelto === "altro" ? "checked" : ""}><span>Altro…</span></label></div>
        <input id="f-tono-altro" type="text" maxlength="120" class="${scelto === "altro" ? "" : "nascosto"}" placeholder="Descrivi il tono in poche parole" value="${scelto === "altro" ? esc(i.tono) : ""}"></div>
      <div class="campo"><label for="f-evitare">Cosa non dobbiamo mai scrivere</label>
        <p class="aiuto">Parole, argomenti o promesse da evitare. Facoltativo.</p>
        <textarea id="f-evitare" maxlength="800" placeholder="Es. niente emoji, non parlare di prezzi, non chiamarci 'trattoria'">${esc(i.cose_da_evitare || "")}</textarea></div>
      ${campoFrequenza(i)}
      ${campoFormato(i)}
      <div class="campo"><span class="titolo-campo">Quando preferite che escano i post</span>
        <div class="scelte">${ORARI.map(([o, t]) => `<label class="scelta"><input type="checkbox" name="orari" value="${o}" ${orari.includes(o) ? "checked" : ""}><span>${t} · ${o}</span></label>`).join("")}</div>
        <p class="aiuto">Se non scegliete nulla decidiamo noi gli orari migliori.</p></div>`;
  }
  // quanti post a settimana: di norma quelli del piano (sul Pro 7), oppure meno
  function campoFrequenza(i) {
    const pi = (S.cliente && S.cliente.piani) || {};
    const max = pi.post_settimana || (pi.post_max_giorno || 2) * 7;
    const norma = pi.post_settimana || 7;
    const scelte = [];
    for (let n = 1; n <= max; n++) scelte.push(n);
    return `<div class="campo"><label for="f-frequenza">Quanti post a settimana</label>
      <p class="aiuto">Il piano editoriale di ogni mese si prepara su questo numero.${pi.post_settimana ? ` Il tuo piano ne comprende fino a ${max}.` : " Il tuo piano non ha un limite fisso: fino a 2 al giorno."}</p>
      <select id="f-frequenza"><option value="">Come da piano (${norma})</option>${scelte.map((n) => `<option value="${n}" ${Number(i.post_settimana) === n ? "selected" : ""}>${n} a settimana${n === 7 ? " (uno al giorno)" : n === 14 ? " (due al giorno)" : ""}</option>`).join("")}</select></div>`;
  }
  // formato dei post: decidiamo noi, sempre post singolo, oppure carosello (più immagini da scorrere)
  const FORMATI = [["automatico", "Decidiamo noi (consigliato)", "Post singolo di solito, carosello quando l'idea si presta: un elenco di consigli, più foto della stessa serata, un articolo."],
    ["singolo", "Post singolo", "Una sola immagine per post."], ["carosello", "Carosello", "Più immagini da scorrere: le tue foto in sequenza oppure grafiche con i punti principali."]];
  function campoFormato(i) {
    const f = i.formato_post || "automatico";
    return `<div class="campo"><span class="titolo-campo">Formato dei post</span>
      <div class="scelte">${FORMATI.map(([k, t]) => `<label class="scelta"><input type="radio" name="formato" value="${k}" ${f === k ? "checked" : ""}><span>${t}</span></label>`).join("")}</div>
      <p class="aiuto" data-aiuto-formato>${esc((FORMATI.find((x) => x[0] === f) || FORMATI[0])[2])} Puoi cambiarlo anche su ogni singolo post.</p></div>`;
  }
  function leggiTono(box) {
    const r = $('input[name="tono"]:checked', box);
    let tono = r ? r.value : "";
    if (tono === "altro") tono = $("#f-tono-altro", box).value.trim();
    if (!tono) throw new Error("Scegli il tono dei post.");
    const freq = $("#f-frequenza", box);
    return { tono, cose_da_evitare: $("#f-evitare", box).value.trim() || null, orari_preferiti: $$('input[name="orari"]:checked', box).map((x) => x.value),
      post_settimana: freq && freq.value ? Number(freq.value) : null,
      ...($('input[name="formato"]:checked', box) ? { formato_post: $('input[name="formato"]:checked', box).value } : {}) };
  }
  function attivaTonoAltro(box) {
    $$('input[name="formato"]', box).forEach((r) => r.addEventListener("change", () => {
      const x = FORMATI.find((y) => y[0] === r.value); const p = $("[data-aiuto-formato]", box);
      if (x && p) p.textContent = `${x[2]} Puoi cambiarlo anche su ogni singolo post.`;
    }));
    $$('input[name="tono"]', box).forEach((r) => r.addEventListener("change", () => $("#f-tono-altro", box).classList.toggle("nascosto", r.value !== "altro" || !r.checked)));
  }
  function passoTono(box, indietro, dopo) {
    box.innerHTML = `<h2>Il tono dei post</h2>${formTono(S.imp)}<div class="azioni"><button class="btn" id="ind">Indietro</button><button class="btn primario" id="ok">Salva e continua</button></div>`;
    attivaTonoAltro(box);
    $("#ind", box).addEventListener("click", indietro);
    $("#ok", box).addEventListener("click", (e) => conAttesa(e.currentTarget, async () => { S.imp = await api.salvaImpostazioni(leggiTono(box)); dopo(); }));
  }

  function formKit(i) {
    const kit = i.kit || {};
    const colori = (kit.colori && kit.colori.length ? kit.colori : ["#F59322", "#141414", "#FFFFFF"]).slice(0, 3);
    while (colori.length < 3) colori.push("#FFFFFF");
    return `
      <div class="campo"><span class="titolo-campo">Logo</span>
        <div class="riga"><div class="anteprima-logo" id="anteprima-logo">${kit.logo_path && urlFirmato(kit.logo_path) ? `<img src="${esc(urlFirmato(kit.logo_path))}" alt="Logo">` : "Nessun logo"}</div>
        <div><label class="btn piccolo" for="f-logo">Scegli il file</label><input id="f-logo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" class="sr">
        <p class="aiuto" style="margin-top:6px">PNG con sfondo trasparente se ce l'hai.</p></div></div></div>
      <div class="campo"><span class="titolo-campo">I vostri colori</span>
        <div class="colori">${colori.map((c, k) => `<label class="colore"><input type="color" value="${esc(c)}" data-colore="${k}"><span>${["Principale", "Secondario", "Sfondo"][k]}</span></label>`).join("")}</div></div>
      <div class="campo"><span class="titolo-campo">Stile delle grafiche</span>
        <div class="scelte">${STILI.map(([k, t]) => `<label class="scelta"><input type="radio" name="stile" value="${k}" ${i.stile_grafico === k ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}</div></div>`;
  }
  async function salvaKit(box) {
    const kit = Object.assign({}, S.imp.kit || {});
    const f = $("#f-logo", box).files[0];
    if (f) {
      if (f.size > 5 * 1024 * 1024) throw new Error("Il logo è troppo grande (massimo 5 MB).");
      kit.logo_path = await api.caricaLogo(f);
    }
    kit.colori = $$("[data-colore]", box).map((x) => x.value.toUpperCase());
    const st = $('input[name="stile"]:checked', box);
    S.imp = await api.salvaImpostazioni({ kit, stile_grafico: st ? st.value : null });
  }
  function attivaLogo(box) {
    $("#f-logo", box).addEventListener("change", (e) => {
      const f = e.target.files[0]; if (!f) return;
      $("#anteprima-logo", box).innerHTML = `<img src="${URL.createObjectURL(f)}" alt="Anteprima logo">`;
    });
  }
  async function passoKit(box, indietro, dopo) {
    if (S.imp.kit && S.imp.kit.logo_path) await preparaUrl([S.imp.kit.logo_path]);
    box.innerHTML = `<h2>Logo e colori</h2><p class="piccolo-testo">Li usiamo nelle grafiche dei post, così si riconoscono a colpo d'occhio.</p>${formKit(S.imp)}
      <div class="azioni"><button class="btn" id="ind">Indietro</button><button class="btn primario" id="ok">Salva e continua</button></div>`;
    attivaLogo(box);
    $("#ind", box).addEventListener("click", indietro);
    $("#ok", box).addEventListener("click", (e) => conAttesa(e.currentTarget, async () => { await salvaKit(box); dopo(); }));
  }

  function listaSocial(conScollega) {
    const limite = (S.avvio && S.avvio.limite_profili) || 1;
    const attivi = S.profili.filter((p) => p.stato !== "scollegato");
    const collegati = attivi.filter((p) => p.stato === "collegato").length;
    const righeCollegate = attivi.map((p) => {
      const s = SOCIAL[p.piattaforma] || { nome: p.piattaforma, sigla: "•", colore: "#999" };
      return `<div class="social"><span class="ico" style="background:${s.colore}">${s.sigla}</span>
        <div><div class="nome">${esc(s.nome)}</div><div class="piccolo-testo">${esc(p.nome_visualizzato || "")}</div></div>
        ${p.stato === "collegato" ? tag("Collegato", "verde") : `<button class="btn piccolo primario" data-collega="${esc(p.piattaforma)}">Ricollega</button>`}
        ${conScollega && p.stato === "collegato" ? `<button class="btn piccolo leggero pericolo" data-scollega="${esc(p.id)}">Scollega</button>` : ""}</div>`;
    }).join("");
    const giaPresenti = attivi.map((p) => p.piattaforma);
    const disponibili = Object.keys(SOCIAL).filter((k) => !giaPresenti.includes(k));
    const pieno = collegati >= limite;
    return `
      <p class="piccolo-testo">Profili collegati: <b>${collegati} di ${limite}</b> compresi nel tuo piano.</p>
      <div class="lista-social">${righeCollegate}
        ${disponibili.map((k) => { const s = SOCIAL[k]; return `<div class="social"><span class="ico" style="background:${s.colore}">${s.sigla}</span><div class="nome">${esc(s.nome)}</div>
          <button class="btn piccolo ${pieno ? "" : "scuro"}" data-collega="${k}" ${pieno ? "disabled" : ""}>Collega</button></div>`; }).join("")}
      </div>
      ${pieno ? `<p class="piccolo-testo" style="margin-top:10px">Hai raggiunto i profili del tuo piano. Per aggiungerne altri (9 € al mese l'uno) vai su <a href="#/abbonamento">Abbonamento</a>.</p>` : ""}
      <p class="piccolo-testo" style="margin-top:10px">Ti portiamo alla pagina ufficiale del social: accedi e dai il permesso a ${esc(C.nome)} di pubblicare. Non vediamo mai la tua password.</p>`;
  }
  function attivaSocial(box, dopoCambio) {
    $$("[data-collega]", box).forEach((b) => b.addEventListener("click", () => conAttesa(b, async () => {
      const url = await api.linkCollegamento(b.dataset.collega);
      if (DEMO) { S.profili = await api.verificaCollegamenti(); S.avvio = await api.statoAvvio(); toast("Profilo collegato (demo)"); return dopoCambio(); }
      location.href = url;
    })));
    $$("[data-scollega]", box).forEach((b) => b.addEventListener("click", () => {
      if (!confirm("Scollegare questo profilo? I post programmati lì non usciranno più.")) return;
      conAttesa(b, async () => { await api.scollega(b.dataset.scollega); S.profili = await api.verificaCollegamenti(); S.avvio = await api.statoAvvio(); toast("Profilo scollegato"); dopoCambio(); });
    }));
  }
  function passoSocial(box, indietro, dopo) {
    box.innerHTML = `<h2>I tuoi social</h2>${listaSocial(false)}
      <div class="azioni"><button class="btn" id="ind">Indietro</button><button class="btn primario" id="ok">Continua</button></div>`;
    attivaSocial(box, () => passoSocial(box, indietro, dopo));
    $("#ind", box).addEventListener("click", indietro);
    $("#ok", box).addEventListener("click", () => {
      if (!S.profili.some((p) => p.stato === "collegato")) return toast("Collega almeno un social per continuare.", true);
      dopo();
    });
  }

  async function passoFoto(box, indietro) {
    S.avvio = await api.statoAvvio();
    const n = S.avvio.foto || 0;
    const senzaFoto = (S.imp.fonte_contenuti || "foto") !== "foto";
    box.innerHTML = `<h2>${senzaFoto ? "Contenuti e prime foto" : "Le prime foto"}</h2>
      ${formFonte(S.imp)}<button class="btn piccolo" id="salva-fonte">Salva la scelta</button><div class="separatore"></div>
      <p>${senzaFoto ? "Le foto non sono obbligatorie, ma se ne hai qualcuna (lavori, team, prodotti) caricale: i post vengono più veri." : "Carica 10–15 foto belle e varie: piatti, locale, persone, dettagli. Più materiale ci dai, più i post vi somigliano."}</p>
      <div class="barra-progresso" style="margin:8px 0 6px"><div style="width:${Math.min(n, 10) * 10}%"></div></div>
      <p class="piccolo-testo">${n} caricat${n === 1 ? "a" : "e"} · ${n >= 10 ? "ottimo!" : n >= 5 ? "bastano per partire, meglio arrivare a 10" : senzaFoto ? "facoltative" : "ne servono almeno 5 per partire"}</p>
      <div id="carica-box"></div>
      <div class="azioni"><button class="btn" id="ind">Indietro</button><button class="btn primario" id="fine" ${n >= 5 || senzaFoto ? "" : "disabled"}>Ho finito, partiamo!</button></div>`;
    zonaCarica($("#carica-box", box), () => passoFoto(box, indietro));
    attivaFonte(box);
    $("#salva-fonte", box).addEventListener("click", (e) => conAttesa(e.currentTarget, async () => { S.imp = await api.salvaImpostazioni(leggiFonte(box)); toast("Salvato"); passoFoto(box, indietro); }));
    $("#ind", box).addEventListener("click", indietro);
    $("#fine", box).addEventListener("click", (e) => conAttesa(e.currentTarget, async () => {
      await api.completaConfigurazione();
      S.cliente.avvio = "completato"; S.avvio = await api.statoAvvio(); S.passoAvvio = null;
      api.piano("avvia").catch(() => { /* il piano lo prepara comunque il giro automatico entro 15 minuti */ });
      toast("Fatto! Prepariamo il tuo primo piano editoriale.");
      vai("home");
    }));
  }

  // ------------------------------------------------------------------ da dove partono i post
  const FONTI = [
    ["foto", "Dalle mie foto", "Carichi foto e video, noi ne facciamo i post."],
    ["misto", "Foto più grafiche automatiche", "Usiamo le tue foto; quando mancano creiamo grafiche (consigli, novità, eventi) col tuo stile."],
    ["automatici", "Solo contenuti automatici", "Non devi caricare niente: i post nascono dai temi che scegliamo insieme e dalle fonti che ci indichi."],
  ];
  function formFonte(i) {
    const ok = !!(S.avvio && S.avvio.automatici_nel_piano) || !!(S.cliente.piani && S.cliente.piani.contenuti_automatici);
    const f = i.fonte_contenuti || "foto";
    return `<div class="campo"><span class="titolo-campo">Da dove partono i post</span>
      <div class="lista-fonti">${FONTI.map(([k, t, d]) => `<label class="fonte ${k !== "foto" && !ok ? "spenta" : ""}"><input type="radio" name="fonte" value="${k}" ${f === k ? "checked" : ""} ${k !== "foto" && !ok ? "disabled" : ""}>
        <span><b>${esc(t)}</b><br><span class="piccolo-testo">${esc(d)}${k !== "foto" && !ok ? " · dal piano Plus" : ""}</span></span></label>`).join("")}</div></div>
      <div class="campo ${f === "foto" ? "nascosto" : ""}" id="box-temi"><label for="f-temi">Di cosa parliamo</label>
        <p class="aiuto">Argomenti, prodotti, servizi, ricorrenze, link al tuo sito o al blog: ci servono per i post che non partono da una foto.</p>
        <textarea id="f-temi" maxlength="2000" placeholder="Es. i nostri servizi, consigli per i clienti, novità del mese, il blog www.…">${esc(i.temi_automatici || "")}</textarea></div>`;
  }
  function attivaFonte(box) {
    $$('input[name="fonte"]', box).forEach((r) => r.addEventListener("change", () => { const t = $("#box-temi", box); if (t) t.classList.toggle("nascosto", r.value === "foto" || !r.checked); }));
  }
  function leggiFonte(box) {
    const r = $('input[name="fonte"]:checked', box);
    const fonte = r ? r.value : "foto";
    const temi = ($("#f-temi", box) || { value: "" }).value.trim();
    if (fonte !== "foto" && temi.length < 10 && !(S.imp && S.imp.descrizione)) throw new Error("Scrivi di cosa vuoi parlare nei post automatici.");
    return { fonte_contenuti: fonte, temi_automatici: temi || null };
  }

  // ------------------------------------------------------------------ carica
  function zonaCarica(box, dopo) {
    box.innerHTML = `
      <label class="zona-carica" id="zona" for="f-file">
        <div class="grande">📷</div>
        <b>Tocca per scegliere foto e video</b><br><span class="piccolo-testo">oppure trascinali qui · foto fino a ${C.maxMbFoto} MB, video fino a ${C.maxMbVideo} MB</span>
      </label>
      <input id="f-file" type="file" accept="image/*,video/mp4,video/quicktime" multiple class="sr">
      <div class="campo" style="margin-top:12px"><label for="f-nota">Una nota per noi (facoltativa)</label>
        <input id="f-nota" type="text" maxlength="300" placeholder="Es. la nuova pizza di dicembre, usala per il weekend"></div>
      <div class="coda" id="coda"></div>`;
    const zona = $("#zona", box), input = $("#f-file", box);
    const invia = async (files) => {
      const lista = Array.from(files); if (!lista.length) return;
      const nota = $("#f-nota", box).value.trim();
      const coda = $("#coda", box);
      let fatti = 0;
      for (const f of lista) {
        const id = "c" + Math.random().toString(36).slice(2);
        coda.insertAdjacentHTML("beforeend", `<div class="riga spazio" id="${id}"><span>${esc(f.name)}</span><span class="rotella"></span></div>`);
        const riga = $("#" + id, coda);
        const video = f.type.startsWith("video");
        const max = (video ? C.maxMbVideo : C.maxMbFoto) * 1024 * 1024;
        try {
          if (!f.type.startsWith("image") && !video) throw new Error("formato non supportato");
          if (f.size > max) throw new Error("file troppo grande");
          await api.caricaFile(f, nota);
          riga.lastElementChild.outerHTML = tag("Caricata", "verde"); fatti++;
        } catch (e) { riga.lastElementChild.outerHTML = tag(messaggio(e), "rosso"); }
      }
      if (fatti) {
        toast(fatti === 1 ? "Foto caricata: tra poco la descriviamo" : `${fatti} file caricati: tra poco li descriviamo`); setTimeout(dopo, 700);
        // descrizione AI subito dopo il caricamento (se non riesce, la fa il giro automatico entro 15 minuti)
        api.analizzaFoto().then((r) => { if (r && r.gruppi && r.gruppi.some((g) => g.analizzate)) dopo(); }).catch(() => {});
      }
    };
    input.addEventListener("change", () => invia(input.files));
    ["dragenter", "dragover"].forEach((t) => zona.addEventListener(t, (e) => { e.preventDefault(); zona.classList.add("sopra"); }));
    ["dragleave", "drop"].forEach((t) => zona.addEventListener(t, (e) => { e.preventDefault(); zona.classList.remove("sopra"); }));
    zona.addEventListener("drop", (e) => invia(e.dataTransfer.files));
  }

  async function paginaCarica(v) {
    v.innerHTML = `<div class="testata"><div><h1>Carica foto e video</h1><p>Mandaci il materiale quando vuoi: lo descriviamo e lo usiamo nei prossimi post.</p></div></div>
      <div class="scheda" id="carica-box"></div>
      <div class="scheda"><div class="riga spazio"><h2 style="margin:0">Il tuo archivio</h2><span class="piccolo-testo" id="quanti"></span></div><div id="galleria" style="margin-top:14px"><span class="rotella"></span></div></div>`;
    zonaCarica($("#carica-box", v), () => mostra());
    const lista = await api.contenuti();
    await preparaUrl(lista.map((c) => c.storage_path));
    $("#quanti", v).textContent = lista.length + (lista.length === 1 ? " file" : " file");
    const g = $("#galleria", v);
    if (!lista.length) { g.innerHTML = '<div class="vuoto"><div class="icona-vuoto">🖼️</div>Ancora niente: carica le prime foto qui sopra.</div>'; return; }
    g.className = "galleria";
    g.innerHTML = lista.map((c) => {
      const url = urlFirmato(c.storage_path);
      const st = STATI_CONTENUTO[c.stato] || [c.stato, ""];
      const media = c.tipo === "video"
        ? `<div class="img">${url ? `<video src="${esc(url)}#t=0.5" muted preload="metadata"></video>` : "Video"}</div>`
        : `<div class="img" style="${url ? `background-image:url('${esc(url)}')` : ""}">${url ? "" : "Anteprima non disponibile"}</div>`;
      const debole = c.qualita && c.qualita !== "buona" && ["da_analizzare", "da_usare"].includes(c.stato);
      return `<div class="foto" title="${esc(c.descrizione_ai || c.nota_cliente || c.nome_file || "")}">${media}
        <div class="info"><span>${esc(dataBreve(c.caricato_il))}</span>${debole && c.qualita === "scarsa" ? tag("Da rifare", "rosso") : debole ? tag("Migliorabile", "arancio") : tag(st[0], st[1])}</div>
        ${c.descrizione_ai ? `<div class="piccolo-testo" style="padding:0 10px 6px">${esc(c.descrizione_ai.slice(0, 120))}</div>` : ""}
        ${debole && c.consiglio ? `<div class="piccolo-testo" style="padding:0 10px 8px;color:var(--arancio-scuro)">💡 ${esc(c.consiglio)}</div>` : ""}
        ${["da_analizzare", "da_usare"].includes(c.stato) ? `<button class="elimina" data-elimina="${esc(c.id)}" aria-label="Elimina">✕</button>` : ""}</div>`;
    }).join("");
    $$("[data-elimina]", g).forEach((b) => b.addEventListener("click", () => {
      if (!confirm("Eliminare questo file? Non lo useremo nei post.")) return;
      conAttesa(b, async () => { await api.eliminaContenuto(lista.find((c) => c.id === b.dataset.elimina)); toast("Eliminato"); mostra(); });
    }));
  }


  // ------------------------------------------------------------------ assistente "Chiedi a Markoting"
  const SUGGERIMENTI = [
    ["🍕", "C'è una novità", "Oggi presentiamo un piatto nuovo: "],
    ["🏷️", "Voglio fare una promozione", "Vorrei fare una promozione: "],
    ["🎉", "Organizziamo una serata", "Organizziamo una serata il giorno "],
    ["🕒", "Cambiano gli orari", "Per le feste cambiano gli orari: "],
    ["📋", "Il menù del giorno", "Oggi nel menù del giorno abbiamo: "],
    ["🗓️", "Piano delle prossime 2 settimane", "Preparami il piano dei post delle prossime due settimane."],
    ["⭐", "Pubblica una recensione", "Vorrei pubblicare questa recensione di un cliente: "],
  ];
  const NOMI_MODELLO = { novita: "Novità", promo: "Promozione", menu: "Menù", evento: "Evento", avviso: "Avviso", recensione: "Recensione" };

  async function paginaAssistente(v) {
    const A = S.assist || (S.assist = { allegati: [], attesa: false, bozza: "" });
    v.innerHTML = `
      <div class="testata"><div><h1>Chiedi a Markoting</h1><p>Raccontami cosa succede nel locale: preparo io le grafiche e il testo del post.</p></div>
        <span class="uso-assistente" id="uso"></span></div>
      <div class="chat" id="chat"><div class="vuoto"><span class="rotella"></span></div></div>
      <form class="compositore" id="compositore">
        <div class="allegati" id="allegati"></div>
        <div class="riga-comp">
          <label class="btn leggero icona-btn" title="Allega una foto">${ICONE.graffetta}<input type="file" accept="image/*" multiple hidden id="file-chat"></label>
          <textarea id="testo-chat" rows="1" placeholder="Es. «Da oggi c'è la pizza zucca e salsiccia a 9 €»" aria-label="Scrivi all'assistente"></textarea>
          ${("webkitSpeechRecognition" in window || "SpeechRecognition" in window) ? `<button type="button" class="btn leggero icona-btn" id="detta" title="Detta a voce">${ICONE.microfono}</button>` : ""}
          <button class="btn primario icona-btn" id="invia" title="Invia" aria-label="Invia">${ICONE.invia}</button>
        </div>
      </form>`;
    const chat = $("#chat", v), area = $("#testo-chat", v);
    area.value = A.bozza || "";
    const allunga = () => { area.style.height = "auto"; area.style.height = Math.min(160, area.scrollHeight) + "px"; };
    area.addEventListener("input", () => { A.bozza = area.value; allunga(); });
    area.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && window.innerWidth > 700) { e.preventDefault(); $("#compositore", v).requestSubmit(); } });
    allunga();

    let dati = null;
    const disegna = async (d) => {
      dati = d || dati;
      if (!dati) return;
      await preparaUrl([...dati.proposte.map((p) => p.media_path), ...dati.allegati.map((c) => c.storage_path), ...A.allegati.map((c) => c.storage_path)]);
      const u = dati.uso || {};
      $("#uso", v).innerHTML = u.limite == null ? `<b>Contenuti senza limite</b>` : `<b>${Math.max(0, u.limite - u.usati)}</b> di ${u.limite} contenuti rimasti questo mese`;
      const fotoDi = Object.fromEntries(dati.allegati.map((c) => [c.id, c.storage_path]));
      let html = "";
      if (!dati.messaggi.length) {
        html = `<div class="benvenuto scheda"><b>Ciao! Cosa vuoi pubblicare?</b><p class="piccolo-testo">Scrivi come lo diresti a un collega, anche a voce. Puoi allegare una foto: la metto nella grafica.</p>
          <div class="suggerimenti">${SUGGERIMENTI.map(([i, t, testo], k) => `<button type="button" class="sugg" data-sugg="${k}"><span>${i}</span>${esc(t)}</button>`).join("")}</div></div>`;
      }
      for (const m of dati.messaggi) {
        const mie = dati.proposte.filter((p) => p.messaggio_id === m.id);
        const foto = (m.allegati || []).map((id) => fotoDi[id]).filter(Boolean);
        html += `<div class="msg ${m.ruolo === "utente" ? "io" : "lui"}">
          ${foto.length ? `<div class="msg-foto">${foto.map((f) => `<img src="${esc(urlFirmato(f))}" alt="">`).join("")}</div>` : ""}
          ${m.testo ? `<div class="bolla">${esc(m.testo).replace(/\n/g, "<br>")}</div>` : ""}
          <span class="msg-ora">${esc(ora(m.creato_il))}</span></div>`;
        if (mie.length) html += `<div class="proposte">${mie.map(htmlProposta).join("")}</div>`;
      }
      if (A.attesa) html += `<div class="msg lui"><div class="bolla scrive"><span></span><span></span><span></span> Preparo le proposte… ci vuole circa un minuto.</div></div>`;
      chat.innerHTML = html;
      $$("[data-sugg]", chat).forEach((b) => b.addEventListener("click", () => { area.value = SUGGERIMENTI[+b.dataset.sugg][2]; A.bozza = area.value; area.focus(); allunga(); }));
      $$("[data-scegli]", chat).forEach((b) => b.addEventListener("click", () => conAttesa(b, async () => {
        const d2 = await api.assistente("scegli", { proposta_id: b.dataset.scegli });
        toast("Messo nel calendario!"); await disegna(d2);
      })));
      $$("[data-piano]", chat).forEach((b) => b.addEventListener("click", () => conAttesa(b, async () => {
        const d2 = await api.assistente("metti_piano", { proposta_id: b.dataset.piano });
        toast("Piano nel calendario"); await disegna(d2);
      })));
      $$("[data-riprova]", chat).forEach((b) => b.addEventListener("click", () => conAttesa(b, async () => {
        await disegna(await api.assistente("riprova", { proposta_id: b.dataset.riprova }));
      })));
      $$("[data-scarta]", chat).forEach((b) => b.addEventListener("click", () => conAttesa(b, async () => {
        await api.assistente("scarta", { proposta_id: b.dataset.scarta });
        const p = dati.proposte.find((x) => x.id === b.dataset.scarta); if (p) p.stato = "scartata";
        await disegna();
      })));
      $$("[data-rifai]", chat).forEach((b) => b.addEventListener("click", () => {
        area.value = `Rifai «${b.dataset.rifai}» cambiando: `; A.bozza = area.value; area.focus(); allunga();
      }));
      $$("[data-grande]", chat).forEach((b) => b.addEventListener("click", () => apriGrande(b.dataset.grande)));
      requestAnimationFrame(() => { chat.lastElementChild && chat.lastElementChild.scrollIntoView({ block: "end" }); });
    };

    const disegnaAllegati = async () => {
      await preparaUrl(A.allegati.map((c) => c.storage_path));
      $("#allegati", v).innerHTML = A.allegati.map((c) => `<span class="allegato"><img src="${esc(urlFirmato(c.storage_path))}" alt=""><button type="button" data-togli="${esc(c.id)}" aria-label="Togli">✕</button></span>`).join("");
      $$("[data-togli]", v).forEach((b) => b.addEventListener("click", () => { A.allegati = A.allegati.filter((c) => c.id !== b.dataset.togli); disegnaAllegati(); }));
    };
    $("#file-chat", v).addEventListener("change", async (e) => {
      const files = Array.from(e.target.files || []).slice(0, 4 - A.allegati.length);
      e.target.value = "";
      for (const f of files) {
        if (!f.type.startsWith("image/")) { toast("Per ora l'assistente usa solo foto.", true); continue; }
        try { toast("Carico la foto…"); A.allegati.push(await api.caricaFile(f, "Allegata all'assistente")); await disegnaAllegati(); toast("Foto pronta"); }
        catch (err) { errore(err); }
      }
    });

    const detta = $("#detta", v);
    if (detta) {
      let rec = null;
      detta.addEventListener("click", () => {
        if (rec) { rec.stop(); return; }
        const R = window.SpeechRecognition || window.webkitSpeechRecognition;
        rec = new R(); rec.lang = "it-IT"; rec.interimResults = true; rec.continuous = false;
        const base = area.value ? area.value.replace(/\s*$/, " ") : "";
        rec.onresult = (ev) => { area.value = base + Array.from(ev.results).map((r) => r[0].transcript).join(""); A.bozza = area.value; allunga(); };
        rec.onend = () => { rec = null; detta.classList.remove("ascolta"); };
        rec.onerror = () => { rec = null; detta.classList.remove("ascolta"); toast("Non ti ho sentito: riprova o scrivi.", true); };
        detta.classList.add("ascolta"); rec.start();
      });
    }

    $("#compositore", v).addEventListener("submit", async (e) => {
      e.preventDefault();
      const testo = area.value.trim();
      if ((!testo && !A.allegati.length) || A.attesa) return;
      const allegati = A.allegati.map((c) => c.id);
      // il messaggio compare subito
      const provv = { id: "provv", ruolo: "utente", testo, allegati, creato_il: new Date().toISOString() };
      dati.messaggi.push(provv); dati.allegati.push(...A.allegati);
      A.attesa = true; area.value = ""; A.bozza = ""; A.allegati = []; allunga(); disegnaAllegati();
      $("#invia", v).disabled = true;
      await disegna();
      try { const d2 = await api.assistente("scrivi", { testo, allegati }); A.attesa = false; if (pagina() === "assistente") await disegna(d2); }
      catch (err) { A.attesa = false; dati.messaggi = dati.messaggi.filter((m) => m !== provv); errore(err); area.value = testo; A.bozza = testo; if (pagina() === "assistente") await disegna(); }
      finally { const b = $("#invia"); if (b) b.disabled = false; }
    });

    disegnaAllegati();
    await disegna(await api.assistente("stato"));
  }

  const A_ATTESA = () => !!(S.assist && S.assist.attesa);
  function htmlProposta(p) {
    const d = p.dati || {};
    if (p.tipo === "piano") {
      const voci = d.voci || [];
      return `<div class="proposta prop-piano scheda st-${p.stato}">
        <div class="riga spazio"><b>${esc(d.titolo || "Piano editoriale")}</b>${p.stato === "scelta" ? tag("Nel calendario", "verde") : tag(voci.length + " post", "")}</div>
        <ul class="voci-piano">${voci.map((x) => `<li><span class="quando">${esc(new Date(x.data + "T12:00").toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" }))} · ${esc(x.ora)}</span>
          <span><b>${esc(x.titolo)}</b> ${x.serve_foto ? tag("serve foto", "arancio") : ""}<br><span class="piccolo-testo">${esc(x.idea)}</span></span></li>`).join("")}</ul>
        ${p.stato === "scelta" ? "" : `<button class="btn primario pieno" data-piano="${esc(p.id)}">Metti nel calendario</button>`}</div>`;
    }
    const url = urlFirmato(p.media_path);
    const quando = d.uscita ? new Date(d.uscita.replace(" ", "T")) : null;
    return `<div class="proposta scheda st-${p.stato}">
      <button class="img" data-grande="${esc(p.id)}" style="${url ? `background-image:url('${esc(url)}')` : ""}" aria-label="Ingrandisci">${url ? "" : p.stato === "errore" || !A_ATTESA() ? "Grafica non riuscita" : '<span class="rotella"></span>'}</button>
      <div class="corpo">
        <div class="riga spazio"><b>${esc(d.titolo_breve || NOMI_MODELLO[p.modello] || "Proposta")}</b>${p.stato === "scelta" ? tag("Nel calendario", "verde") : p.stato === "scartata" ? tag("Scartata", "") : ""}</div>
        ${quando && !isNaN(quando) ? `<div class="piccolo-testo">Uscita proposta: ${esc(dataLunga(quando))} alle ${esc(ora(quando))}</div>` : ""}
        <details><summary>Testo del post</summary><p class="didascalia">${esc(d.didascalia || "").replace(/\n/g, "<br>")}</p></details>
        ${!url && p.stato !== "scartata" ? `<button class="btn piccolo" data-riprova="${esc(p.id)}">Riprova la grafica</button>` : ""}
        ${p.stato === "proposta" ? `<div class="azioni-prop">
          <button class="btn primario piccolo" data-scegli="${esc(p.id)}" ${url ? "" : "disabled"}>Scegli questa</button>
          <button class="btn piccolo" data-rifai="${esc(d.titolo_breve || NOMI_MODELLO[p.modello] || "")}">Cambia</button>
          <button class="btn leggero piccolo" data-scarta="${esc(p.id)}">Scarta</button></div>` : ""}
      </div></div>`;
  }

  function apriGrande(id) {
    const el = $(`[data-grande="${CSS.escape(id)}"]`);
    const bg = el && el.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/);
    if (!bg) return;
    const m = $("#modale");
    m.innerHTML = `<div class="finestra grande-img" role="dialog" aria-modal="true" aria-label="Anteprima"><button class="btn leggero piccolo chiudi" aria-label="Chiudi">✕</button><img src="${esc(bg[1])}" alt="Anteprima della grafica"></div>`;
    m.hidden = false;
    const chiudi = () => { m.hidden = true; m.innerHTML = ""; };
    $(".chiudi", m).addEventListener("click", chiudi);
    m.addEventListener("click", (e) => { if (e.target === m) chiudi(); }, { once: true });
  }

  // ------------------------------------------------------------------ calendario
  async function paginaCalendario(v) {
    const base = S.meseCal || new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    S.meseCal = base;
    const inizio = new Date(base); const fine = new Date(base.getFullYear(), base.getMonth() + 1, 1);
    const griglia0 = new Date(inizio); griglia0.setDate(1 - ((inizio.getDay() + 6) % 7));
    const lista = await api.post(griglia0, new Date(griglia0.getTime() + 42 * 864e5));
    const perGiorno = {}; lista.forEach((p) => { (perGiorno[giornoKey(p.uscita_il)] ||= []).push(p); });
    const oggiK = giornoKey(new Date());
    const chip = (p) => `<button class="chip st-${esc(p.stato)}" data-post="${esc(p.id)}">${esc(ora(p.uscita_il))} ${esc(p.titolo || p.tema || "Post")}</button>`;
    let celle = "";
    for (let k = 0; k < 42; k++) {
      const d = new Date(griglia0); d.setDate(griglia0.getDate() + k);
      const key = giornoKey(d); const fuori = d.getMonth() !== base.getMonth();
      celle += `<div class="g ${fuori ? "fuori" : ""} ${key === oggiK ? "oggi" : ""}"><span class="num">${d.getDate()}</span>${(perGiorno[key] || []).map(chip).join("")}</div>`;
    }
    const delMese = lista.filter((p) => new Date(p.uscita_il) >= inizio && new Date(p.uscita_il) < fine);
    const giorniLista = [...new Set(delMese.map((p) => giornoKey(p.uscita_il)))];
    v.innerHTML = `
      <div class="testata"><h1>Calendario</h1>
        <div class="cal-testa"><button class="btn piccolo" id="prec" aria-label="Mese precedente">‹</button>
        <h2>${esc(base.toLocaleDateString("it-IT", { month: "long", year: "numeric" }))}</h2>
        <button class="btn piccolo" id="succ" aria-label="Mese successivo">›</button></div></div>
      <div class="cal">${["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"].map((g) => `<div class="gs">${g}</div>`).join("")}${celle}</div>
      <div class="lista-giorni">${giorniLista.length ? giorniLista.map((k) => `<div class="giorno"><h3>${esc(dataLunga(k + "T12:00:00"))}</h3>${perGiorno[k].map(chip).join("")}</div>`).join("")
        : '<div class="scheda vuoto"><div class="icona-vuoto">🗓️</div>Nessun post in questo mese.</div>'}</div>
      <div class="legenda">${tag("Da approvare", "arancio")}${tag("Approvato / programmato", "blu")}${tag("Pubblicato", "verde")}${tag("Non uscito", "rosso")}</div>`;
    $("#prec", v).addEventListener("click", () => { S.meseCal = new Date(base.getFullYear(), base.getMonth() - 1, 1); mostra(); });
    $("#succ", v).addEventListener("click", () => { S.meseCal = new Date(base.getFullYear(), base.getMonth() + 1, 1); mostra(); });
    $$("[data-post]", v).forEach((b) => b.addEventListener("click", () => apriPost(lista.find((p) => p.id === b.dataset.post))));
  }

  // ------------------------------------------------------------------ post (scheda, approvazione)
  function htmlMedia(p) {
    const media = (p.media_paths || []).filter(Boolean);
    if (!media.length) return `<div class="media"><div class="slide" style="display:grid;place-items:center;color:var(--grigio)">${p.stato === "serve_foto" ? "Ci serve una foto per questo post" : "Grafica in preparazione"}</div></div>`;
    return `<div class="media" data-indice="0">${media.map((m, k) => `<div class="slide ${k ? "nascosto" : ""}" style="background-image:url('${esc(urlFirmato(m))}')" role="img" aria-label="Immagine ${k + 1}"></div>`).join("")}
      ${media.length > 1 ? `<span class="contatore">1/${media.length}</span><div class="frecce"><button data-sl="-1" aria-label="Precedente">‹</button><button data-sl="1" aria-label="Successiva">›</button></div>` : ""}</div>`;
  }
  function attivaMedia(el) {
    $$(".media", el).forEach((m) => $$("[data-sl]", m).forEach((b) => b.addEventListener("click", () => {
      const sl = $$(".slide", m); let i = Number(m.dataset.indice) + Number(b.dataset.sl);
      i = (i + sl.length) % sl.length; m.dataset.indice = i;
      sl.forEach((s, k) => s.classList.toggle("nascosto", k !== i)); $(".contatore", m).textContent = `${i + 1}/${sl.length}`;
    })));
  }
  function htmlPiattaforme(p, modificabile) {
    const collegati = S.profili.filter((x) => x.stato === "collegato").map((x) => x.piattaforma);
    const tutte = [...new Set([...collegati, ...(p.piattaforme || [])])];
    if (!tutte.length) return '<span class="piccolo-testo">Nessun social collegato</span>';
    return `<div class="piattaforme">${tutte.map((k) => `<label><input type="checkbox" value="${esc(k)}" ${(p.piattaforme || []).includes(k) ? "checked" : ""} ${modificabile && collegati.includes(k) ? "" : "disabled"} data-piatt="${esc(p.id)}">${esc((SOCIAL[k] || {}).nome || k)}</label>`).join("")}</div>`;
  }
  function htmlPost(p, conAzioni) {
    const auto = !!(S.imp && S.imp.approvazione_auto);
    const esterno = p.origine === "esterno";
    const fermabile = p.stato === "programmato" && new Date(p.uscita_il).getTime() > Date.now() + 12 * 60000;
    const modificabile = (MODIFICABILE.includes(p.stato) || fermabile) && !esterno;
    return `<article class="post" data-id="${esc(p.id)}">${htmlMedia(p)}
      <div class="corpo">
        <div class="riga spazio"><span class="quando">${esc(dataLunga(p.uscita_il))} · ${esc(ora(p.uscita_il))}</span>${statoPost(p.stato)}</div>
        ${p.titolo || p.tema ? `<h3 style="margin:0">${esc(p.titolo || p.tema)}</h3>` : ""}
        ${["da_creare", "serve_foto", "in_creazione"].includes(p.stato)
          ? `<p class="piccolo-testo" style="margin:0">${p.testo ? `<b>Idea:</b> ${esc(p.testo)}<br>` : ""}${p.stato === "serve_foto" ? "Carica una foto adatta: il post si prepara da solo appena arriva." : "Lo prepariamo noi il giorno prima dell'uscita: te lo mandiamo da approvare."}</p>`
          : p.testo ? `<div class="testo">${esc(p.testo)}</div>` : '<p class="piccolo-testo">Il testo è in preparazione.</p>'}
        <div><span class="etichetta">Dove esce</span>${htmlPiattaforme(p, modificabile && conAzioni)}</div>
        ${conAzioni ? htmlFormato(p) : ""}
        ${p.stato === "modifica_richiesta" && p.richiesta_modifica ? `<div class="avviso attenzione" style="margin:0"><span>✏️</span><p>Hai chiesto: “${esc(p.richiesta_modifica)}”. Lo stiamo rifacendo: tra pochi minuti lo trovi qui da approvare.</p></div>` : ""}
        ${p.stato === "da_approvare" && !esterno ? `<p class="piccolo-testo" style="margin:0;color:var(--arancio-scuro);font-weight:600">Da approvare entro ${esc(dataLunga(scadenzaApprovazione(p)))} alle ${esc(ora(scadenzaApprovazione(p)))}</p>` : ""}
        ${p.stato === "pubblicato" && p.link_pubblicato ? `<p style="margin:0"><a class="btn piccolo" href="${esc(p.link_pubblicato)}" target="_blank" rel="noopener">Vedi il post pubblicato ↗</a></p>` : ""}
        ${p.stato === "programmato" ? `<p class="piccolo-testo" style="margin:0">Pronto per uscire all'orario indicato.${fermabile ? " Puoi ancora fermarlo." : ""}</p>` : ""}
        ${["errore", "saltato"].includes(p.stato) && p.errore && !esterno ? `<div class="avviso ${p.stato === "errore" ? "errore" : "attenzione"}" style="margin:0"><span>${p.stato === "errore" ? "⚠️" : "ℹ️"}</span><p>${esc(p.errore)}</p></div>` : ""}
        ${p.stato === "approvato" && p.approvato_da === "automatico" ? `<p class="piccolo-testo" style="margin:0">Approvato in automatico: puoi ancora chiedere una modifica o fermarlo.</p>` : ""}
        ${conAzioni && modificabile ? `<div class="azioni" style="margin-top:4px">
          ${p.stato === "da_approvare" ? `<button class="btn verde" data-az="approva">✓ Approva</button>` : ""}
          ${["da_approvare", "approvato"].includes(p.stato) ? `<button class="btn" data-az="modifica">Chiedi una modifica</button>` : ""}
          ${puoScegliereQuando(p) ? `<button class="btn" data-az="quando">🗓 Cambia data e ora</button>` : ""}
          <button class="btn leggero pericolo" data-az="annulla">Non pubblicare</button></div>
          ${puoScegliereQuando(p) ? boxQuando(p) : ""}
          <div class="nascosto" data-box-modifica><div class="campo" style="margin:10px 0 8px"><label>Cosa vuoi cambiare?</label>
            <textarea maxlength="2000" placeholder="Es. togli il prezzo, usa la foto del forno, tono più allegro"></textarea></div>
            <button class="btn primario" data-az="invia-modifica">Invia la richiesta</button></div>` : ""}
        ${conAzioni && RIPUBBLICABILE.includes(p.stato) && puoScegliereQuando(p) ? `<div class="azioni" style="margin-top:4px"><button class="btn primario" data-az="quando">🗓 Scegli quando pubblicarlo</button></div>${boxQuando(p)}` : ""}
        ${p.stato === "serve_foto" ? `<a class="btn primario" href="#/carica" style="align-self:flex-start">Carica una foto</a>` : ""}
        ${esterno ? `<p class="piccolo-testo" style="margin:0">Arriva dal flusso di ${esc(C.nome === "Markoting" ? "Flowline" : C.nome)} (${esc(p.tema || "contenuti automatici")}): approvazione e pubblicazione si gestiscono lì.</p>` : ""}
      </div></article>`;
  }
  // formato del singolo post: prima della preparazione è una preferenza, dopo il post si rifà nel nuovo formato
  const FORMATO_SCEGLIBILE = ["da_creare", "serve_foto", "da_approvare", "approvato", "modifica_richiesta"];
  function htmlFormato(p) {
    if (p.origine === "esterno" || !FORMATO_SCEGLIBILE.includes(p.stato)) return "";
    const att = ((p.piano_dati || {}).formato_scelto) || (p.formato === "carosello" ? "carosello" : "immagine");
    const btn = (k, t) => `<button type="button" class="chip-ora${att === k ? " scelto" : ""}" data-formato="${k}" aria-pressed="${att === k}">${t}</button>`;
    return `<div class="riga" style="gap:6px;flex-wrap:wrap;align-items:center"><span class="etichetta">Formato</span>${btn("immagine", "Post singolo")}${btn("carosello", "Carosello")}</div>`;
  }
  // "Scegli quando pubblicare": data e ora a scelta, oppure appena possibile (esce entro una decina di minuti)
  const RIPUBBLICABILE = ["saltato", "errore", "non_pubblicare"];
  const SPOSTABILE = ["da_approvare", "approvato", "modifica_richiesta"];
  function puoScegliereQuando(p) {
    if (p.origine === "esterno") return false;
    if (RIPUBBLICABILE.includes(p.stato) || SPOSTABILE.includes(p.stato)) return (p.media_paths || []).length > 0 || !!(p.testo || "").trim();
    return p.stato === "programmato" && new Date(p.uscita_il).getTime() > Date.now() + 12 * 60000;
  }
  // social su cui pubblicare: quelli collegati; senza immagine Instagram, TikTok, Pinterest e YouTube non si possono scegliere
  const SOLO_CON_MEDIA = ["instagram", "tiktok", "pinterest", "youtube"];
  function boxSocial(p) {
    const collegati = S.profili.filter((x) => x.stato === "collegato").map((x) => x.piattaforma);
    if (!collegati.length) return '<p class="piccolo-testo" style="margin:0 0 8px">Nessun social collegato: collegalo dalle impostazioni.</p>';
    const media = (p.media_paths || []).length > 0;
    const usabili = collegati.filter((k) => media || !SOLO_CON_MEDIA.includes(k));
    const scelti = (p.piattaforme || []).filter((k) => usabili.includes(k));
    const pre = scelti.length ? scelti : usabili;
    return `<div style="margin:0 0 8px"><div class="piccolo-testo" style="margin-bottom:4px"><b>Dove pubblicarlo</b></div>
      <div class="piattaforme">${collegati.map((k) => { const ok = usabili.includes(k);
        return `<label${ok ? "" : ' title="Serve un\'immagine o un video"'}><input type="checkbox" data-q-social value="${esc(k)}" ${ok && pre.includes(k) ? "checked" : ""} ${ok ? "" : "disabled"}>${esc((SOCIAL[k] || {}).nome || k)}${ok ? "" : ' <span class="piccolo-testo">(serve un\'immagine)</span>'}</label>`; }).join("")}</div></div>`;
  }
  function boxQuando(p) {
    const dopo = new Date(Math.max(Date.now() + 60 * 60000, new Date(p.uscita_il).getTime()));
    const giorno = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const orari = (S.imp && S.imp.orari_preferiti) || [];
    const oraDef = RIPUBBLICABILE.includes(p.stato) ? (orari[0] || "12:30") : `${String(dopo.getHours()).padStart(2, "0")}:${String(dopo.getMinutes()).padStart(2, "0")}`;
    const giornoDef = RIPUBBLICABILE.includes(p.stato) || new Date(p.uscita_il) < new Date() ? giorno(new Date(Date.now() + 864e5)) : giorno(new Date(p.uscita_il));
    const max = giorno(new Date(Date.now() + 89 * 864e5));
    return `<div class="nascosto box-quando" data-box-quando>
      <div class="griglia due" style="margin:10px 0 6px">
        <div class="campo" style="margin:0"><label>Giorno</label><input type="date" data-q-giorno value="${giornoDef}" min="${giorno(new Date())}" max="${max}"></div>
        <div class="campo" style="margin:0"><label>Ora</label><input type="time" data-q-ora value="${esc(oraDef)}" step="300"></div>
      </div>
      ${orari.length ? `<div class="riga" style="gap:6px;flex-wrap:wrap;margin-bottom:8px">${orari.map((o) => `<button type="button" class="chip-ora" data-q-preset="${esc(o)}">${esc(o)}</button>`).join("")}<span class="piccolo-testo">i tuoi orari</span></div>` : ""}
      ${boxSocial(p)}
      <p class="piccolo-testo" style="margin:0 0 8px">${p.stato === "da_approvare" ? "Confermando approvi il post e lo pubblichiamo a quell'ora." : RIPUBBLICABILE.includes(p.stato) ? "Il post torna in calendario e lo pubblichiamo a quell'ora." : "Il post esce alla nuova data, il resto resta uguale."}</p>
      <div class="azioni"><button class="btn primario" data-az="conferma-quando">Pubblica a quest'ora</button><button class="btn" data-az="subito">Appena possibile</button></div></div>`;
  }
  function attivaPost(el, lista, aggiorna) {
    attivaMedia(el);
    $$("[data-piatt]", el).forEach((cb) => cb.addEventListener("change", async () => {
      const id = cb.dataset.piatt;
      const scelte = $$(`[data-piatt="${id}"]:checked`, el).map((x) => x.value);
      if (!scelte.length) { cb.checked = true; return toast("Lascia almeno un social, oppure usa “Non pubblicare”.", true); }
      try {
        const r = await api.impostaPiattaforme(id, scelte);
        toast("Salvato");
        if (r && r.stato === "approvato" && lista && (lista.find((x) => x.id === id) || {}).stato === "programmato") aggiorna && aggiorna();
      } catch (e) { cb.checked = !cb.checked; errore(e); }
    }));
    $$(".post", el).forEach((art) => {
      const id = art.dataset.id;
      $$("[data-q-preset]", art).forEach((b) => b.addEventListener("click", () => { $("[data-q-ora]", art).value = b.dataset.qPreset; }));
      $$("[data-formato]", art).forEach((b) => b.addEventListener("click", () => {
        if (b.classList.contains("scelto")) return;
        const p = (lista || []).find((x) => x.id === id) || {};
        const pronto = ["da_approvare", "approvato", "modifica_richiesta"].includes(p.stato);
        const nome = b.dataset.formato === "carosello" ? "carosello" : "post singolo";
        if (pronto && !confirm(`Rifacciamo questo post come ${nome}? Tra pochi minuti te lo rimandiamo da approvare.`)) return;
        conAttesa(b, async () => {
          await api.scegliFormato(id, b.dataset.formato);
          toast(pronto ? `Lo rifacciamo come ${nome}: tra pochi minuti lo trovi da approvare.` : `Fatto: lo prepariamo come ${nome}.`);
          aggiorna && aggiorna();
        });
      }));
      $$("[data-az]", art).forEach((b) => b.addEventListener("click", () => {
        const az = b.dataset.az;
        if (az === "modifica") { $("[data-box-modifica]", art).classList.toggle("nascosto"); const t = $("textarea", art); if (t) t.focus(); return; }
        if (az === "quando") { $("[data-box-quando]", art).classList.toggle("nascosto"); return; }
        if (az === "annulla" && !confirm("Non pubblicare questo post?")) return;
        conAttesa(b, async () => {
          if (az === "approva") { await api.approva(id); toast("Approvato! Esce all'orario previsto."); }
          if (az === "annulla") { await api.nonPubblicare(id); toast("Il post non verrà pubblicato."); }
          if (az === "conferma-quando" || az === "subito") {
            let quando = new Date(Date.now() + 5 * 60000);
            if (az === "conferma-quando") {
              const g = $("[data-q-giorno]", art).value, o = $("[data-q-ora]", art).value;
              if (!g || !o) throw new Error("Scegli giorno e ora.");
              quando = new Date(`${g}T${o}`);
              if (isNaN(quando)) throw new Error("Data non valida.");
              if (quando.getTime() < Date.now() + 4 * 60000) throw new Error("Scegli un orario nel futuro, oppure usa «Appena possibile».");
            }
            const social = $$("[data-q-social]:checked", art).map((x) => x.value);
            if ($$("[data-q-social]", art).length && !social.length) throw new Error("Scegli almeno un social su cui pubblicarlo.");
            const r = await api.pubblicaIl(id, quando, social.length ? social : null);
            const dove = (r.piattaforme || []).map((k) => (SOCIAL[k] || {}).nome || k).join(" e ");
            toast(az === "subito" ? `Fatto: esce su ${dove} entro una decina di minuti.` : `Fatto: esce su ${dove} ${dataLunga(r.uscita_il)} alle ${ora(r.uscita_il)}.`);
          }
          if (az === "invia-modifica") {
            const t = $("textarea", art).value.trim(); if (!t) throw new Error("Scrivi cosa vuoi cambiare.");
            await api.richiediModifica(id, t); toast("Richiesta inviata: tra pochi minuti ti rimandiamo il post corretto.");
          }
          aggiorna();
        });
      }));
    });
  }
  async function apriPost(p) {
    if (!p) return;
    await preparaUrl(p.media_paths || []);
    const m = $("#modale");
    m.innerHTML = `<div class="finestra" role="dialog" aria-modal="true" aria-label="Dettaglio post"><button class="btn leggero piccolo chiudi" aria-label="Chiudi">✕</button><div style="clear:both"></div>${htmlPost(p, true)}</div>`;
    m.hidden = false;
    const chiudi = () => { m.hidden = true; m.innerHTML = ""; document.removeEventListener("keydown", tasto); };
    const tasto = (e) => { if (e.key === "Escape") chiudi(); };
    document.addEventListener("keydown", tasto);
    $(".chiudi", m).addEventListener("click", chiudi);
    m.addEventListener("click", (e) => { if (e.target === m) chiudi(); }, { once: true });
    attivaPost(m, [p], () => { chiudi(); mostra(); });
  }

  async function paginaApprova(v) {
    const lista = await api.postDaVedere();
    await preparaUrl(lista.flatMap((p) => p.media_paths || []));
    const daApp = lista.filter((p) => p.stato === "da_approvare" && p.origine !== "esterno");
    const altri = lista.filter((p) => !daApp.includes(p));
    const auto = !!(S.imp && S.imp.approvazione_auto);
    v.innerHTML = `
      <div class="testata"><div><h1>Approva i post</h1>
        <p>${auto ? "Approvazione automatica attiva: i post escono da soli, ma qui puoi ancora cambiarli o fermarli." : `Approva entro le ${esc(String((S.imp && S.imp.scadenza_approvazione) || "11:00").slice(0, 5))} del giorno di uscita (e comunque entro 40 minuti prima dell'uscita): dopo, il post salta. Ti mandiamo un promemoria via email 3 ore prima.`}</p></div></div>
      ${daApp.length ? `<h2>Da approvare (${daApp.length})</h2><div id="lista-app"></div>` : `<div class="scheda vuoto"><div class="icona-vuoto">✅</div><b>Tutto a posto!</b><br>Non ci sono post da approvare.</div>`}
      ${altri.length ? `<h2 style="margin-top:28px">In arrivo</h2><div id="lista-altri"></div>` : ""}`;
    if (daApp.length) { $("#lista-app", v).innerHTML = daApp.map((p) => htmlPost(p, true)).join(""); attivaPost($("#lista-app", v), daApp, mostra); }
    if (altri.length) { $("#lista-altri", v).innerHTML = altri.map((p) => htmlPost(p, true)).join(""); attivaPost($("#lista-altri", v), altri, mostra); }
  }

  // ------------------------------------------------------------------ impostazioni
  async function paginaImpostazioni(v) {
    if (S.imp.kit && S.imp.kit.logo_path) await preparaUrl([S.imp.kit.logo_path]);
    S.avvio = await api.statoAvvio();
    const piano = S.cliente.piani || {};
    v.innerHTML = `
      <div class="testata"><h1>Impostazioni</h1></div>
      <section class="scheda" id="s-locale"><h2>Il tuo locale</h2>${formLocale(S.imp, S.cliente)}<button class="btn primario" data-salva="locale">Salva</button></section>
      <section class="scheda" id="s-tono"><h2>Tono e orari</h2>${formTono(S.imp)}<button class="btn primario" data-salva="tono">Salva</button></section>
      <section class="scheda" id="s-fonte"><h2>Contenuti</h2>${formFonte(S.imp)}<button class="btn primario" data-salva="fonte">Salva</button></section>
      <section class="scheda" id="s-kit"><h2>Logo e colori</h2>${formKit(S.imp)}<button class="btn primario" data-salva="kit">Salva</button></section>
      <section class="scheda" id="s-social"><h2>Profili social</h2><div id="box-social">${listaSocial(true)}</div></section>
      <section class="scheda" id="s-approvazione"><h2>Approvazione e avvisi</h2>
        <div class="campo"><label class="riga" style="font-weight:600"><input type="checkbox" id="f-auto" ${S.imp.approvazione_auto ? "checked" : ""} ${piano.approvazione_auto ? "" : "disabled"} style="width:20px;height:20px;accent-color:var(--arancio)"> Approvazione automatica</label>
          <p class="aiuto">${piano.approvazione_auto ? "I post escono senza aspettare il tuo ok; la sera prima ti mandiamo un riepilogo via email e puoi ancora fermarli." : "Disponibile nei piani Plus e Pro."}</p></div>
        <div class="campo"><label for="f-avvisi">Come ti avvisiamo</label><select id="f-avvisi">
          ${[["email", "Email"], ["whatsapp", "WhatsApp"], ["email_whatsapp", "Email e WhatsApp"]].map(([k, t]) => `<option value="${k}" ${S.imp.avvisi_via === k ? "selected" : ""}>${t}</option>`).join("")}</select></div>
        <div class="griglia due">
          <div class="campo"><label for="f-email-avv">Email per gli avvisi</label><input id="f-email-avv" type="email" value="${esc(S.imp.email_avvisi || "")}"></div>
          <div class="campo"><label for="f-wa">Numero WhatsApp</label><input id="f-wa" type="tel" value="${esc(S.imp.whatsapp_avvisi || "")}" placeholder="+39 …"></div>
        </div>
        <button class="btn primario" data-salva="avvisi">Salva</button></section>`;
    attivaTonoAltro($("#s-tono", v)); attivaLogo($("#s-kit", v)); attivaFonte($("#s-fonte", v));
    const ricaricaSocial = () => { $("#box-social", v).innerHTML = listaSocial(true); attivaSocial($("#box-social", v), ricaricaSocial); };
    attivaSocial($("#box-social", v), ricaricaSocial);
    $$("[data-salva]", v).forEach((b) => b.addEventListener("click", () => conAttesa(b, async () => {
      const k = b.dataset.salva;
      if (k === "locale") await salvaLocale();
      if (k === "tono") S.imp = await api.salvaImpostazioni(leggiTono($("#s-tono", v)));
      if (k === "kit") await salvaKit($("#s-kit", v));
      if (k === "fonte") S.imp = await api.salvaImpostazioni(leggiFonte($("#s-fonte", v)));
      if (k === "avvisi") {
        const via = $("#f-avvisi", v).value, wa = $("#f-wa", v).value.trim(), em = $("#f-email-avv", v).value.trim();
        if (via !== "email" && !/^\+?[0-9 ]{8,16}$/.test(wa)) throw new Error("Scrivi un numero WhatsApp valido.");
        if (via !== "whatsapp" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) throw new Error("Scrivi un'email valida per gli avvisi.");
        const patch = { avvisi_via: via, email_avvisi: em || null, whatsapp_avvisi: wa || null };
        if (piano.approvazione_auto) patch.approvazione_auto = $("#f-auto", v).checked;
        S.imp = await api.salvaImpostazioni(patch);
      }
      toast("Salvato");
    })));
  }

  // ------------------------------------------------------------------ abbonamento
  async function paginaAbbonamento(v) {
    const [piani, pagamenti] = await Promise.all([api.piani(), api.pagamenti()]);
    const c = S.cliente; const mio = c.piani || {};
    const extra = c.profili_extra || 0;
    const totale = Number(mio.prezzo_mensile || 0) + extra * Number(mio.prezzo_profilo_extra || 9);
    const stati = { in_prova: ["In prova", "blu"], attivo: ["Attivo", "verde"], pagamento_non_riuscito: ["Pagamento non riuscito", "rosso"], sospeso: ["Sospeso", "rosso"], disdetto: ["Disdetto", ""] };
    const st = stati[c.stato] || [c.stato, ""];
    const posta = (oggetto, corpo) => `mailto:${C.emailAssistenza}?subject=${encodeURIComponent(oggetto + " · " + c.nome)}&body=${encodeURIComponent(corpo)}`;
    const descrizione = (p) => [
      p.post_settimana ? `${p.post_settimana} post a settimana` : `Post senza limite fisso (fino a ${p.post_max_giorno} al giorno)`,
      "Piano editoriale ogni mese",
      p.contenuti_automatici ? "Post anche senza foto: contenuti automatici" : "Post dalle tue foto",
      p.approvazione_auto ? "Approvazione automatica" : "Approvi tu ogni post",
      `${p.profili_inclusi} profil${p.profili_inclusi === 1 ? "o" : "i"} social inclus${p.profili_inclusi === 1 ? "o" : "i"}`];
    v.innerHTML = `
      <div class="testata"><h1>Abbonamento</h1></div>
      ${c.stato === "pagamento_non_riuscito" ? `<div class="avviso errore"><span>💳</span><p><b>L'ultimo pagamento non è andato a buon fine.</b> Aggiorna il metodo di pagamento per non sospendere i post.</p></div>` : ""}
      <div class="scheda">
        <div class="riga spazio alto"><div><div class="etichetta">Il tuo piano</div><h2 style="margin:2px 0 0">${esc(mio.nome || c.piano)}</h2></div>${tag(st[0], st[1])}</div>
        <div class="griglia tre" style="margin-top:16px">
          <div><div class="numero">${euro(totale)}</div><div class="etichetta">al mese, IVA non dovuta</div></div>
          <div><div class="numero">${(mio.profili_inclusi || 0) + extra}</div><div class="etichetta">${(mio.profili_inclusi || 0) + extra === 1 ? "profilo social" : "profili social"} (${mio.profili_inclusi || 0} nel piano${extra ? ` + ${extra} in più` : ""})</div></div>
          <div><div class="numero" style="font-size:1.3rem;padding-top:8px">${c.rinnovo_il ? esc(dataBreve(c.rinnovo_il)) : "—"}</div><div class="etichetta">prossimo rinnovo</div></div>
        </div>
        <div class="azioni">
          <a class="btn" href="${posta("Aggiungere un profilo social", "Vorrei aggiungere un profilo social al mio abbonamento (9 € al mese).")}">Aggiungi un profilo (+9 €/mese)</a>
          <a class="btn" href="${posta("Metodo di pagamento", "Vorrei aggiornare il metodo di pagamento.")}">Metodo di pagamento</a>
        </div>
        <p class="piccolo-testo" style="margin-top:10px">A breve potrai fare tutto da qui con un clic. Per ora scrivici e lo sistemiamo noi in giornata.</p>
      </div>
      <h2 style="margin-top:28px">I piani</h2>
      <div class="piani">${piani.map((p) => `<div class="piano ${p.codice === c.piano ? "tuo" : ""}">${p.codice === c.piano ? '<span class="badge">Il tuo piano</span>' : ""}
        <h3>${esc(p.nome)}</h3><div class="prezzo">${euro(p.prezzo_mensile)}<small> /mese</small></div>
        <ul>${descrizione(p).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        ${p.codice !== c.piano ? `<a class="btn piccolo pieno" style="margin-top:12px" href="${posta("Cambio piano a " + p.nome, "Vorrei passare al piano " + p.nome + ".")}">Passa a ${esc(p.nome)}</a>` : ""}</div>`).join("")}</div>
      <p class="piccolo-testo">Profilo social in più: 9 € al mese su tutti i piani. Nessun costo di attivazione, disdici quando vuoi.</p>
      <div class="scheda" style="margin-top:20px"><h2>Pagamenti</h2>
        ${pagamenti.length ? `<table class="tabella"><thead><tr><th>Data</th><th>Periodo</th><th>Importo</th><th>Stato</th></tr></thead><tbody>
          ${pagamenti.map((x) => `<tr><td>${esc(dataBreve(x.creato_il))}</td><td>${x.periodo_da ? esc(dataBreve(x.periodo_da)) + " – " + esc(dataBreve(x.periodo_a)) : "—"}</td><td>${euro(x.importo)}</td>
          <td>${x.stato === "pagato" ? tag("Pagato", "verde") : x.stato === "rimborsato" ? tag("Rimborsato", "blu") : tag("Non riuscito", "rosso")}</td></tr>`).join("")}</tbody></table>`
        : '<div class="vuoto">Ancora nessun pagamento registrato.</div>'}
      </div>
      <p class="piccolo-testo" style="margin-top:16px">Vuoi disdire? <a href="${posta("Disdetta", "Vorrei disdire l'abbonamento.")}">Scrivici</a>: nessun vincolo, i post già programmati escono fino a fine mese.</p>`;
  }

  function paginaAltro(v) {
    v.innerHTML = `<div class="testata"><h1>Altro</h1></div>
      <div class="lista-social">
        <a class="social" href="#/carica" style="text-decoration:none"><span class="ico" style="background:var(--arancio)">${ICONE.carica}</span><div class="nome">Carica foto e video</div></a>
        <a class="social" href="#/impostazioni" style="text-decoration:none"><span class="ico" style="background:var(--inchiostro)">${ICONE.impostazioni}</span><div class="nome">Impostazioni</div></a>
        <a class="social" href="#/abbonamento" style="text-decoration:none"><span class="ico" style="background:var(--inchiostro)">${ICONE.abbonamento}</span><div class="nome">Abbonamento</div></a>
        ${S.cliente.avvio === "configurazione" ? `<a class="social" href="#/avvio" style="text-decoration:none"><span class="ico" style="background:var(--arancio)">${ICONE.home}</span><div class="nome">Configurazione guidata</div></a>` : ""}
        ${S.admin ? `<a class="social" href="#/admin" style="text-decoration:none"><span class="ico" style="background:var(--arancio)">${ICONE.clienti}</span><div class="nome">Pannello Flowline</div></a>` : ""}
        <a class="social" href="mailto:${esc(C.emailAssistenza)}" style="text-decoration:none"><span class="ico" style="background:var(--grigio)">?</span><div class="nome">Assistenza<div class="piccolo-testo">${esc(C.emailAssistenza)}</div></div></a>
        <button class="social btn" data-esci style="justify-content:flex-start;font-weight:600;color:var(--rosso)">Esci</button>
      </div>
      <p class="piccolo-testo" style="margin-top:16px">Accesso come ${esc(S.utente.email || "")}</p>`;
    $$("[data-esci]", v).forEach((b) => b.addEventListener("click", esci));
  }

  inizia();
})();
