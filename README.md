# Lovvey Scout

**Versione 1.2 — compatibilità GitHub Pages su percorso di progetto, con correzione rotazione v1.1 inclusa**

Web app mobile indipendente per registrare una partita di pallavolo e creare l’archivio finale in Excel.

## Funzioni incluse

- partita, data, avversaria, casa/trasferta e competizione;
- rosa Lovvey già predisposta con numeri e ruoli noti;
- formazione iniziale P1–P6, libero e primo servizio per ogni set;
- punto Lovvey o avversaria;
- codici AP, BP, MP, EA, EB, ED, EM, EP, ER e I;
- cambi ordinari, infortuni e sostituzioni del libero;
- punteggio e numero rally automatici;
- rotazione automatica solo quando Lovvey, in ricezione, vince il rally e conquista il servizio; nessuna rotazione su punto Lovvey mentre è già al servizio o su punto avversario;
- annullamento e modifica dell’ultimo rally;
- conteggio dei rally realmente giocati da ogni atleta in base alle sei giocatrici presenti prima di ciascun rally;
- statistiche per atleta e per ruolo;
- punti, errori e saldo ogni 100 rally;
- archivio locale di più partite;
- backup/ripristino JSON;
- esportazione `.xlsx` con otto fogli;
- funzionamento offline dopo la prima apertura se pubblicata come PWA.

## Prova immediata su PC

1. Estrai tutto il contenuto dello ZIP, mantenendo le cartelle.
2. Se hai Python installato, fai doppio clic su `start_local_server.py` oppure esegui:

   ```bash
   python start_local_server.py
   ```

3. Si apre `http://localhost:8080` nel browser.

Per una prova rapida puoi anche aprire direttamente `index.html`. In questo modo l’app registra i dati ed esporta Excel, ma l’installazione PWA/offline richiede un indirizzo HTTPS o `localhost`.

## Uso da telefono o tablet

Pubblica l’intera cartella su un qualsiasi hosting statico HTTPS. Non servono database, account Microsoft o servizi server. Poi:

- **iPhone/iPad:** Safari → Condividi → Aggiungi alla schermata Home;
- **Android:** Chrome → menu → Installa app / Aggiungi a schermata Home.

Dopo la prima apertura online, i file dell’app vengono salvati nella cache e l’interfaccia può aprirsi senza connessione. I dati partita vengono salvati localmente nel browser del dispositivo.

## Sequenza durante una partita

1. Crea la partita.
2. Prepara P1–P6, libero e primo servizio.
3. Dopo ogni rally premi la squadra che ha fatto punto.
4. Se il dettaglio è chiaro, scegli codice e atleta; altrimenti usa **Solo punto**.
5. Prima del rally successivo registra sempre ogni cambio/libero.
6. A fine set premi **Chiudi set**.
7. In **Esporta** scarica il file Excel e, per sicurezza, anche il backup JSON.

## Fogli del file Excel

1. `Partita`
2. `Set_Formazioni`
3. `Rally`
4. `Cambi_Libero`
5. `Statistiche_Atlete`
6. `Statistiche_Ruoli`
7. `Rosa`
8. `Legenda`

## Privacy e conservazione

L’app non invia dati a server esterni. L’archivio è nel `localStorage` del browser; cancellare i dati del sito/browser può eliminarlo. Per questo è consigliato esportare il backup JSON dopo ogni partita.
