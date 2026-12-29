/* Markoting · pannello Flowline (solo utenti con ruolo admin).
   Pagine: panoramica, clienti, scheda cliente, avvisi, nuovo cliente.
   Usa gli strumenti condivisi che app.js passa in "k" (api, stato, utilità). */
(function () {
  "use strict";

  window.MarkotingAdmin = function (k) {
    const { api, S, $, $$, esc, euro, tag, toast, errore, conAttesa, dataBreve, dataLunga, ora, statoPost, SOCIAL, STATI_POST, preparaUrl, urlFirmato, vai } = k;
    const A = api.admin;

    const STATI_CLIENTE = {
      in_prova: ["In prova", "blu"], attivo: ["Attivo", "verde"], pagamento_non_riuscito: ["Pagamento non riuscito", "rosso"],
      sospeso: ["Sospeso", "rosso"], disdetto: ["Disdetto", ""],
    };
    const AVVIO = { configurazione: ["In configurazione", "arancio"], da_controllare: ["Da controllare", "arancio"], completato: ["Avviato", "verde"] };
    const LIVELLI = { info: ["Info", "blu"], attenzione: ["Attenzione", "arancio"], critico: ["Critico", "rosso"] };
    const tagDa = (mappa, v) => tag(...(mappa[v] || [v || "—", ""]));
    const giorniDa = (d) => (d ? Math.floor((Date.now() - new Date(d)) / 864e5) : null);
    const canone = (c) => Number((c.piani && c.piani.prezzo_mensile) || 0) + (c.profili_extra || 0) * Number((c.piani && c.piani.prezzo_profilo_extra) || 9);
    const pagante = (c) => ["attivo", "pagamento_non_riuscito"].includes(c.stato);
    const collegati = (c) => (c.profili_social || []).filter((p) => p.stato === "collegato").length;
    const limite = (c) => ((c.piani && c.piani.profili_inclusi) || 1) + (c.profili_extra || 0);
    const emailDi = (c) => ((c.utenti || []).find((u) => u.email) || {}).email || "";

    // Zernio: 1°-2° account gratis (credito mensile), 3°-10° 6 $, 11°-100° 3 $, oltre 1 $
    function costoZernio(n) {
      let t = 0;
      for (let i = 3; i <= n; i++) t += i <= 10 ? 6 : i <= 100 ? 3 : 1;
      return t;
    }
    const dollari = (n) => "$" + Number(n).toLocaleString("it-IT");

    // ------------------------------------------------------------ panoramica
    async function panoramica(v) {
      const oggi = new Date(); oggi.setHours(0, 0, 0, 0);
      const da = new Date(oggi); da.setDate(da.getDate() - 7);
      const a = new Date(oggi); a.setDate(a.getDate() + 8);
      const [clienti, post, avvisi] = await Promise.all([A.clienti(), A.postPeriodo(da, a), A.avvisi(true)]);
      const nome = {}; clienti.forEach((c) => (nome[c.id] = c.nome));
      const attivi = clienti.filter((c) => !["sospeso", "disdetto"].includes(c.stato));
      const incasso = clienti.filter(pagante).reduce((s, c) => s + canone(c), 0);
      const inProva = clienti.filter((c) => c.stato === "in_prova");
      const inAvvio = clienti.filter((c) => c.avvio !== "completato" && !["sospeso", "disdetto"].includes(c.stato));
      const account = clienti.reduce((s, c) => s + collegati(c), 0);
      const daApprovare = post.filter((p) => p.stato === "da_approvare" && p.origine !== "esterno" && new Date(p.uscita_il) >= oggi);
      const nonUsciti = post.filter((p) => p.stato === "errore");
      const prossimi = post.filter((p) => new Date(p.uscita_il) >= oggi && !["non_pubblicare", "saltato"].includes(p.stato));
      const critici = avvisi.filter((x) => x.livello === "critico");
      v.innerHTML = `
        <div class="testata"><div><h1>Pannello Flowline</h1><p>${esc(dataLunga(new Date()))}</p></div>
          <a class="btn primario" href="#/admin/nuovo">+ Nuovo cliente</a></div>
        ${critici.length ? `<div class="avviso errore"><span>⚠️</span><p><b>${critici.length} avvis${critici.length === 1 ? "o critico" : "i critici"}</b> da guardare. <a href="#/admin/avvisi">Apri gli avvisi</a></p></div>` : ""}
        <div class="griglia quattro" style="margin-bottom:16px">
          <a class="scheda" href="#/admin/clienti" style="text-decoration:none"><div class="numero">${attivi.length}</div><div class="etichetta">clienti attivi${inProva.length ? ` · ${inProva.length} in prova` : ""}</div></a>
          <div class="scheda"><div class="numero">${euro(incasso)}</div><div class="etichetta">incasso mensile (clienti paganti)</div></div>
          <div class="scheda"><div class="numero">${dollari(costoZernio(account))}</div><div class="etichetta">Zernio al mese · ${account} account collegati</div></div>
          <a class="scheda" href="#/admin/avvisi" style="text-decoration:none"><div class="numero">${avvisi.length}</div><div class="etichetta">avvisi aperti</div></a>
        </div>
        <div class="griglia due">
          <div class="scheda"><div class="riga spazio"><h2 style="margin:0">In avvio</h2>${tag(String(inAvvio.length), inAvvio.length ? "arancio" : "")}</div>
            ${inAvvio.length ? `<div class="lista-prossimi">${inAvvio.map((c) => `<a class="prossimo" href="#/admin/cliente/${esc(c.id)}" style="text-decoration:none">
              <span class="quando"><b>${esc(c.nome)}</b></span><span class="cosa piccolo-testo">iscritto ${giorniDa(c.creato_il) === 0 ? "oggi" : `da ${giorniDa(c.creato_il)} giorni`} · ${collegati(c)} social</span>${tagDa(AVVIO, c.avvio)}</a>`).join("")}</div>`
              : '<div class="vuoto">Nessun cliente in avvio.</div>'}</div>
          <div class="scheda"><div class="riga spazio"><h2 style="margin:0">Post</h2><span class="piccolo-testo">ultimi 7 giorni e prossimi 7</span></div>
            <div class="griglia tre" style="margin-top:12px">
              <div><div class="numero" style="font-size:1.6rem">${prossimi.length}</div><div class="etichetta">in arrivo</div></div>
              <div><div class="numero" style="font-size:1.6rem">${daApprovare.length}</div><div class="etichetta">da approvare</div></div>
              <div><div class="numero" style="font-size:1.6rem;${nonUsciti.length ? "color:var(--rosso)" : ""}">${nonUsciti.length}</div><div class="etichetta">non usciti</div></div>
            </div>
            ${nonUsciti.length ? `<div class="lista-prossimi" style="margin-top:8px">${nonUsciti.map((p) => `<a class="prossimo" href="#/admin/cliente/${esc(p.cliente_id)}" style="text-decoration:none">
              <span class="quando"><b>${esc(nome[p.cliente_id] || "")}</b><span class="piccolo-testo"> · ${esc(dataBreve(p.uscita_il))}</span></span><span class="cosa">${esc(p.titolo || p.tema || "Post")}</span>${statoPost(p.stato)}</a>`).join("")}</div>` : ""}
          </div>
        </div>
        <div class="scheda" style="margin-top:16px"><div class="riga spazio"><h2 style="margin:0">Ultimi avvisi</h2><a class="piccolo-testo" href="#/admin/avvisi">Tutti →</a></div>
          ${listaAvvisi(avvisi.slice(0, 6), true)}</div>`;
      attivaAvvisi(v);
    }

    // ------------------------------------------------------------ clienti
    async function clienti(v) {
      const oggi = new Date(); oggi.setHours(0, 0, 0, 0);
      const a = new Date(oggi); a.setDate(a.getDate() + 8);
      const [lista, post] = await Promise.all([A.clienti(), A.postPeriodo(oggi, a)]);
      const prossimi = {}; post.forEach((p) => { if (!["non_pubblicare", "saltato"].includes(p.stato)) prossimi[p.cliente_id] = (prossimi[p.cliente_id] || 0) + 1; });
      const f = S.filtroAdmin || (S.filtroAdmin = { testo: "", stato: "", piano: "" });
      v.innerHTML = `
        <div class="testata"><div><h1>Clienti</h1><p>${lista.length} in totale</p></div><a class="btn primario" href="#/admin/nuovo">+ Nuovo cliente</a></div>
        <div class="filtri">
          <input type="text" id="f-cerca" placeholder="Cerca nome, email, città" value="${esc(f.testo)}">
          <select id="f-stato"><option value="">Tutti gli stati</option>${Object.entries(STATI_CLIENTE).map(([k2, [t]]) => `<option value="${k2}" ${f.stato === k2 ? "selected" : ""}>${t}</option>`).join("")}</select>
          <select id="f-piano"><option value="">Tutti i piani</option>${["base", "plus", "pro"].map((p) => `<option value="${p}" ${f.piano === p ? "selected" : ""}>${p[0].toUpperCase() + p.slice(1)}</option>`).join("")}</select>
        </div>
        <div id="elenco"></div>`;
      const disegna = () => {
        const t = f.testo.toLowerCase();
        const vis = lista.filter((c) => (!f.stato || c.stato === f.stato) && (!f.piano || c.piano === f.piano)
          && (!t || [c.nome, emailDi(c), c.citta, c.settore].join(" ").toLowerCase().includes(t)));
        $("#elenco", v).innerHTML = vis.length ? `
          <div class="scheda tabella-clienti"><table class="tabella">
            <thead><tr><th>Cliente</th><th>Piano</th><th>Stato</th><th>Avvio</th><th>Social</th><th>Ultime foto</th><th>Post 7 gg</th><th style="text-align:right">Canone</th></tr></thead>
            <tbody>${vis.map((c) => { const g = giorniDa(c.ultimo_caricamento_il); return `<tr data-cliente="${esc(c.id)}" style="cursor:pointer">
              <td><b>${esc(c.nome)}</b><br><span class="piccolo-testo">${esc(emailDi(c) || c.citta || "")}</span></td>
              <td>${esc((c.piani && c.piani.nome) || c.piano)}</td><td>${tagDa(STATI_CLIENTE, c.stato)}</td><td>${tagDa(AVVIO, c.avvio)}</td>
              <td>${collegati(c)}/${limite(c)}${(c.profili_social || []).some((p) => p.stato === "da_ricollegare") ? " " + tag("ricollegare", "rosso") : ""}</td>
              <td>${g === null ? "—" : g === 0 ? "oggi" : `${g} gg fa`}${g !== null && g > 14 ? " ⚠️" : ""}</td>
              <td>${prossimi[c.id] || 0}</td><td style="text-align:right">${euro(canone(c))}</td></tr>`; }).join("")}</tbody></table></div>
          <div class="schede-clienti">${vis.map((c) => `<a class="scheda" href="#/admin/cliente/${esc(c.id)}" style="text-decoration:none;display:block">
              <div class="riga spazio"><b>${esc(c.nome)}</b>${tagDa(STATI_CLIENTE, c.stato)}</div>
              <div class="piccolo-testo" style="margin-top:4px">${esc((c.piani && c.piani.nome) || c.piano)} · ${euro(canone(c))}/mese · ${collegati(c)} social · ${prossimi[c.id] || 0} post nei prossimi 7 giorni</div>
              <div style="margin-top:6px">${tagDa(AVVIO, c.avvio)}</div></a>`).join("")}</div>`
          : '<div class="scheda vuoto">Nessun cliente con questi filtri.</div>';
        $$("[data-cliente]", v).forEach((r) => r.addEventListener("click", () => vai("admin/cliente/" + r.dataset.cliente)));
      };
      $("#f-cerca", v).addEventListener("input", (e) => { f.testo = e.target.value; disegna(); });
      $("#f-stato", v).addEventListener("change", (e) => { f.stato = e.target.value; disegna(); });
      $("#f-piano", v).addEventListener("change", (e) => { f.piano = e.target.value; disegna(); });
      disegna();
    }

    // ------------------------------------------------------------ scheda cliente
    async function scheda(v, id) {
      if (!id) return vai("admin/clienti");
      const oggi = new Date(); oggi.setHours(0, 0, 0, 0);
      const da = new Date(oggi); da.setDate(da.getDate() - 14);
      const a = new Date(oggi); a.setDate(a.getDate() + 31);
      const [d, contenuti, post, piani] = await Promise.all([A.cliente(id), A.contenuti(id), A.post(id, da, a), api.piani()]);
      const c = d.cliente; const imp = d.impostazioni || {}; const kit = imp.kit || {};
      await preparaUrl([kit.logo_path, ...contenuti.slice(0, 40).map((x) => x.storage_path), ...post.flatMap((p) => (p.media_paths || []).slice(0, 1))]);
      const email = emailDi(c);
      const orari = Array.isArray(imp.orari_preferiti) && imp.orari_preferiti.length ? imp.orari_preferiti.join(", ") : "scegliamo noi";
      const riga = (et, val) => `<div class="riga-dato"><span class="etichetta">${et}</span><span>${val}</span></div>`;
      v.innerHTML = `
        <a href="#/admin/clienti" class="piccolo-testo">← Clienti</a>
        <div class="testata" style="margin-top:6px"><div><h1>${esc(c.nome)}</h1>
          <p>${[c.settore, c.citta].filter(Boolean).map(esc).join(" · ") || "Dati del locale non ancora inseriti"}</p>
          <div class="riga" style="gap:6px;margin-top:8px;flex-wrap:wrap">${tagDa(STATI_CLIENTE, c.stato)}${tagDa(AVVIO, c.avvio)}${tag((c.piani && c.piani.nome) || c.piano, "")}</div></div>
          <div class="azioni" style="margin:0">${email ? `<a class="btn" href="mailto:${esc(email)}">Scrivi</a><button class="btn" id="btn-link">Link di accesso</button>` : ""}</div></div>
        <div id="box-link"></div>
        <nav class="schede-nav" aria-label="Sezioni">${[["s-abb", "Abbonamento"], ["s-post", "Post"], ["s-foto", "Foto"], ["s-locale", "Il locale"], ["s-social", "Social"], ["s-avvisi", "Avvisi"], ["s-pag", "Pagamenti"]].map(([h, t]) => `<a href="#" data-vai="${h}">${t}</a>`).join("")}</nav>

        <section class="scheda" id="s-abb"><h2>Abbonamento</h2>
          <div class="griglia tre">
            <div class="campo"><label for="a-piano">Piano</label><select id="a-piano">${piani.map((p) => `<option value="${p.codice}" ${p.codice === c.piano ? "selected" : ""}>${esc(p.nome)} · ${euro(p.prezzo_mensile)}</option>`).join("")}</select></div>
            <div class="campo"><label for="a-extra">Profili in più (9 € l'uno)</label><input id="a-extra" type="number" min="0" max="50" value="${Number(c.profili_extra || 0)}"></div>
            <div class="campo"><label for="a-rinnovo">Prossimo rinnovo</label><input id="a-rinnovo" type="date" value="${esc(c.rinnovo_il || "")}"></div>
            <div class="campo"><label for="a-stato">Stato</label><select id="a-stato">${Object.entries(STATI_CLIENTE).map(([k2, [t]]) => `<option value="${k2}" ${c.stato === k2 ? "selected" : ""}>${t}</option>`).join("")}</select></div>
            <div class="campo"><label for="a-pubbl">Pubblicazione</label><select id="a-pubbl">${[["attiva", "Attiva: pubblica sui social"], ["prova", "Prova: solo bozze su Zernio"], ["spenta", "Spenta: non manda niente"]].map(([k2, t]) => `<option value="${k2}" ${(c.pubblicazione || "attiva") === k2 ? "selected" : ""}>${t}</option>`).join("")}</select></div>
            <div class="campo"><label for="a-avvio">Avvio</label><select id="a-avvio">${Object.entries(AVVIO).map(([k2, [t]]) => `<option value="${k2}" ${c.avvio === k2 ? "selected" : ""}>${t}</option>`).join("")}</select></div>
            <div class="campo"><label for="a-fonte">Da dove partono i post</label><select id="a-fonte">${[["foto", "Dalle foto del cliente"], ["misto", "Foto più grafiche automatiche"], ["automatici", "Solo contenuti automatici"]].map(([k2, t]) => `<option value="${k2}" ${(imp.fonte_contenuti || "foto") === k2 ? "selected" : ""}>${t}</option>`).join("")}</select></div>
            <div class="campo"><label for="a-formato">Formato dei post</label><select id="a-formato">${[["automatico", "Decide il sistema"], ["singolo", "Sempre post singolo"], ["carosello", "Sempre carosello"]].map(([k2, t]) => `<option value="${k2}" ${(imp.formato_post || "automatico") === k2 ? "selected" : ""}>${t}</option>`).join("")}</select></div>
            <div class="campo"><span class="titolo-campo">Canone attuale</span><div class="numero" style="font-size:1.4rem;padding-top:6px">${euro(canone(c))}<span class="piccolo-testo"> /mese</span></div></div>
          </div>
          <div class="campo"><label for="a-note">Note interne (le vede solo Flowline)</label><textarea id="a-note" maxlength="3000">${esc(c.note_interne || "")}</textarea></div>
          <p class="piccolo-testo">Iscritto il ${esc(dataBreve(c.creato_il))}${c.stripe_customer_id ? ` · Stripe ${esc(c.stripe_customer_id)}` : " · senza Stripe"}${c.zernio_profile_id ? ` · Zernio ${esc(c.zernio_profile_id)}` : " · " + tag("senza profilo Zernio", "rosso")}</p>
          <button class="btn primario" id="salva-abb">Salva</button></section>

        <section class="scheda" id="s-post"><div class="riga spazio"><h2 style="margin:0">Post</h2><span class="piccolo-testo">ultimi 14 giorni e prossimi 30</span></div>
          <div class="azioni" style="margin:10px 0 14px">
            <button class="btn piccolo" data-piano="piano">Prepara il piano del mese</button>
            <button class="btn piccolo leggero" data-piano="rifai">Rifai il piano del mese</button>
            <button class="btn piccolo leggero" data-piano="crea">Prepara ora i prossimi post</button></div>
          <p class="piccolo-testo" style="margin:-6px 0 12px">Il piano e i post si preparano anche da soli (ogni 15 minuti): questi pulsanti servono per non aspettare. "Rifai" toglie solo i post del piano non ancora preparati.</p>
          ${post.length ? `<div class="lista-post-admin">${post.map((p) => postAdmin(p, d.profili)).join("")}</div>` : '<div class="vuoto">Nessun post in questo periodo.</div>'}</section>

        <section class="scheda" id="s-foto"><div class="riga spazio"><h2 style="margin:0">Foto e video</h2><span class="piccolo-testo">${contenuti.length} file · ${contenuti.filter((x) => x.stato === "da_usare").length} pronti</span></div>
          ${contenuti.length ? `<div class="galleria" style="margin-top:12px">${contenuti.slice(0, 40).map((x) => {
            const url = urlFirmato(x.storage_path);
            return `<div class="foto" title="${esc(x.descrizione_ai || x.nota_cliente || x.nome_file || "")}">
              <div class="img" style="${url && x.tipo === "foto" ? `background-image:url('${esc(url)}')` : ""}">${x.tipo === "video" ? "Video" : url ? "" : "—"}</div>
              <div class="info"><span>${esc(dataBreve(x.caricato_il))}</span>${tag(...({ da_analizzare: ["In lettura", ""], da_usare: ["Pronta", "verde"], usato: ["Usata", "blu"], scartato: ["Scartata", "rosso"] }[x.stato] || [x.stato, ""]))}</div>
              ${x.descrizione_ai || x.nota_cliente ? `<div class="piccolo-testo" style="padding:0 10px 8px">${esc((x.nota_cliente ? "Nota: " + x.nota_cliente + " · " : "") + (x.descrizione_ai || "")).slice(0, 140)}</div>` : ""}
              ${x.qualita && x.qualita !== "buona" ? `<div class="piccolo-testo" style="padding:0 10px 8px">${x.qualita === "scarsa" ? "🔴 Qualità scarsa" : "🟡 Qualità discreta"}${x.problema ? ": " + esc(x.problema) : ""}</div>` : ""}
              <div style="padding:0 8px 8px">${x.stato === "scartato" ? `<button class="btn piccolo pieno" data-contenuto="${esc(x.id)}" data-st="da_usare">Rimetti</button>` : x.stato !== "usato" ? `<button class="btn piccolo pieno leggero pericolo" data-contenuto="${esc(x.id)}" data-st="scartato">Scarta</button>` : ""}</div></div>`;
          }).join("")}</div>` : '<div class="vuoto">Nessun file caricato.</div>'}</section>

        <section class="scheda" id="s-locale"><h2>Il locale e lo stile</h2>
          ${riga("Descrizione", esc(imp.descrizione || "—"))}${riga("A chi si rivolge", esc(imp.target || "—"))}${riga("Da far conoscere", esc(imp.punti_forza || "—"))}
          ${riga("Tono", esc(imp.tono || "—"))}${riga("Da evitare", esc(imp.cose_da_evitare || "—"))}${riga("Orari", esc(orari))}
          ${riga("Stile grafiche", esc(imp.stile_grafico || "—"))}
          ${riga("Contenuti", esc({ foto: "dalle foto del cliente", misto: "foto più grafiche automatiche", automatici: "solo contenuti automatici" }[imp.fonte_contenuti || "foto"]) + (imp.temi_automatici ? `<br><span class="piccolo-testo">${esc(imp.temi_automatici)}</span>` : "") + ((imp.fonti_automatiche || []).length ? `<br><span class="piccolo-testo">Fonti: ${esc(imp.fonti_automatiche.map((f) => f.nome || f.tipo).join(", "))}</span>` : ""))}
          ${riga("Colori", (kit.colori || []).map((col) => `<span class="pastiglia" style="background:${esc(col)}" title="${esc(col)}"></span>`).join(" ") || "—")}
          ${riga("Logo", kit.logo_path && urlFirmato(kit.logo_path) ? `<img src="${esc(urlFirmato(kit.logo_path))}" alt="Logo" style="max-height:64px">` : "—")}
          ${riga("Approvazione", imp.approvazione_auto ? "automatica" : `manuale, entro le ${esc(String(imp.scadenza_approvazione || "11:00").slice(0, 5))}`)}
          ${riga("Avvisi", esc([imp.avvisi_via, imp.email_avvisi, imp.whatsapp_avvisi].filter(Boolean).join(" · ") || "—"))}
        </section>

        <section class="scheda" id="s-social"><h2>Profili social</h2>
          ${d.profili.length ? `<div class="lista-social">${d.profili.map((p) => { const s = SOCIAL[p.piattaforma] || { nome: p.piattaforma, sigla: "•", colore: "#999" };
            return `<div class="social"><span class="ico" style="background:${s.colore}">${s.sigla}</span><div><div class="nome">${esc(s.nome)}</div><div class="piccolo-testo">${esc(p.nome_visualizzato || "")} · dal ${esc(dataBreve(p.collegato_il))}</div></div>
              ${tag(...({ collegato: ["Collegato", "verde"], da_ricollegare: ["Da ricollegare", "rosso"], scollegato: ["Scollegato", ""] }[p.stato] || [p.stato, ""]))}</div>`; }).join("")}</div>`
            : '<div class="vuoto">Nessun social collegato.</div>'}
          <p class="piccolo-testo" style="margin-top:10px">${collegati({ profili_social: d.profili })} di ${limite(c)} profili del piano in uso.</p></section>

        <section class="scheda" id="s-avvisi"><h2>Avvisi</h2>${listaAvvisi(d.avvisi, false)}</section>

        <section class="scheda" id="s-pag"><h2>Pagamenti</h2>
          ${d.pagamenti.length ? `<table class="tabella"><thead><tr><th>Data</th><th>Importo</th><th>Stato</th><th>Fattura</th></tr></thead><tbody>${d.pagamenti.map((x) => `<tr><td>${esc(dataBreve(x.creato_il))}</td><td>${euro(x.importo)}</td><td>${esc(x.stato)}</td><td>${esc(x.fattura_numero || "—")}</td></tr>`).join("")}</tbody></table>`
            : '<div class="vuoto">Ancora nessun pagamento (Stripe non è ancora collegato).</div>'}
          ${d.eventi.length ? `<details style="margin-top:12px"><summary class="piccolo-testo">Registro eventi (${d.eventi.length})</summary><table class="tabella" style="margin-top:8px"><tbody>${d.eventi.map((x) => `<tr><td>${esc(dataBreve(x.ricevuto_il))} ${esc(ora(x.ricevuto_il))}</td><td>${esc(x.fonte)}</td><td>${esc(x.tipo)}</td><td>${x.errore ? tag("errore", "rosso") : ""}</td></tr>`).join("")}</tbody></table></details>` : ""}
        </section>`;

      $$("[data-vai]", v).forEach((l) => l.addEventListener("click", (e) => { e.preventDefault(); const t = $("#" + l.dataset.vai, v); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); }));
      const btnLink = $("#btn-link", v);
      if (btnLink) btnLink.addEventListener("click", () => conAttesa(btnLink, async () => {
        const link = await A.linkAccesso(email);
        $("#box-link", v).innerHTML = `<div class="avviso info"><span>🔑</span><div style="min-width:0;flex:1"><p><b>Link di accesso per ${esc(email)}</b> · vale un'ora, si usa una volta sola. Mandalo al cliente o aprilo tu in una finestra anonima.</p>
          <div class="riga" style="margin-top:8px"><input type="text" readonly value="${esc(link)}" id="link-acc" style="flex:1;min-width:0"><button class="btn piccolo" id="copia-link">Copia</button></div></div></div>`;
        $("#copia-link", v).addEventListener("click", async () => { try { await navigator.clipboard.writeText(link); toast("Link copiato"); } catch (_) { $("#link-acc", v).select(); } });
      }));
      $("#salva-abb", v).addEventListener("click", (e) => conAttesa(e.currentTarget, async () => {
        const extra = Math.max(0, Math.min(50, parseInt($("#a-extra", v).value, 10) || 0));
        const nuovoStato = $("#a-stato", v).value;
        if (nuovoStato !== c.stato && ["sospeso", "disdetto"].includes(nuovoStato) && !confirm(`Mettere ${c.nome} in stato "${STATI_CLIENTE[nuovoStato][0]}"? I suoi post non verranno più preparati né pubblicati.`)) return;
        const fonte = $("#a-fonte", v).value;
        const pianoScelto = piani.find((p) => p.codice === $("#a-piano", v).value) || {};
        if (fonte !== "foto" && !pianoScelto.contenuti_automatici) throw new Error("I contenuti automatici sono dal piano Plus in su.");
        await A.aggiornaCliente(id, { piano: $("#a-piano", v).value, profili_extra: extra, stato: nuovoStato, avvio: $("#a-avvio", v).value, pubblicazione: $("#a-pubbl", v).value,
          rinnovo_il: $("#a-rinnovo", v).value || null, note_interne: $("#a-note", v).value.trim() || null });
        const formato = $("#a-formato", v).value;
        const patchImp = {};
        if (fonte !== (imp.fonte_contenuti || "foto")) patchImp.fonte_contenuti = fonte;
        if (formato !== (imp.formato_post || "automatico")) patchImp.formato_post = formato;
        if (Object.keys(patchImp).length) await A.aggiornaImpostazioni(id, patchImp);
        toast("Salvato"); k.mostra();
      }));
      $$("[data-contenuto]", v).forEach((b) => b.addEventListener("click", () => conAttesa(b, async () => {
        let motivo = null;
        if (b.dataset.st === "scartato") { motivo = prompt("Perché la scarti? (facoltativo, la vede solo Flowline)") ; if (motivo === null) return; }
        await A.aggiornaContenuto(b.dataset.contenuto, { stato: b.dataset.st, motivo_scarto: b.dataset.st === "scartato" ? (motivo || "scartata da Flowline") : null });
        toast(b.dataset.st === "scartato" ? "Foto scartata" : "Foto rimessa tra quelle pronte"); k.mostra();
      })));
      $$("[data-piano]", v).forEach((b) => b.addEventListener("click", () => {
        const az = b.dataset.piano;
        if (az === "rifai" && !confirm("Rifare il piano del mese? I post del piano non ancora preparati vengono sostituiti.")) return;
        conAttesa(b, async () => {
          const r = az === "crea" ? await api.piano("crea", { cliente_id: id }) : await api.piano("piano", { cliente_id: id, rifai: az === "rifai" });
          toast(az === "crea" ? `Preparati: ${(r.preparati || []).filter((x) => String(x.esito).startsWith("pronto")).length} post` : r.esito || "Fatto");
          k.mostra();
        });
      }));
      $$("[data-post-az]", v).forEach((b) => b.addEventListener("click", () => {
        const az = b.dataset.postAz; const pid = b.dataset.post;
        if (az === "annulla" && !confirm("Non pubblicare questo post?")) return;
        conAttesa(b, async () => {
          if (az === "approva") await A.aggiornaPost(pid, { stato: "approvato", approvato_da: "flowline", approvato_il: new Date().toISOString() });
          if (az === "annulla") await A.aggiornaPost(pid, { stato: "non_pubblicare" });
          if (az === "riapri") await A.aggiornaPost(pid, { stato: "da_approvare", approvato_da: null, approvato_il: null });
          if (az === "quando") {
            const val = $(`[data-quando-post="${pid}"]`, v).value;
            if (!val) throw new Error("Scegli giorno e ora.");
            const social = $$(`[data-social-post="${pid}"]:checked`, v).map((x) => x.value);
            if ($$(`[data-social-post="${pid}"]`, v).length && !social.length) throw new Error("Scegli almeno un social.");
            await api.pubblicaIl(pid, new Date(val), social.length ? social : null);
          }
          toast("Fatto"); k.mostra();
        });
      }));
      attivaAvvisi(v);
    }

    function postAdmin(p, profili) {
      const collegati = (profili || []).filter((x) => x.stato === "collegato").map((x) => x.piattaforma);
      const conMedia = (p.media_paths || []).length > 0;
      const img = (p.media_paths || [])[0];
      const url = img ? urlFirmato(img) : "";
      const modificabile = ["da_creare", "serve_foto", "in_creazione", "da_approvare", "modifica_richiesta", "approvato"].includes(p.stato) && p.origine !== "esterno";
      return `<div class="post-admin">
        <div class="mini" style="${url ? `background-image:url('${esc(url)}')` : ""}">${url ? "" : "—"}</div>
        <div class="testi"><div class="riga spazio"><b>${esc(dataBreve(p.uscita_il))} · ${esc(ora(p.uscita_il))}</b>${statoPost(p.stato)}</div>
          <div>${esc(p.titolo || p.tema || "Post")} <span class="piccolo-testo">· ${esc((p.piattaforme || []).map((x) => (SOCIAL[x] || {}).nome || x).join(", ") || "nessun social")}</span></div>
          ${p.testo ? `<div class="piccolo-testo anteprima-testo">${esc(p.testo.slice(0, 220))}${p.testo.length > 220 ? "…" : ""}</div>` : ""}
          ${p.richiesta_modifica && p.stato === "modifica_richiesta" ? `<div class="piccolo-testo" style="color:var(--arancio-scuro)">Modifica chiesta: “${esc(p.richiesta_modifica)}”</div>` : ""}
          ${p.errore ? `<div class="piccolo-testo" style="color:var(--rosso)">${esc(p.errore)}</div>` : ""}
          ${p.origine === "esterno" ? `<div class="piccolo-testo">Dal flusso attuale di Flowline: si approva e si pubblica lì (email delle 9:20).</div>` : ""}
          ${p.origine !== "esterno" && ["saltato", "errore", "non_pubblicare", "da_approvare", "approvato", "modifica_richiesta"].includes(p.stato) ? `<div class="riga" style="gap:6px;margin-top:6px;flex-wrap:wrap"><input type="datetime-local" data-quando-post="${esc(p.id)}" style="max-width:220px">${collegati.map((k) => { const ok = conMedia || !["instagram", "tiktok", "pinterest", "youtube"].includes(k); const scelti = (p.piattaforme || []).filter((x) => collegati.includes(x));
              return `<label class="piccolo-testo" style="display:inline-flex;gap:4px;align-items:center"${ok ? "" : ' title="Serve un\'immagine"'}><input type="checkbox" data-social-post="${esc(p.id)}" value="${esc(k)}" ${ok && (scelti.length ? scelti.includes(k) : true) ? "checked" : ""} ${ok ? "" : "disabled"}>${esc((SOCIAL[k] || {}).nome || k)}</label>`; }).join("")}<button class="btn piccolo" data-post-az="quando" data-post="${esc(p.id)}">Pubblica a quest'ora</button></div>` : ""}
          ${modificabile ? `<div class="azioni" style="margin-top:6px">
            ${p.stato === "da_approvare" ? `<button class="btn piccolo verde" data-post-az="approva" data-post="${esc(p.id)}">Approva per il cliente</button>` : ""}
            ${p.stato === "approvato" ? `<button class="btn piccolo" data-post-az="riapri" data-post="${esc(p.id)}">Rimetti da approvare</button>` : ""}
            <button class="btn piccolo leggero pericolo" data-post-az="annulla" data-post="${esc(p.id)}">Non pubblicare</button></div>` : ""}
        </div></div>`;
    }

    // ------------------------------------------------------------ avvisi
    function listaAvvisi(lista, conCliente) {
      if (!lista.length) return '<div class="vuoto">Nessun avviso.</div>';
      return `<div class="lista-avvisi">${lista.map((x) => `<div class="avviso-riga ${x.risolto ? "risolto" : ""}">
        <div>${tagDa(LIVELLI, x.livello)}</div>
        <div class="testi">${conCliente && x.clienti ? `<a href="#/admin/cliente/${esc(x.cliente_id)}"><b>${esc(x.clienti.nome)}</b></a> · ` : ""}${esc(x.testo)}
          <div class="piccolo-testo">${esc(dataBreve(x.creato_il))} ${esc(ora(x.creato_il))} · ${esc(x.tipo)}${x.risolto ? " · risolto" : ""}</div></div>
        ${x.risolto ? "" : `<button class="btn piccolo" data-risolvi="${esc(x.id)}">Risolto</button>`}</div>`).join("")}</div>`;
    }
    function attivaAvvisi(v) {
      $$("[data-risolvi]", v).forEach((b) => b.addEventListener("click", () => conAttesa(b, async () => { await A.risolviAvviso(b.dataset.risolvi); toast("Avviso chiuso"); k.mostra(); })));
    }
    async function avvisi(v) {
      const tutti = S.avvisiTutti === true;
      const lista = await A.avvisi(!tutti);
      v.innerHTML = `<div class="testata"><div><h1>Avvisi</h1><p>${tutti ? "Tutti gli avvisi recenti" : "Solo quelli da guardare"}</p></div>
        <button class="btn" id="cambia">${tutti ? "Solo aperti" : "Mostra anche i risolti"}</button></div>
        <div class="scheda">${listaAvvisi(lista, true)}</div>`;
      $("#cambia", v).addEventListener("click", () => { S.avvisiTutti = !tutti; k.mostra(); });
      attivaAvvisi(v);
    }

    // ------------------------------------------------------------ nuovo cliente
    async function nuovo(v) {
      const piani = await api.piani();
      v.innerHTML = `<a href="#/admin/clienti" class="piccolo-testo">← Clienti</a>
        <div class="testata" style="margin-top:6px"><div><h1>Nuovo cliente</h1><p>Crea il cliente, il suo accesso e il profilo Zernio. Quando ci sarà Stripe questo passo partirà da solo col pagamento.</p></div></div>
        <form class="scheda" id="form-nuovo">
          <div class="griglia due">
            <div class="campo"><label for="n-nome">Nome del locale *</label><input id="n-nome" type="text" required maxlength="120"></div>
            <div class="campo"><label for="n-email">Email per l'accesso *</label><input id="n-email" type="email" required></div>
            <div class="campo"><label for="n-ref">Referente</label><input id="n-ref" type="text" maxlength="120" placeholder="Nome e cognome"></div>
            <div class="campo"><label for="n-piano">Piano</label><select id="n-piano">${piani.map((p) => `<option value="${p.codice}">${esc(p.nome)} · ${euro(p.prezzo_mensile)}/mese</option>`).join("")}</select></div>
            <div class="campo"><label for="n-settore">Settore</label><input id="n-settore" type="text" maxlength="80" placeholder="Es. Pizzeria"></div>
            <div class="campo"><label for="n-citta">Città</label><input id="n-citta" type="text" maxlength="80"></div>
            <div class="campo"><label for="n-extra">Profili in più</label><input id="n-extra" type="number" min="0" max="50" value="0"></div>
          </div>
          <label class="riga" style="margin:6px 0 16px"><input type="checkbox" id="n-email-on" checked style="width:20px;height:20px;accent-color:var(--arancio)"> Manda subito l'email di benvenuto con il link di accesso</label>
          <button class="btn primario" type="submit">Crea il cliente</button>
        </form><div id="esito"></div>`;
      $("#form-nuovo", v).addEventListener("submit", (e) => {
        e.preventDefault();
        conAttesa(e.submitter || $("#form-nuovo button", v), async () => {
          const dati = { nome: $("#n-nome", v).value.trim(), email: $("#n-email", v).value.trim().toLowerCase(), referente: $("#n-ref", v).value.trim(),
            piano: $("#n-piano", v).value, settore: $("#n-settore", v).value.trim(), citta: $("#n-citta", v).value.trim(),
            profili_extra: parseInt($("#n-extra", v).value, 10) || 0, invia_email: $("#n-email-on", v).checked };
          if (!dati.nome) throw new Error("Scrivi il nome del locale.");
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dati.email)) throw new Error("Scrivi un'email valida.");
          const r = await A.nuovoCliente(dati);
          $("#esito", v).innerHTML = `<div class="avviso ${r.zernio_profile_id ? "ok" : "attenzione"}" style="margin-top:16px"><span>${r.zernio_profile_id ? "✅" : "⚠️"}</span><div>
            <p><b>${r.nuovo === false ? "Il cliente esisteva già" : "Cliente creato"}.</b>
            ${r.email_inviata ? "Email di benvenuto inviata." : "Email di benvenuto non inviata."}
            ${r.zernio_profile_id ? "Profilo Zernio pronto." : "Profilo Zernio non creato: guarda gli avvisi (di solito manca la carta su Zernio)."}</p>
            <p style="margin-top:8px"><a class="btn piccolo" href="#/admin/cliente/${esc(r.cliente_id)}">Apri la scheda</a></p></div></div>`;
          $("#form-nuovo", v).reset();
        });
      });
    }

    return {
      pagine: {
        "": { titolo: "Panoramica", icona: "home", render: panoramica },
        clienti: { titolo: "Clienti", icona: "clienti", render: clienti },
        cliente: { titolo: "Scheda cliente", icona: "clienti", render: scheda, menu: "clienti" },
        avvisi: { titolo: "Avvisi", icona: "avvisi", render: avvisi },
        nuovo: { titolo: "Nuovo cliente", icona: "nuovo", render: nuovo },
      },
      menu: ["", "clienti", "avvisi", "nuovo"],
    };
  };
})();
