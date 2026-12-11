# Aggiornare Lovvey Scout v1.4 su GitHub Pages

## Prima di sostituire i file

1. Apri la versione attuale sul dispositivo dove sono presenti le partite.
2. Vai in **Menu → Esporta backup completo**.
3. Conserva il file JSON: l’aggiornamento normalmente non cancella i dati, ma il backup è la protezione necessaria.

## Metodo dal sito GitHub

1. Scarica ed estrai `Lovvey_Scout_GitHub_Pages_v1.4.zip`.
2. Apri su GitHub il repository `Lovvey-scout`.
3. Nella root del repository elimina o sostituisci i vecchi file dell’app.
4. Usa **Add file → Upload files** e trascina **il contenuto estratto**, non la cartella esterna.
5. Controlla che `index.html`, `app.js`, `core.js`, `styles.css`, `sw.js` e `manifest.webmanifest` siano direttamente nella root.
6. Mantieni le cartelle `icons/` e `vendor/` con i loro file.
7. Verifica che sia presente `.nojekyll`.
8. Scrivi un messaggio come `Aggiornamento Lovvey Scout v1.4` e premi **Commit changes** sul branch `main`.

Struttura corretta:

```text
Lovvey-scout/
├── .nojekyll
├── index.html
├── app-config.js
├── styles.css
├── app.js
├── core.js
├── sw.js
├── manifest.webmanifest
├── VERSION.txt
├── README.md
├── CHANGELOG_v1.3.md
├── CHANGELOG_v1.4.md
├── icons/
│   ├── icon.svg
│   ├── icon-192.png
│   └── icon-512.png
└── vendor/
    └── xlsx.full.min.js
```

Non caricare una cartella `Lovvey_Scout_GitHub_Pages_v1.4` dentro il repository: in quel caso `index.html` non sarebbe nella root pubblicata.

## Controllare GitHub Pages

In **Settings → Pages** imposta:

- **Source:** Deploy from a branch;
- **Branch:** `main`;
- **Folder:** `/ (root)`.

Attendi il completamento del deploy, poi apri:

```text
https://NOMEUTENTE.github.io/Lovvey-scout/
```

## Forzare l’aggiornamento alla v1.4

La v1.4 ha una cache nuova. Sul telefono/tablet:

1. apri l’indirizzo in Safari o Chrome e ricarica;
2. chiudi completamente l’app aggiunta alla Home e riaprila;
3. verifica nel menu che compaia **v1.4**;
4. se resta la vecchia versione, rimuovi l’icona dalla Home, visita nuovamente il sito nel browser e reinstallala.

Solo come ultima risorsa cancella i dati del sito: prima esporta il backup JSON, perché questa operazione può eliminare le partite locali.

## Installare su iPhone/iPad

1. Apri l’indirizzo GitHub Pages in **Safari**.
2. Tocca **Condividi**.
3. Tocca **Aggiungi alla schermata Home**.
4. Conferma con **Aggiungi**.

## Installare su Android

1. Apri l’indirizzo GitHub Pages in **Chrome**.
2. Tocca il menu **⋮**.
3. Tocca **Installa app** oppure **Aggiungi a schermata Home**.
4. Conferma.

## Verifica rapida dopo il deploy

1. Il menu mostra v1.4.
2. In **Gestisci rose** compaiono “Lovvey White” e “Prima Divisione”.
3. Una nuova partita richiede la scelta della rosa e un nuovo set richiede il pulsante **Inizia set**.
4. Il cronometro avanza.
5. Con la propria squadra al servizio compare **ACE**; con l’avversaria al servizio compare **EBA**.
6. ACE ed EB mostrano l’attribuzione automatica alla P1.
7. A 25–23 (o 15–13 nel quinto) i pulsanti punto si bloccano e compare la conferma di fine set.
8. L’Excel contiene rosa, timestamp, tempo set, P1–P6, ACE, EBA e cambi automatici.
