# Pubblicazione su GitHub Pages

Questa è la versione **1.2**, predisposta per un repository di progetto pubblicato sotto un percorso come:

`https://NOMEUTENTE.github.io/Lovvey-scout/`

Tutti gli asset sono risolti relativamente alla cartella del progetto. Non sono presenti riferimenti a `/styles.css`, `/app.js` o altri percorsi assoluti dalla root del dominio.

## Sostituzione dei file nel repository

1. Scarica ed estrai `Lovvey_Scout_GitHub_Pages_v1.2.zip`.
2. Copia **il contenuto estratto** nella root del repository GitHub `Lovvey-scout`.
3. `index.html` deve trovarsi direttamente nella root del repository, accanto a `styles.css`, `app.js` e `core.js`.
4. Mantieni le cartelle `icons/` e `vendor/` con i loro contenuti.
5. Mantieni il file `.nojekyll`.
6. Esegui commit e push sul branch pubblicato da GitHub Pages.

La struttura corretta è:

```text
Lovvey-scout/
├── .nojekyll
├── index.html
├── styles.css
├── app.js
├── core.js
├── sw.js
├── manifest.webmanifest
├── icons/
│   ├── icon.svg
│   ├── icon-192.png
│   └── icon-512.png
└── vendor/
    └── xlsx.full.min.js
```

Non caricare una cartella `lovvey-scout` aggiuntiva dentro il repository: in quel caso gli asset finirebbero sotto `/Lovvey-scout/lovvey-scout/`.

## Impostazioni GitHub Pages

In **Settings → Pages** seleziona:

- **Deploy from a branch**;
- il branch contenente questi file, normalmente `main`;
- cartella `/ (root)`.

Dopo la pubblicazione apri l’indirizzo con la barra finale:

`https://NOMEUTENTE.github.io/Lovvey-scout/`

## Aggiornamento da una versione già aperta

La v1.2 usa una nuova cache del service worker. Dopo il deploy:

1. ricarica la pagina;
2. se il browser mostra ancora la vecchia versione, chiudi e riapri l’app;
3. come ultima risorsa, elimina i dati del sito per quella pagina e ricarica.

Prima di cancellare dati del sito, esporta il backup JSON delle partite: l’archivio è salvato localmente nel browser.
