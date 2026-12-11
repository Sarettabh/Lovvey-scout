# Changelog Lovvey Scout v1.4

## Multi-rosa

- Nuova gestione centralizzata delle rose con creazione, rinomina, modifica, selezione predefinita ed eliminazione protetta.
- Rosa “Prima Divisione” aggiunta senza trasformare o rinominare l’app.
- Ogni nuova partita memorizza identificativo, nome e fotografia della rosa selezionata.
- Interfaccia, statistiche ed esportazioni mostrano il nome della rosa della partita invece di assumere una sola squadra.

## Compatibilità

- Migrazione automatica del database v2 a rosa singola nel nuovo schema v3 multi-rosa.
- Importazione compatibile sia con backup v2 (`roster`) sia con backup v3 (`rosters`).
- Le partite terminate conservano la fotografia storica della rosa; le partite aperte ricevono gli aggiornamenti della propria rosa.

## Identità e PWA

- Nome confermato: **Lovvey Scout**.
- Nome applicazione centralizzato in `app-config.js` per eventuali future modifiche richieste esplicitamente.
- Cache PWA aggiornata alla v1.4 e ampliata con il file di configurazione.