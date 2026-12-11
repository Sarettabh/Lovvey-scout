# Lovvey Scout

**Versione 1.4 — gestione multi-rosa, migrazione automatica e identità configurabile**

Web app/PWA mobile e tablet per registrare una partita di pallavolo e creare l’archivio finale in Excel. Funziona su GitHub Pages senza database o server.

## Novità v1.4

- **Più rose:** crea, rinomina, modifica e seleziona rose diverse dalla stessa app.
- **Prima Divisione:** disponibile come rosa iniziale, da completare con atlete, numeri e ruoli.
- **Rosa per partita:** la nuova partita richiede la rosa e ne salva una fotografia, così numeri e statistiche non si mescolano tra squadre.
- **Compatibilità:** il vecchio archivio con una sola rosa viene migrato automaticamente a “Lovvey White”; nessuna partita viene eliminata.
- **Nome invariato:** l’app resta **Lovvey Scout**. L’identità è raccolta in `app-config.js` per eventuali future modifiche esplicite.

## Funzioni v1.3 mantenute

- **ACE** sostituisce BP per le nuove rilevazioni; i BP v1.2 restano leggibili come dati storici.
- **EBA** registra l’errore di battuta avversaria senza attribuirlo a un’atleta della propria squadra.
- **ACE ed EB** sono attribuiti automaticamente all’atleta in P1 quando la propria squadra è al servizio.
- **Libero automatico:** la centrale resta in P1 durante il proprio turno di servizio; alla perdita del servizio entra il libero. La centrale rientra quando torna in prima linea.
- **Cambio giocatrice** e correzione manuale del libero disponibili durante il set.
- **Pulsante Inizia set**, cronometro e timestamp automatico di ogni rally.
- **Fine set con conferma**: 25 punti nei set 1–4, 15 nel quinto, sempre con due punti di scarto.
- **Tie-break:** promemoria automatico del cambio campo all’8° punto, senza alterare la rotazione.
- Esportazione Excel ampliata con ora del punto, tempo trascorso, P1–P6, atleta al servizio, cambi automatici, ACE ed EBA.
- Manifest PWA utilizzabile sia in verticale sia in orizzontale su telefono e tablet.

## Compatibilità dati

La v1.4 usa lo stesso archivio locale delle versioni precedenti. Al primo avvio la rosa singola viene convertita in un elenco di rose e associata alle partite già presenti. I set creati con la v1.2 mantengono i cambi libero manuali; l’automatismo viene applicato ai nuovi set dalla v1.3 in poi.

Prima dell’aggiornamento è comunque consigliato usare **Menu → Esporta backup completo**.

## Sequenza durante una partita

1. Scegli la rosa e crea o apri la partita.
2. Prepara P1–P6, libero e primo servizio.
3. Premi **Inizia set** al primo servizio.
4. Dopo ogni rally premi la squadra che ha fatto punto; il timestamp viene acquisito subito.
5. Seleziona il codice, se noto. ACE ed EB non richiedono la selezione dell’atleta; EBA non attribuisce il punto a un’atleta della propria squadra.
6. Usa **Cambio giocatrice** solo per una sostituzione reale, un infortunio o una correzione dell’avvicendamento libero.
7. Al punteggio regolamentare conferma la fine del set.
8. In **Esporta** scarica Excel e backup JSON.

## Installazione come app

La PWA deve essere pubblicata su HTTPS, per esempio tramite GitHub Pages.

- **iPhone/iPad:** apri il sito in Safari → Condividi → **Aggiungi alla schermata Home**.
- **Android:** apri il sito in Chrome → menu ⋮ → **Installa app** / **Aggiungi a schermata Home**.

Dopo la prima apertura online, l’interfaccia può avviarsi offline. I dati restano nel browser del singolo dispositivo: per trasferirli usa backup JSON.

## File da pubblicare

Mantieni esattamente la struttura dello ZIP, con `index.html` nella root e le cartelle `icons/` e `vendor/` accanto agli altri file. Le istruzioni complete sono in `DEPLOY_GITHUB_PAGES.md`.

## Privacy

L’app non invia i dati a server esterni. Archivio e rose sono salvati nel `localStorage` del browser. Cancellare i dati del sito può eliminare l’archivio locale.
