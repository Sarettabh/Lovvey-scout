# Lovvey Scout 1.5.0-rc1 — versione candidata da collaudare

Base: interfaccia e sistema multi-rosa v1.4.1, con `core.js` byte-identico a v1.3 per preservare punteggio, rotazioni e libero automatico.

Implementato:
1. Multi-rosa, già introdotta nella 1.4.
2. Aggiunta atleta nella rosa senza cancellare i campi: bozza automatica, già corretta in 1.4.1.
3. Aggiunta atleta durante la partita (nella rosa della partita corrente).
4. Timeout per squadra con ora e posizione nel set, senza assegnare punti.
5. Cambio ordinario in campo tramite funzione esistente.
6. Statistiche live compatte (rally, attribuzioni, timeout).
7. Focus tecnico: side-out, break point e codici di errore più frequenti.
8. Punto avversario: dopo Solo punto, scelta tra imprendibile, attacco vincente, muro, ace, non classificato.
9. Icone di selezione nei codici dei nostri errori e nei dettagli dei punti avversari.
10. Distribuzione della palleggiatrice: tasti con numeri delle atlete, ordine e ripetizioni per rally, annulla ultima alzata, attribuzione alla palleggiatrice attiva, esportazione Excel Rally+Alzate e analisi per set/rotazione/destinataria/esito.

Rimandato: nuovo controllo formazione iniziale. `core.js` mantiene la sola validazione v1.3 già esistente.

La distribuzione registra esclusivamente le alzate osservate della palleggiatrice, non alzate di altre giocatrici. La registrazione è facoltativa. I tasti di punto e lo stile del punteggio non sono stati modificati; il motore di calcolo v1.3 è invariato.

Test automatici in `tests/`: `test_core.js` confronta e prova il motore v1.3; `test_browser.py` esegue le operazioni principali in Chromium e verifica il workbook XLSX. L'app deve comunque essere collaudata su dispositivo reale prima di utilizzarla durante una partita ufficiale.

## Pubblicazione
1. Eseguire **Esporta backup completo** nella versione attualmente pubblicata, salvando il JSON altrove.
2. Estrarre lo ZIP e caricare il **contenuto della cartella radice**, non lo ZIP, in GitHub repository Lovvey-scout, branch main; mantenere `icons/`, `vendor/` e `.nojekyll`.
3. Non caricare `tests/` sul sito. In GitHub Pages pubblicare da `main` / root, attendere deployment verde, controllare che in menu sia visibile 1.5.0-rc1.
4. Su dispositivo di prova verificare rosa, set, punteggio, libero, timeout, alzate, punti avversari ed Excel. Non cancellare dati locali o la cache senza backup.
5. Solo dopo collaudo sostituire la versione usata per lo scouting live.
