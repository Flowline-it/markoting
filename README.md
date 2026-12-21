# Markoting · area clienti

Nome provvisorio del servizio social in abbonamento di Flowline. Questa è l'app web dei clienti:
accesso con link via email, configurazione guidata, carica foto e video, calendario, approvazione dei post,
impostazioni e abbonamento.

- Pagina statica (HTML, CSS, JavaScript senza build), pubblicata con GitHub Pages.
- Dati su Supabase (progetto `orfzcdkopstiolranfux`): le regole di accesso del database fanno vedere a ogni cliente solo i suoi dati.
  In `config.js` c'è solo la chiave pubblicabile, fatta per stare nel browser.
- Collegamento dei social: funzione Supabase `social-app` (usa Zernio).
- **Demo** senza dati veri: aggiungi `?demo` all'indirizzo (cliente già avviato) oppure `?demo=nuovo` (configurazione guidata da zero).

## File
| File | Cosa contiene |
|---|---|
| `index.html` | struttura della pagina |
| `style.css` | grafica (colori Flowline, telefono e computer) |
| `config.js` | indirizzo Supabase, chiave pubblicabile, email di assistenza |
| `app.js` | tutte le schermate e il collegamento a Supabase |
| `demo.js` | dati di prova per la modalità demo |

## Pannello Flowline
Gli utenti con ruolo `admin` (oggi info@flowline.it) vedono il **Pannello Flowline** su `#/admin`: panoramica (clienti, incasso, costo Zernio, avvisi, post), elenco clienti con filtri, scheda cliente (abbonamento, post, foto, stile, social, avvisi, pagamenti, link di accesso), avvisi e creazione di un nuovo cliente (passa dal flusso n8n "Markoting: nuovo cliente").
Demo del pannello: `?demo=admin`. File: `admin.js`.
