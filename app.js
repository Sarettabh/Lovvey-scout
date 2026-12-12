(() => {  
  'use strict';  
  const C = window.LovveyCore;  
  const CONFIG = window.LovveyScoutConfig || {};  
  const DB_KEY = 'lovvey-scout-db-v1';  
  const APP_NAME = CONFIG.appName || 'Lovvey Scout';  
  const APP_VERSION = '1.5.0-rc1';  
  const DEFAULT_PLAYERS = [  
    { number: 10, name: '', role: 'Libero', active: true },  
    { number: 13, name: '', role: 'Banda', active: true },  
    { number: 16, name: '', role: 'Palleggio', active: true },  
    { number: 17, name: '', role: 'Centrale', active: true },  
    { number: 26, name: '', role: 'Centrale', active: true },  
    { number: 47, name: '', role: 'Centrale', active: true },  
    { number: 53, name: '', role: 'Palleggio', active: true },  
    { number: 57, name: '', role: 'Opposto', active: true },  
    { number: 71, name: '', role: 'Banda', active: true },  
    { number: 72, name: '', role: 'Banda', active: true },  
    { number: 98, name: '', role: 'Libero', active: true }  
  ];  
  const DEFAULT_ROSTERS = [  
    { id: 'roster-lovvey-white', name: CONFIG.defaultTeamName || 'Lovvey White', players: C.deepClone(DEFAULT_PLAYERS) },  
    { id: 'roster-prima-divisione', name: 'Prima Divisione', players: [] }  
  ];  
  let db = loadDb();  
  let route = { name: 'home' };  
  let toastTimer = null;  
  let clockTimer = null;  
  const main = document.getElementById('main');  
  const modalRoot = document.getElementById('modalRoot');  
  const bottomNav = document.getElementById('bottomNav');  
  const homeBtn = document.getElementById('homeBtn');  
  const menuBtn = document.getElementById('menuBtn');  
  const importInput = document.getElementById('importInput');  
  homeBtn.addEventListener('click', () => navigate('home'));  
  menuBtn.addEventListener('click', openMenu);  
  bottomNav.addEventListener('click', (event) => {  
    const button = event.target.closest('button[data-view]');  
    if (button) navigate(button.dataset.view);  
  });  
  importInput.addEventListener('change', importBackup);  
  window.addEventListener('beforeunload', saveDb);  
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {  
    // Relative registration preserves the GitHub Pages project base path  
    // (for example /Lovvey-scout/) instead of resolving from the domain root.  
    const serviceWorkerUrl = new URL('./sw.js', document.baseURI);  
    navigator.serviceWorker.register(serviceWorkerUrl, { scope: './' }).catch(() => {});  
  }  
  applyAppIdentity();  
  render();  
  function loadDb() {  
    try {  
      const parsed = JSON.parse(localStorage.getItem(DB_KEY));  
      if (parsed && Array.isArray(parsed.matches)) {  
        if (Array.isArray(parsed.rosters)) return normalizeDb(parsed);  
        if (Array.isArray(parsed.roster)) {  
          const legacyRoster = {  
            id: 'roster-lovvey-white',  
            name: CONFIG.defaultTeamName || 'Lovvey White',  
            players: C.deepClone(parsed.roster)  
          };  
          parsed.rosters = [legacyRoster, { id: 'roster-prima-divisione', name: 'Prima Divisione', players: [] }];  
          parsed.activeRosterId = legacyRoster.id;  
          parsed.matches.forEach((match) => {  
            match.rosterId = match.rosterId || legacyRoster.id;  
            match.rosterName = match.rosterName || legacyRoster.name;  
            match.rosterSnapshot = Array.isArray(match.rosterSnapshot) ? match.rosterSnapshot : C.deepClone(legacyRoster.players);  
          });  
          delete parsed.roster;  
          return normalizeDb(parsed);  
        }  
      }  
    } catch (_) {}  
    return {  
      version: 3,  
      rosters: C.deepClone(DEFAULT_ROSTERS),  
      activeRosterId: DEFAULT_ROSTERS[0].id,  
      matches: [],  
      activeMatchId: null,  
      updatedAt: new Date().toISOString()  
    };  
  }  
  function normalizeDb(value) {  
    value.version = 3;  
    value.rosters = value.rosters  
      .filter((roster) => roster && typeof roster === 'object')  
      .map((roster, index) => ({  
        id: String(roster.id || C.uid(`roster-${index + 1}`)),  
        name: clean(roster.name) || `Rosa ${index + 1}`,  
        players: Array.isArray(roster.players) ? roster.players : []  
      }));  
    if (!value.rosters.length) value.rosters = C.deepClone(DEFAULT_ROSTERS);  
    if (!value.rosters.some((roster) => roster.id === value.activeRosterId)) value.activeRosterId = value.rosters[0].id;  
    value.matches.forEach((match) => {  
      const roster = value.rosters.find((item) => item.id === match.rosterId) || value.rosters[0];  
      match.rosterId = roster.id;  
      match.rosterName = match.rosterName || roster.name;  
      match.rosterSnapshot = Array.isArray(match.rosterSnapshot) ? match.rosterSnapshot : C.deepClone(roster.players);  
    });  
    return value;  
  }  
  function applyAppIdentity() {  
    document.title = APP_NAME;  
    const appleTitle = document.getElementById('appleAppTitle');  
    if (appleTitle) appleTitle.setAttribute('content', APP_NAME);  
    const words = APP_NAME.trim().split(/\s+/);  
    const first = words.shift() || 'LOVVEY';  
    const rest = words.join(' ') || 'SCOUT';  
    const primary = document.getElementById('brandPrimary');  
    const secondary = document.getElementById('brandSecondary');  
    if (primary) primary.textContent = first.toUpperCase();  
    if (secondary) secondary.textContent = rest.toUpperCase();  
  }  
  function saveDb() {  
    db.updatedAt = new Date().toISOString();  
    localStorage.setItem(DB_KEY, JSON.stringify(db));  
  }  
  function navigate(name, extra = {}) {  
    closeModal();  
    route = { name, ...extra };  
    render();  
    main.focus({ preventScroll: true });  
    window.scrollTo({ top: 0, behavior: 'smooth' });  
  }  
  function render() {  
    clearInterval(clockTimer);  
    clockTimer = null;  
    const match = activeMatch();  
    const matchRoutes = ['live', 'set-setup', 'stats', 'export'];  
    bottomNav.classList.toggle('hidden', !match || !matchRoutes.includes(route.name));  
    [...bottomNav.querySelectorAll('button')].forEach((button) => button.classList.toggle('active', button.dataset.view === route.name));  
    if (route.name === 'new-match') renderNewMatch();  
    else if (route.name === 'set-setup') renderSetSetup();  
    else if (route.name === 'live') renderLive();  
    else if (route.name === 'stats') renderStats();  
    else if (route.name === 'export') renderExport();  
    else renderHome();  
  }  
  function renderHome() {  
    const sorted = [...db.matches].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));  
    main.innerHTML = `  
      <section class="hero">  
        <p class="eyebrow" style="color:var(--lime)">Rilevazione partita · v${APP_VERSION}</p>  
        <h1>Ogni rally, senza perdere il gioco.</h1>  
        <p>Punteggio, rotazioni, libero automatico, cronometro e statistiche per 100 rally. I dati restano su questo dispositivo e si esportano in Excel.</p>  
        <div class="hero-actions">  
          <button class="btn btn-accent" id="newMatchBtn">＋ Nuova partita</button>  
          ${db.activeMatchId && activeMatch() ? '<button class="btn btn-soft" id="resumeBtn">Riprendi partita</button>' : ''}  
        </div>  
      </section>  
      <section class="section">  
        <div class="section-head">  
          <div><p class="eyebrow">Archivio locale</p><h2>Partite</h2></div>  
          <button class="btn btn-small btn-ghost" id="rostersBtn">Rose</button>  
        </div>  
        ${sorted.length ? `<div class="match-list">${sorted.map(matchCard).join('')}</div>` : `  
          <div class="empty"><strong>Nessuna partita ancora</strong>Crea la prima partita e prepara la formazione del set.</div>`}  
      </section>  
      <section class="section card card-pad">  
        <p class="eyebrow">Sicurezza dati</p>  
        <h3 style="margin:0 0 8px">Salvataggio automatico locale</h3>  
        <p class="muted small" style="margin:0 0 12px">L’app non richiede account. Esporta periodicamente una copia JSON per poter ripristinare l’archivio su un altro dispositivo.</p>  
        <div class="actions-row">  
          <button class="btn btn-soft" id="backupBtn">Esporta backup</button>  
          <button class="btn btn-ghost" id="restoreBtn">Importa backup</button>  
        </div>  
      </section>`;  
    document.getElementById('newMatchBtn').onclick = () => navigate('new-match');  
    const resume = document.getElementById('resumeBtn');  
    if (resume) resume.onclick = () => navigate(hasOpenSet(activeMatch()) ? 'live' : 'set-setup');  
    document.getElementById('rostersBtn').onclick = openRosterManager;  
    document.getElementById('backupBtn').onclick = exportBackup;  
    document.getElementById('restoreBtn').onclick = () => importInput.click();  
    main.querySelectorAll('[data-open-match]').forEach((button) => {  
      button.onclick = () => {  
        db.activeMatchId = button.dataset.openMatch;  
        saveDb();  
        navigate(hasOpenSet(activeMatch()) ? 'live' : activeMatch().status === 'Terminata' ? 'stats' : 'set-setup');  
      };  
    });  
  }  
  function matchCard(match) {  
    const summary = C.matchSummary(match);  
    const statusClass = match.status === 'Terminata' ? 'done' : match.status === 'In corso' ? 'live' : 'setup';  
    return `<article class="card match-card">  
      <div>  
        <span class="status ${statusClass}">${escapeHtml(match.status || 'Da giocare')}</span>  
         <h3>${escapeHtml(teamName(match))} – ${escapeHtml(match.opponent || 'Avversaria')}</h3>  
         <div class="match-meta"><span>${formatDate(match.date)}</span><span>${escapeHtml(match.venue || '')}</span><span>${summary.rallies} rally</span></div>  
      </div>  
      <div>  
        <div class="score-pill">${summary.setsLovvey}–${summary.setsOpponent}</div>  
        <button class="btn btn-small btn-ghost" style="margin-top:7px" data-open-match="${match.id}">Apri</button>  
      </div>  
    </article>`;  
  }  
  function renderNewMatch() {  
    const selectedRosterId = db.rosters.some((roster) => roster.id === db.activeRosterId) ? db.activeRosterId : db.rosters[0]?.id;  
    main.innerHTML = `  
      <section class="section-head"><div><p class="eyebrow">Nuova partita</p><h2>Dati iniziali</h2></div></section>  
      <form id="matchForm" class="card card-pad form-grid two">  
        <label class="field wide">Rosa<select name="rosterId" required>${db.rosters.map((roster) => `<option value="${escapeAttr(roster.id)}" ${roster.id === selectedRosterId ? 'selected' : ''}>${escapeHtml(roster.name)} · ${roster.players.filter((player) => player.active !== false).length} atlete attive</option>`).join('')}</select></label>  
        <label class="field wide">Avversaria<input name="opponent" required maxlength="80" placeholder="Nome squadra"></label>  
        <label class="field">Data<input name="date" type="date" required value="${todayLocal()}"></label>  
        <label class="field">Casa / trasferta<select name="venue"><option>Casa</option><option>Trasferta</option><option>Campo neutro</option></select></label>  
        <label class="field">Competizione<input name="competition" maxlength="80" placeholder="Campionato, torneo…"></label>  
        <label class="field">Numero partita<input name="matchNumber" maxlength="30" placeholder="Facoltativo"></label>  
        <label class="field wide">Note<input name="notes" maxlength="200" placeholder="Facoltative"></label>  
        <div class="wide actions-row">  
          <button type="button" class="btn btn-ghost" id="cancelNew">Annulla</button>  
          <button type="button" class="btn btn-soft" id="manageRostersFromMatch">Gestisci rose</button>  
          <button class="btn btn-primary">Crea e prepara il set 1</button>  
        </div>  
      </form>`;  
    document.getElementById('cancelNew').onclick = () => navigate('home');  
    document.getElementById('manageRostersFromMatch').onclick = openRosterManager;  
    document.getElementById('matchForm').onsubmit = (event) => {  
      event.preventDefault();  
      const form = new FormData(event.currentTarget);  
      const roster = rosterById(String(form.get('rosterId') || ''));  
      if (!roster) return toast('Seleziona una rosa valida.');  
      if (roster.players.filter((player) => player.active !== false).length < 6) return toast(`La rosa ${roster.name} deve avere almeno 6 atlete attive.`);  
      const match = {  
        id: C.uid('match'),  
        rosterId: roster.id,  
        rosterName: roster.name,  
        rosterSnapshot: C.deepClone(roster.players),  
        opponent: clean(form.get('opponent')),  
        date: String(form.get('date') || ''),  
        venue: String(form.get('venue') || ''),  
        competition: clean(form.get('competition')),  
        matchNumber: clean(form.get('matchNumber')),  
        notes: clean(form.get('notes')),  
        status: 'Da giocare',  
        createdAt: new Date().toISOString(),  
        sets: []  
      };  
      db.activeRosterId = roster.id;  
      db.matches.push(match);  
      db.activeMatchId = match.id;  
      saveDb();  
      navigate('set-setup');  
    };  
  }  
  function renderSetSetup() {  
    const match = activeMatch();  
    if (!match) return navigate('home');  
    const setNumber = (match.sets || []).length + 1;  
    if (setNumber > 5) return navigate('stats');  
    const roster = activeRoster(match);  
    const options = `<option value="">Seleziona</option>${roster.map(playerOption).join('')}`;  
    main.innerHTML = `  
      <section class="section-head">  
        <div><p class="eyebrow">${escapeHtml(match.opponent)}</p><h2>Formazione set ${setNumber}</h2></div>  
         <button class="btn btn-small btn-ghost" id="editRosterFromSet">${escapeHtml(teamName(match))}</button>  
      </section>  
      <div class="notice">Inserisci le sei posizioni iniziali. Se selezioni un libero, l’app gestisce automaticamente l’avvicendamento con le centrali: la centrale serve in P1 e il libero entra quando il turno di servizio termina.</div>  
      <form id="setForm" class="card card-pad form-grid" style="margin-top:12px">  
        <div class="court" id="setupCourt">  
          ${['P4','P3','P2','P5','P6','P1'].map((pos) => `<label class="court-player" data-pos="${pos}"><em>${pos}</em><select name="${pos}" aria-label="Atleta in ${pos}" required>${options}</select></label>`).join('')}  
        </div>  
        <div class="form-grid two" style="margin-top:8px">  
          <label class="field">Libero disponibile<select name="libero"><option value="">Nessuno</option>${roster.filter((p) => p.role === 'Libero').map(playerOption).join('')}</select></label>  
          <label class="field">Primo servizio<select name="firstServe"><option value="Lovvey">${escapeHtml(teamName(match))}</option><option value="Avversaria">Avversaria</option></select></label>  
        </div>  
        <div class="actions-row">  
          <button type="button" class="btn btn-ghost" id="backToArchive">Archivio</button>  
          <button class="btn btn-primary">Prepara set ${setNumber}</button>  
        </div>  
      </form>`;  
    document.getElementById('editRosterFromSet').onclick = () => openRoster(match.rosterId);  
    document.getElementById('backToArchive').onclick = () => navigate('home');  
    document.getElementById('setForm').onsubmit = (event) => {  
      event.preventDefault();  
      const form = new FormData(event.currentTarget);  
      const initial = {};  
      C.POSITION_KEYS.forEach((key) => { initial[key] = Number(form.get(key)); });  
      const liberoRaw = form.get('libero');  
      const liberoId = liberoRaw === '' ? null : Number(liberoRaw);  
      const validation = C.validateLineup(initial, liberoId);  
      if (!validation.ok) return toast(validation.message);  
      const set = {  
        id: C.uid('set'),  
        number: setNumber,  
        initial,  
        liberoId,  
         autoLibero: liberoId != null,  
          autoLiberoCentralIds: Object.values(initial).filter((number) => playerByNumber(number, match)?.role === 'Centrale'),  
        firstServe: String(form.get('firstServe')),  
        events: [],  
        closed: false,  
         preparedAt: new Date().toISOString(),  
         startedAt: null,  
         endedAt: null  
      };  
      match.sets.push(set);  
      match.status = 'In corso';  
      saveDb();  
      navigate('live');  
    };  
  }  
  // Only actual setter contacts are counted. Each tap is one observed set.
  const OPPONENT_POINT_TYPES = [
    ['IMP', '🔥', 'Imprendibile'], ['ATT', '🏐', 'Attacco vincente'],
    ['MUR', '🧱', 'Muro'], ['ACE', '🎯', 'Ace'], ['NC', '❔', 'Non classificato']
  ];
  const POINT_ICONS = { AP: '🏐', ACE: '🎯', MP: '🧱', EBA: '🎯' };
  const ERROR_ICONS = { EA: '🏐', EB: '🎯', ED: '🛡️', EM: '🧱', EP: '🙌', ER: '🤲', I: '⚠️' };
  function currentSetter(state, match) {
    return Object.values(state.positions).map(Number).find((number) => playerByNumber(number, match)?.role === 'Palleggio') ?? null;
  }
  function pendingDistribution(set) {
    if (!Array.isArray(set.pendingDistribution)) set.pendingDistribution = [];
    return set.pendingDistribution;
  }
  function distributionPanel(set, state, match) {
    const setter = currentSetter(state, match);
    const receivers = activeRoster(match).filter((p) => Number(p.number) !== setter);
    const distribution = pendingDistribution(set);
    return `<section class="card card-pad dist-panel" aria-label="Distribuzione della palleggiatrice">
      <div class="section-head"><div><p class="eyebrow">Distribuzione palleggiatrice</p><h3>${setter == null ? 'Palleggiatrice non identificata' : `Alzate di #${setter}`}</h3></div>
      <button class="btn btn-small btn-ghost" type="button" id="undoSet" ${distribution.length ? '' : 'disabled'}>↶ Annulla ultima alzata</button></div>
      <div class="distribution-grid">${receivers.map((p) => `<button class="distribution-tap" type="button" data-set-to="${p.number}" ${setter == null ? 'disabled' : ''}>${p.number}</button>`).join('')}</div>
      <div id="setSequence" class="small muted" aria-live="polite">${distribution.length ? `Sequenza: ${distribution.map((n) => `#${n}`).join(' → ')}` : 'Nessuna alzata registrata in questo rally.'}</div>
      <p class="small muted" style="margin-bottom:0">Tocca solo quando alza la palleggiatrice. Dato facoltativo, salvato alla registrazione del punto.</p>
    </section>`;
  }
  function wireDistribution(set, match, state) {
    const refresh = () => {
      const sequence = document.getElementById('setSequence');
      if (!sequence) return;
      const values = pendingDistribution(set);
      sequence.textContent = values.length ? `Sequenza: ${values.map((n) => `#${n}`).join(' → ')}` : 'Nessuna alzata registrata in questo rally.';
      document.getElementById('undoSet').disabled = !values.length;
    };
    main.querySelectorAll('[data-set-to]').forEach((button) => button.onclick = () => {
      const current = currentSetter(state, match);
      if (current == null) return toast('Nessuna palleggiatrice identificata in campo.');
      const receiver = Number(button.dataset.setTo);
      if (!pendingDistribution(set).length) set.pendingSetter = current;
      if (set.pendingSetter !== current) return toast('Palleggiatrice cambiata: chiudi o annulla il rally prima di continuare.');
      pendingDistribution(set).push(receiver);
      saveDb(); refresh();
    });
    document.getElementById('undoSet').onclick = () => {
      pendingDistribution(set).pop();
      if (!set.pendingDistribution.length) set.pendingSetter = null;
      saveDb(); refresh();
    };
  }
  function rallyAnalysis(match, set) {
    const rows = C.deriveSetState(set).rallyRows;
    const received = rows.filter((r) => r.serverBefore === 'Avversaria');
    const served = rows.filter((r) => r.serverBefore === 'Lovvey');
    const sideouts = received.filter((r) => r.winner === 'Lovvey').length;
    const breaks = served.filter((r) => r.winner === 'Lovvey').length;
    const errors = {};
    rows.filter((r) => r.winner === 'Avversaria' && C.ERROR_CODES.includes(r.code)).forEach((r) => { errors[r.code] = (errors[r.code] || 0) + 1; });
    const frequent = Object.entries(errors).sort((a,b) => b[1] - a[1]);
    return { rows, received: received.length, served: served.length, sideouts, breaks, frequent,
      sideoutPct: received.length ? Math.round(sideouts * 100 / received.length) : null,
      breakPct: served.length ? Math.round(breaks * 100 / served.length) : null };
  }
  function liveAnalysis(match, set) {
    const a = rallyAnalysis(match, set);
    const playerPoints = a.rows.filter((r) => r.winner === 'Lovvey' && r.athleteId != null);
    const points = {};
    playerPoints.forEach((r) => { points[r.athleteId] = (points[r.athleteId] || 0) + 1; });
    const leaders = Object.entries(points).sort((a,b) => b[1] - a[1]).slice(0, 4).map(([n,v]) => `#${n}: ${v}`).join(' · ');
    const timeouts = (set.events || []).filter((e) => e.type === 'timeout');
    return `<section class="section card card-pad"><p class="eyebrow">Statistiche live · set ${set.number}</p>
      <div class="live-metrics"><span>Rally <strong>${a.rows.length}</strong></span><span>Punti attribuiti <strong>${leaders || '—'}</strong></span><span>Timeout <strong>${timeouts.filter((e) => e.team === 'Lovvey').length}–${timeouts.filter((e) => e.team === 'Avversaria').length}</strong></span></div>
      <h3 style="margin:14px 0 8px">Focus tecnico</h3><div class="live-metrics">
      <span>Side-out <strong>${a.sideouts}/${a.received} (${a.sideoutPct ?? '—'}%)</strong></span>
      <span>Break point <strong>${a.breaks}/${a.served} (${a.breakPct ?? '—'}%)</strong></span>
      <span>Errori frequenti <strong>${a.frequent.length ? a.frequent.slice(0,3).map(([k,n]) => `${k} ${n}`).join(' · ') : '—'}</strong></span></div></section>`;
  }
  function openTimeoutModal() {
    const match = activeMatch(); const set = currentSet(match);
    if (!set?.startedAt) return toast('Avvia il set prima di registrare un timeout.');
    openModal('Registra timeout', `<p class="muted small">Il timeout non modifica punteggio o rotazione.</p><div class="choice-grid">
      <button class="choice" data-timeout-team="Lovvey">⏱️ ${escapeHtml(teamName(match))}</button>
      <button class="choice" data-timeout-team="Avversaria">⏱️ ${escapeHtml(match.opponent)}</button></div>`);
    modalRoot.querySelectorAll('[data-timeout-team]').forEach((button) => button.onclick = () => {
      const team = button.dataset.timeoutTeam;
      set.events.push({ id: C.uid('timeout'), seq: nextSeq(set), type: 'timeout', team,
        atRally: C.deriveSetState(set).rallyCount + 1, createdAt: new Date().toISOString() });
      saveDb(); closeModal(); render(); toast('Timeout registrato.');
    });
  }
  function addPlayerDuringMatch() {
    const match = activeMatch();
    if (!match || match.status === 'Terminata') return;
    openModal('Aggiungi atleta alla partita', `<form id="matchPlayerForm" class="form-grid">
      <label class="field">Numero<input name="number" type="number" min="0" max="999" required></label>
      <label class="field">Nome<input name="name" maxlength="60"></label>
      <label class="field">Ruolo<select name="role">${['Banda','Centrale','Opposto','Palleggio','Libero','Altro'].map((role) => `<option>${role}</option>`).join('')}</select></label>
      <div class="modal-actions"><button type="button" class="btn btn-ghost" data-close>Annulla</button><button class="btn btn-primary">Aggiungi</button></div></form>`);
    modalRoot.querySelector('#matchPlayerForm').onsubmit = (e) => {
      e.preventDefault(); const form = new FormData(e.currentTarget); const number = Number(form.get('number'));
      if (!Number.isInteger(number) || number < 0 || number > 999) return toast('Numero non valido.');
      if (rosterForMatch(match).some((p) => Number(p.number) === number)) return toast('Numero già nella rosa della partita.');
      const player = {number, name: clean(form.get('name')), role: String(form.get('role')), active: true};
      if (!Array.isArray(match.rosterSnapshot)) match.rosterSnapshot = C.deepClone(rosterForMatch(match));
      match.rosterSnapshot.push(player);
      // Keep the current roster in sync so subsequent sets can select the player.
      const roster = rosterById(match.rosterId);
      if (roster && !roster.players.some((p) => Number(p.number) === number)) roster.players.push(C.deepClone(player));
      saveDb(); closeModal(); render(); toast(`Atleta #${number} aggiunta.`);
    };
  }
  function renderLive() {  
    const match = activeMatch();  
    if (!match) return navigate('home');  
    const set = currentSet(match);  
    if (!set || set.closed) return navigate('set-setup');  
    const state = C.deriveSetState(set);  
    const opponent = match.opponent || 'Avversaria';  
    const ownTeam = teamName(match);  
    if (!set.startedAt) {  
      main.innerHTML = `  
        <section class="section-head"><div><p class="eyebrow">${escapeHtml(match.opponent)}</p><h2>Set ${set.number} pronto</h2></div><span class="score-pill">0–0</span></section>  
        <section class="card card-pad start-set-card">  
          <p class="eyebrow">Formazione preparata</p>  
          <h3>Avvia il cronometro al primo servizio</h3>  
          <p class="muted small">Da questo momento ogni rally salverà automaticamente ora esatta e tempo trascorso nel set.</p>  
          ${courtHtml(state.positions)}  
          <div class="notice" style="margin-top:12px">Primo servizio: <strong>${escapeHtml(displayTeam(state.server, match))}</strong>${set.liberoId != null ? ' · libero automatico attivo' : ''}</div>  
          <button class="btn btn-accent btn-block" id="startSetBtn" style="margin-top:14px">▶ Inizia set ${set.number}</button>  
        </section>`;  
      document.getElementById('startSetBtn').onclick = () => {  
        set.startedAt = new Date().toISOString();  
        saveDb();  
        render();  
        toast('Cronometro avviato.');  
      };  
      return;  
    }  
    const lastRows = [...state.rallyRows].slice(-6).reverse();  
    const setPoint = C.canFinishSet(state.scoreLovvey, state.scoreOpponent, set.number);  
    main.innerHTML = `  
      <section class="scoreboard">  
        <div class="score-top"><span class="tag">SET ${set.number}</span><span class="small">Rally ${state.rallyCount + 1} · <strong id="setClock">${formatDuration(elapsedSince(set.startedAt))}</strong></span></div>  
        <div class="score-main">  
          <div class="team-score"><strong>${state.scoreLovvey}</strong><span>${escapeHtml(ownTeam)}</span></div>  
          <div class="score-dash">–</div>  
          <div class="team-score"><strong>${state.scoreOpponent}</strong><span>${escapeHtml(opponent)}</span></div>  
        </div>  
        <div class="score-info">  
          <span class="info-chip serve">Servizio: ${escapeHtml(displayTeam(state.server, match))}</span>  
          <span class="info-chip">Rotazione ${state.rotation}</span>  
          ${setPoint ? '<span class="info-chip">Set terminato: conferma</span>' : ''}  
          ${set.number === 5 && set.courtChangeAtRally ? `<span class="info-chip">Cambio campo · R${set.courtChangeAtRally}</span>` : ''}  
        </div>  
      </section>  
      ${distributionPanel(set, state, match)}
      <section class="point-buttons" aria-label="Registra il vincitore del rally">  
        <button class="point-btn lovvey" id="pointLovvey" ${setPoint ? 'disabled' : ''}><span>＋</span>Punto Lovvey</button>  
        <button class="point-btn opponent" id="pointOpponent" ${setPoint ? 'disabled' : ''}><span>＋</span>Punto ${escapeHtml(shortName(opponent))}</button>  
      </section>  
      <section class="quick-actions">  
        <button id="subBtn"><span>⇄</span>Cambio giocatrice</button>
        <button id="timeoutBtn"><span>⏱️</span>Timeout</button>
        <button id="addMatchPlayer"><span>＋</span>Aggiungi atleta</button>  
        <button id="undoBtn" ${state.rallyCount ? '' : 'disabled'}><span>↶</span>Annulla rally</button>  
        <button id="editLastBtn" ${state.rallyCount ? '' : 'disabled'}><span>✎</span>Modifica rally</button>  
      </section>  
      ${liveAnalysis(match, set)}
      <section class="court-wrap card card-pad">  
         <div class="section-head"><div><p class="eyebrow">In campo adesso</p><h3>Posizioni ${escapeHtml(ownTeam)}</h3></div><span class="small muted">R${state.rotation}${set.autoLibero ? ' · libero auto' : ''}</span></div>  
        ${courtHtml(state.positions)}  
      </section>  
      <section class="section card card-pad">  
        <div class="section-head"><div><p class="eyebrow">Cronologia</p><h3>Ultimi rally</h3></div><button class="btn btn-small ${setPoint ? 'btn-accent' : 'btn-ghost'}" id="finishSetBtn">${setPoint ? 'Conferma fine set' : 'Chiudi set'}</button></div>  
        ${lastRows.length ? `<div class="timeline">${lastRows.map(timelineRow).join('')}</div>` : '<div class="empty"><strong>Pronta per il primo rally</strong>Premi il pulsante della squadra che conquista il punto.</div>'}  
      </section>`;  
    document.getElementById('pointLovvey').onclick = () => openRallyModal('Lovvey');  
    document.getElementById('pointOpponent').onclick = () => openRallyModal('Avversaria');  
    document.getElementById('subBtn').onclick = openSubstitutionModal;
    document.getElementById('timeoutBtn').onclick = openTimeoutModal;
    document.getElementById('addMatchPlayer').onclick = addPlayerDuringMatch;
    wireDistribution(set, match, state);  
    document.getElementById('undoBtn').onclick = undoLastRally;  
    document.getElementById('editLastBtn').onclick = editLastRally;  
    document.getElementById('finishSetBtn').onclick = openFinishSetModal;  
    const clock = document.getElementById('setClock');  
    clockTimer = setInterval(() => {  
      if (clock) clock.textContent = formatDuration(elapsedSince(set.startedAt));  
    }, 1000);  
  }  
  function courtHtml(positions) {  
    const match = activeMatch();  
    return `<div class="court">${['P4','P3','P2','P5','P6','P1'].map((pos) => {  
      const player = playerByNumber(positions[pos], match);  
      return `<div class="court-player" data-pos="${pos}"><em>${pos}</em><strong>#${positions[pos] ?? '—'}</strong><small>${escapeHtml(player?.name || player?.role || '')}</small></div>`;  
    }).join('')}</div>`;  
  }  
  function timelineRow(row) {  
    const player = row.athleteId == null ? null : playerByNumber(row.athleteId, activeMatch());  
    const detail = `${row.code ? `${row.code}${player ? ` · #${player.number}` : ''}` : row.opponentDetail ? (OPPONENT_POINT_TYPES.find(([k]) => k === row.opponentDetail)?.[2] || 'Punto avversario') : 'nessun dettaglio'}${row.lovveySideOut ? ' · rotazione' : ''}${row.distribution?.length ? ` · Alzate: ${row.distribution.join(' → ')}` : ''}`;  
    return `<div class="timeline-row"><div class="timeline-rally">R${row.rallyNo}<small>${formatDuration(row.setElapsedMs)}</small></div><div class="timeline-detail"><strong>${escapeHtml(displayTeam(row.winner, activeMatch()))}</strong><br>${escapeHtml(detail)}</div><div class="timeline-score">${row.scoreLovvey}–${row.scoreOpponent}</div></div>`;  
  }  
  function openRallyModal(winner, existing = null, editContext = null, saveTarget = null) {  
    const match = activeMatch();  
    const set = currentSet(match);  
    const state = C.deriveSetState(set);  
    // When editing, use the actual pre-rally state, not the current graphic.  
    const positionsBefore = editContext?.positionsBefore || state.positions;  
    const serverBefore = editContext?.serverBefore || state.server;  
    const onCourt = editContext?.onCourt || Object.values(positionsBefore).map(Number);  
    const pointTimestamp = existing?.createdAt || new Date().toISOString();  
    const pointElapsedMs = existing?.setElapsedMs ?? elapsedSince(set.startedAt, pointTimestamp);  
    let selectedCode = existing?.code || '';  
    let selectedAthlete = existing?.athleteId == null ? null : Number(existing.athleteId);
    let opponentDetail = existing?.opponentDetail || '';  
    const allowedCodes = winner === 'Lovvey'  
      ? (serverBefore === 'Lovvey' ? ['AP', 'ACE', 'MP'] : ['AP', 'MP', 'EBA'])  
      : C.ERROR_CODES.filter((code) => code !== 'EB' || serverBefore === 'Lovvey');  
    if (existing?.code === 'BP') allowedCodes.splice(1, 0, 'BP');  
    const attributionMode = (code) => {  
      if (code === 'EBA' || !code) return 'none';  
      if (code === 'ACE' || code === 'EB') return 'server';  
      return 'athlete';  
    };  
    const servingAthlete = Number(positionsBefore.P1);  
    if (attributionMode(selectedCode) === 'server') selectedAthlete = servingAthlete;  
    if (attributionMode(selectedCode) === 'none') selectedAthlete = null;  
    openModal(`Dettaglio punto ${displayTeam(winner, match)}`, `  
      <p class="muted small" style="margin-top:0">Il dettaglio è facoltativo. Ora e tempo set sono già acquisiti (${formatTime(pointTimestamp)} · ${formatDuration(pointElapsedMs)}).</p>  
      <div class="choice-grid" id="codeChoices">  
        <button class="choice ${selectedCode === '' ? 'selected' : ''}" data-code="" type="button">${winner === 'Avversaria' ? '❔ ' : ''}Solo punto<small>${winner === 'Avversaria' ? 'Scegli poi il dettaglio del punto avversario' : 'Nessuna attribuzione'}</small></button>  
        ${allowedCodes.map((code) => `<button class="choice ${selectedCode === code ? 'selected' : ''}" data-code="${code}" type="button">${winner === 'Avversaria' ? (ERROR_ICONS[code] || '⚠️') : (POINT_ICONS[code] || '🏐')} ${code}<small>${C.CODE_LABELS[code]}</small></button>`).join('')}  
      </div>  
      <div id="autoAttribution" class="notice hidden" style="margin-top:14px"></div>  
      <div id="athleteSection" class="hidden">  
        <p class="eyebrow" style="margin-top:16px">Chi?</p>  
        <div class="player-grid">  
          ${onCourt.map((number) => playerChoiceHtml(number, selectedAthlete)).join('')}  
        </div>  
      </div>  
      <div class="modal-actions"><button class="btn btn-ghost" data-close>Annulla</button><button class="btn btn-primary" id="saveRally">Registra rally</button></div>`);  
    const sync = () => {  
      const mode = attributionMode(selectedCode);  
      if (mode === 'server') selectedAthlete = servingAthlete;  
      if (mode === 'none') selectedAthlete = null;  
      modalRoot.querySelectorAll('[data-code]').forEach((el) => el.classList.toggle('selected', el.dataset.code === selectedCode));  
      modalRoot.querySelector('#athleteSection').classList.toggle('hidden', mode !== 'athlete');  
      const auto = modalRoot.querySelector('#autoAttribution');  
      auto.classList.toggle('hidden', mode !== 'server' && selectedCode !== 'EBA');  
      auto.textContent = selectedCode === 'EBA'  
        ? `Errore di battuta avversaria: nessuna attribuzione a un’atleta ${teamName(match)}.`  
        : mode === 'server' ? `${selectedCode} attribuito automaticamente a #${servingAthlete}, in P1 al servizio.` : '';  
      modalRoot.querySelectorAll('[data-athlete]').forEach((el) => el.classList.toggle('selected', Number(el.dataset.athlete) === selectedAthlete));  
      modalRoot.querySelector('#saveRally').disabled = mode === 'athlete' && selectedAthlete == null;  
    };  
    modalRoot.querySelectorAll('[data-code]').forEach((button) => button.onclick = () => {
      selectedCode = button.dataset.code;
      selectedAthlete = attributionMode(selectedCode) === 'server' ? servingAthlete : null;
      sync();
      // Solo punto apre direttamente il secondo livello, senza tap aggiuntivi.
      if (winner === 'Avversaria' && !selectedCode) modalRoot.querySelector('#saveRally').click();
    });  
    modalRoot.querySelectorAll('[data-athlete]').forEach((button) => button.onclick = () => {  
      selectedAthlete = Number(button.dataset.athlete);  
      sync();  
    });  
    const saveWithDetail = () => {  
      if (attributionMode(selectedCode) === 'athlete' && selectedAthlete == null) return toast('Seleziona l’atleta.');  
      if (existing) {  
        const target = saveTarget || existing;  
        target.winner = winner;  
        target.code = selectedCode;  
        target.athleteId = selectedAthlete;
        target.opponentDetail = winner === 'Avversaria' && !selectedCode ? opponentDetail : '';  
        target.editedAt = new Date().toISOString();  
      } else {  
        set.events.push({  
          id: C.uid('rally'), seq: nextSeq(set), type: 'rally', winner,  
          code: selectedCode, athleteId: selectedAthlete,
          opponentDetail: winner === 'Avversaria' && !selectedCode ? opponentDetail : '',
          distribution: [...pendingDistribution(set)], setterId: set.pendingSetter ?? null,
          createdAt: pointTimestamp, setElapsedMs: pointElapsedMs  
        });  
      }  
      if (!existing) { set.pendingDistribution = []; set.pendingSetter = null; }
      const update = postRallyUpdates(set);  
      saveDb();  
      closeModal();  
      render();  
      if (update.courtChange) toast('Tie-break: cambio campo, rotazione invariata.');  
      else toast(existing ? 'Ultimo rally aggiornato.' : 'Rally registrato.');  
      if (update.finished) setTimeout(openFinishSetModal, 0);  
    };
    modalRoot.querySelector('#saveRally').onclick = () => {
      if (winner !== 'Avversaria' || selectedCode) return saveWithDetail();
      openModal('Come ha realizzato il punto l’avversario?', `
        <p class="small muted">Punto non ancora registrato. Scegli il dettaglio.</p>
        <div class="choice-grid">${OPPONENT_POINT_TYPES.map(([key, icon, label]) => `<button type="button" class="choice" data-opponent-detail="${key}">${icon} ${label}</button>`).join('')}</div>
        <div class="modal-actions"><button type="button" class="btn btn-ghost" id="backToError">Indietro</button></div>`);
      modalRoot.querySelectorAll('[data-opponent-detail]').forEach((button) => button.onclick = () => {
        opponentDetail = button.dataset.opponentDetail;
        saveWithDetail();
      });
      modalRoot.querySelector('#backToError').onclick = () => openRallyModal(winner, existing, editContext, saveTarget);
    };
    sync();
  }
  function playerChoiceHtml(number, selected) {  
    const player = playerByNumber(number, activeMatch()) || { number, name: '', role: '' };  
    return `<button class="player-choice ${Number(selected) === Number(number) ? 'selected' : ''}" data-athlete="${number}" type="button"><strong>#${number}</strong><small>${escapeHtml(player.name || player.role || '')}</small></button>`;  
  }  
  function editLastRally() {  
    const match = activeMatch();  
    const set = currentSet(match);  
    const rallies = set.events.filter((event) => event.type === 'rally');  
    const rally = rallies[rallies.length - 1];  
    if (!rally) return;  
    const derived = C.deriveSetState(set);  
    const lastRow = derived.rallyRows[derived.rallyRows.length - 1];  
    openModal('Modifica ultimo rally', `  
      <p class="muted small">Scegli chi ha realmente vinto il rally. Nel passaggio successivo potrai correggere codice e atleta.</p>  
      <div class="choice-grid">  
        <button class="choice ${rally.winner === 'Lovvey' ? 'selected' : ''}" data-edit-winner="Lovvey">${escapeHtml(teamName(match))}</button>  
        <button class="choice ${rally.winner === 'Avversaria' ? 'selected' : ''}" data-edit-winner="Avversaria">${escapeHtml(match.opponent || 'Avversaria')}</button>  
      </div>`);  
    modalRoot.querySelectorAll('[data-edit-winner]').forEach((button) => button.onclick = () => {  
      const newWinner = button.dataset.editWinner;  
      const compatible = newWinner === 'Lovvey'  
        ? [...C.POINT_CODES, ...C.LEGACY_POINT_CODES, ...C.TEAM_CODES].includes(rally.code)  
        : C.ERROR_CODES.includes(rally.code);  
      const draft = {  
        ...rally,  
        winner: newWinner,  
        code: compatible ? rally.code : '',  
        athleteId: compatible ? rally.athleteId : null  
      };  
      closeModal();  
      openRallyModal(newWinner, draft, lastRow, rally);  
    });  
  }  
  function undoLastRally() {  
    const set = currentSet(activeMatch());  
    const index = findLastIndex(set.events, (event) => event.type === 'rally');  
    if (index < 0) return;  
    const derived = C.deriveSetState(set);  
    const row = derived.rallyRows[derived.rallyRows.length - 1];  
    if (!confirm(`Annullare il rally ${row.rallyNo} (${row.scoreLovvey}-${row.scoreOpponent})? I cambi registrati restano invariati.`)) return;  
    const removed = set.events.splice(index, 1)[0];
    if (!pendingDistribution(set).length && Array.isArray(removed.distribution)) {
      set.pendingDistribution = [...removed.distribution]; set.pendingSetter = removed.setterId ?? null;
    }  
    if (set.courtChangeAtRally && set.courtChangeAtRally >= row.rallyNo) {  
      delete set.courtChangeAtRally;  
      delete set.courtChangeAt;  
    }  
    saveDb();  
    render();  
    toast('Ultimo rally annullato.');  
  }  
  function openSubstitutionModal() {  
    const match = activeMatch();  
    const set = currentSet(match);  
    const state = C.deriveSetState(set);  
    const onCourt = Object.values(state.positions).map(Number);  
    const bench = activeRoster(match).filter((player) => !onCourt.includes(Number(player.number)));  
    if (!bench.length) return toast('Non ci sono atlete disponibili fuori campo.');  
    openModal('Cambio giocatrice / correzione libero', `  
      <form id="subForm" class="form-grid">  
        <label class="field">Esce<select name="exits" required><option value="">Seleziona</option>${onCourt.map((n) => `<option value="${n}">#${n} · ${escapeHtml(playerByNumber(n, match)?.role || '')}</option>`).join('')}</select></label>  
        <label class="field">Entra<select name="enters" required><option value="">Seleziona</option>${bench.map(playerOption).join('')}</select></label>  
        <label class="field">Tipo<select name="changeType"><option>Cambio giocatrice</option><option>Correzione libero</option><option>Infortunio</option></select></label>  
        <div class="notice">Il cambio viene applicato prima del rally ${state.rallyCount + 1} sul punteggio ${state.scoreLovvey}-${state.scoreOpponent}.</div>  
        <div class="modal-actions"><button type="button" class="btn btn-ghost" data-close>Annulla</button><button class="btn btn-primary">Conferma cambio</button></div>  
      </form>`);  
    modalRoot.querySelector('#subForm').onsubmit = (event) => {  
      event.preventDefault();  
      const form = new FormData(event.currentTarget);  
      const exits = Number(form.get('exits'));  
      const enters = Number(form.get('enters'));  
      if (!onCourt.includes(exits) || onCourt.includes(enters) || exits === enters) return toast('Controlla le atlete in entrata e in uscita.');  
      const slot = C.POSITION_KEYS.find((key) => Number(state.positions[key]) === exits);  
      set.events.push({  
        id: C.uid('sub'), seq: nextSeq(set), type: 'substitution',  
        exits, enters, slot, changeType: String(form.get('changeType')),  
        exitsRole: playerByNumber(exits, match)?.role || '', entersRole: playerByNumber(enters, match)?.role || '',  
        createdAt: new Date().toISOString()  
      });  
      saveDb();  
      closeModal();  
      render();  
      toast('Cambio registrato.');  
    };  
  }  
  function openFinishSetModal() {  
    const match = activeMatch();  
    const set = currentSet(match);  
    if (!set || set.closed) return;  
    const state = C.deriveSetState(set);  
    if (!state.rallyCount) return toast('Registra almeno un rally prima di chiudere il set.');  
    const regular = C.canFinishSet(state.scoreLovvey, state.scoreOpponent, set.number);  
    openModal(regular ? 'Set terminato' : 'Chiusura anticipata', `  
      <div class="finish-score">${state.scoreLovvey}<span>–</span>${state.scoreOpponent}</div>  
      <p class="muted" style="text-align:center">Set ${set.number} · ${state.rallyCount} rally · ${formatDuration(elapsedSince(set.startedAt))}</p>  
      ${regular ? '<div class="notice">Il punteggio rispetta la regola del vantaggio di due punti. Conferma per chiudere il cronometro.</div>' : '<div class="notice warning">Il punteggio non rispetta ancora la chiusura regolamentare. Usa questa opzione solo per una chiusura anticipata o una correzione.</div>'}  
      <div class="modal-actions"><button class="btn btn-ghost" data-close>Torna al set</button><button class="btn ${regular ? 'btn-accent' : 'btn-danger'}" id="confirmFinishSet">Conferma fine set</button></div>`);  
    modalRoot.querySelector('#confirmFinishSet').onclick = finalizeSet;  
  }  
  function finalizeSet() {  
    const match = activeMatch();  
    const set = currentSet(match);  
    if (!set || set.closed) return;  
    set.closed = true;  
    set.endedAt = new Date().toISOString();  
    set.durationMs = elapsedSince(set.startedAt, set.endedAt);  
    const summary = C.matchSummary(match);  
    const wonMatch = summary.setsLovvey >= 3 || summary.setsOpponent >= 3 || match.sets.length >= 5;  
    if (wonMatch) match.status = 'Terminata';  
    saveDb();  
    closeModal();  
    navigate(wonMatch ? 'stats' : 'set-setup');  
  }  
  function postRallyUpdates(set) {  
    const state = C.deriveSetState(set);  
    let courtChange = false;  
    if (set.number === 5 && !set.courtChangeAtRally && Math.max(state.scoreLovvey, state.scoreOpponent) >= 8) {  
      set.courtChangeAtRally = state.rallyCount;  
      set.courtChangeAt = new Date().toISOString();  
      courtChange = true;  
    }  
    return {  
      courtChange,  
      finished: C.canFinishSet(state.scoreLovvey, state.scoreOpponent, set.number)  
    };  
  }  
  function renderStats() {  
    const match = activeMatch();  
    if (!match) return navigate('home');  
    const summary = C.matchSummary(match);  
    const roster = rosterForMatch(match);  
    const ownTeam = teamName(match);  
    const playerStats = C.computePlayerStats(match, roster);  
    const roleStats = C.computeRoleStats(playerStats.filter((row) => row.ralliesPlayed || row.points || row.errors));  
    const teamCodes = C.computeTeamCodes(match);
    const distributionGroups = new Map();
    (match.sets || []).forEach((set) => C.deriveSetState(set).rallyRows.forEach((row) =>
      (row.distribution || []).forEach((number) => {
        const key = [set.number, row.rotationBefore, row.setterId ?? '', number, row.winner].join('|');
        distributionGroups.set(key, (distributionGroups.get(key) || 0) + 1);
      })));
    const distributionTable = [...distributionGroups.entries()].map(([key, count]) => {
      const [set, rotation, setter, receiver, outcome] = key.split('|');
      return `<tr><td>${set}</td><td>${rotation}</td><td>${setter || '—'}</td><td>#${receiver}</td><td>${escapeHtml(displayTeam(outcome, match))}</td><td>${count}</td></tr>`;
    });
    main.innerHTML = `  
      <section class="section-head"><div><p class="eyebrow">${escapeHtml(match.opponent)}</p><h2>Statistiche</h2></div><span class="score-pill">${summary.setsLovvey}–${summary.setsOpponent}</span></section>  
      <div class="stat-cards">  
        <div class="stat-card"><strong>${summary.rallies}</strong><span>Rally giocati</span></div>  
        <div class="stat-card"><strong>${summary.pointsLovvey}</strong><span>Punti ${escapeHtml(ownTeam)}</span></div>  
        <div class="stat-card"><strong>${summary.pointsOpponent}</strong><span>Punti avversaria</span></div>  
        <div class="stat-card"><strong>${teamCodes.ACE}</strong><span>ACE ${escapeHtml(ownTeam)}</span></div>  
        <div class="stat-card"><strong>${teamCodes.EBA}</strong><span>EBA avversari</span></div>  
      </div>  
      <section class="section card card-pad"><p class="eyebrow">Focus tecnico · per set</p>
        <div class="table-wrap"><table><thead><tr><th>Set</th><th>Side-out</th><th>Break point</th><th>Errori più frequenti</th></tr></thead>
        <tbody>${(match.sets || []).map((set) => { const a = rallyAnalysis(match, set); return `<tr><td>${set.number}</td><td>${a.sideouts}/${a.received} (${a.sideoutPct ?? '—'}%)</td><td>${a.breaks}/${a.served} (${a.breakPct ?? '—'}%)</td><td>${a.frequent.slice(0,3).map(([k,n]) => `${k}: ${n}`).join(' · ') || '—'}</td></tr>`; }).join('')}</tbody></table></div>
      </section>
      <section class="section card card-pad"><p class="eyebrow">Distribuzione della palleggiatrice · per set, rotazione, destinataria ed esito</p>
        <div class="table-wrap"><table><thead><tr><th>Set</th><th>Rotazione</th><th>Palleggiatrice</th><th>Destinataria</th><th>Esito rally</th><th>Alzate</th></tr></thead>
        <tbody>${distributionTable.join('') || '<tr><td colspan="6">Nessuna alzata registrata.</td></tr>'}</tbody></table></div></section>
      <section class="section">
        <div class="section-head"><div><p class="eyebrow">Atlete</p><h3>Produzione su rally reali</h3></div></div>  
        <div class="table-wrap"><table>  
          <thead><tr><th>#</th><th>Ruolo</th><th>Rally</th><th>Punti</th><th>Errori</th><th>P/100</th><th>E/100</th><th>Saldo/100</th></tr></thead>  
          <tbody>${playerStats.filter((p) => p.ralliesPlayed || p.points || p.errors).map((p) => `<tr><td>#${p.number}</td><td>${escapeHtml(p.role)}</td><td>${p.ralliesPlayed}</td><td>${p.points}</td><td>${p.errors}</td><td>${fmt(p.pointsPer100)}</td><td>${fmt(p.errorsPer100)}</td><td class="${p.balancePer100 >= 0 ? 'positive' : 'negative'}">${fmt(p.balancePer100)}</td></tr>`).join('') || '<tr><td colspan="8">Nessun rally registrato</td></tr>'}</tbody>  
        </table></div>  
      </section>  
      <section class="section">  
        <div class="section-head"><div><p class="eyebrow">Ruoli</p><h3>Confronto aggregato</h3></div></div>  
        <div class="table-wrap"><table>  
          <thead><tr><th>Ruolo</th><th>Atlete</th><th>Rally</th><th>Punti</th><th>Errori</th><th>P/100</th><th>E/100</th><th>Saldo/100</th></tr></thead>  
          <tbody>${roleStats.map((r) => `<tr><td>${escapeHtml(r.role)}</td><td>${r.athletes}</td><td>${r.ralliesPlayed}</td><td>${r.points}</td><td>${r.errors}</td><td>${fmt(r.pointsPer100)}</td><td>${fmt(r.errorsPer100)}</td><td class="${r.balancePer100 >= 0 ? 'positive' : 'negative'}">${fmt(r.balancePer100)}</td></tr>`).join('') || '<tr><td colspan="8">Nessun dato</td></tr>'}</tbody>  
        </table></div>  
      </section>  
      <section class="section card card-pad">  
        <p class="eyebrow">Dettaglio codici</p>  
        <div class="table-wrap"><table>  
           <thead><tr><th>#</th>${C.PLAYER_CODES.map((code) => `<th>${code}</th>`).join('')}</tr></thead>  
           <tbody>${playerStats.filter((p) => p.ralliesPlayed || p.points || p.errors).map((p) => `<tr><td>#${p.number}</td>${C.PLAYER_CODES.map((code) => `<td>${p[code]}</td>`).join('')}</tr>`).join('')}</tbody>  
        </table></div>  
         <p class="muted small" style="margin-bottom:0">Codici di squadra: EBA ${teamCodes.EBA}. I BP restano visibili solo per compatibilità con i dati v1.2.</p>  
      </section>`;  
  }  
  function renderExport() {  
    const match = activeMatch();  
    if (!match) return navigate('home');  
    const summary = C.matchSummary(match);  
    const ownTeam = teamName(match);  
    main.innerHTML = `  
      <section class="section-head"><div><p class="eyebrow">Archivio</p><h2>Esporta partita</h2></div></section>  
      <section class="card card-pad">  
        <h3 style="margin-top:0">${escapeHtml(ownTeam)} – ${escapeHtml(match.opponent)}</h3>  
        <p class="muted small">${formatDate(match.date)} · ${summary.setsLovvey}-${summary.setsOpponent} · ${summary.rallies} rally</p>  
        <div class="notice">Il file Excel include partita, set e formazioni, rally, cambi/libero, statistiche atlete, statistiche per ruolo, rosa e legenda.</div>  
        <div class="actions-row" style="margin-top:14px">  
          <button class="btn btn-accent" id="excelBtn">Scarica Excel</button>  
          <button class="btn btn-soft" id="matchJsonBtn">Esporta partita JSON</button>  
        </div>  
      </section>  
      <section class="section card card-pad">  
        <p class="eyebrow">Gestione partita</p>  
        <div class="actions-row">  
          ${match.status !== 'Terminata' ? '<button class="btn btn-ghost" id="returnLiveBtn">Torna alla partita</button>' : ''}  
          <button class="btn btn-danger" id="deleteMatchBtn">Elimina partita</button>  
        </div>  
      </section>`;  
    document.getElementById('excelBtn').onclick = () => exportExcel(match);  
    document.getElementById('matchJsonBtn').onclick = () => downloadJson({ version: 3, appVersion: APP_VERSION, appName: APP_NAME, roster: rosterForMatch(match), match }, fileStem(match) + '.json');  
    const returnLive = document.getElementById('returnLiveBtn');  
    if (returnLive) returnLive.onclick = () => navigate(hasOpenSet(match) ? 'live' : 'set-setup');  
    document.getElementById('deleteMatchBtn').onclick = () => {  
      if (!confirm(`Eliminare definitivamente la partita contro ${match.opponent}? Prima conviene esportare il backup.`)) return;  
      db.matches = db.matches.filter((item) => item.id !== match.id);  
      db.activeMatchId = null;  
      saveDb();  
      navigate('home');  
    };  
  }  
  function exportExcel(match) {  
    if (!window.XLSX) return toast('Modulo Excel non disponibile. Ricarica l’app.');  
    const summary = C.matchSummary(match);  
    const roster = rosterForMatch(match);  
    const ownTeam = teamName(match);  
    const players = C.computePlayerStats(match, roster);  
    const roles = C.computeRoleStats(players.filter((p) => p.ralliesPlayed || p.points || p.errors));  
    const teamCodes = C.computeTeamCodes(match);  
    const workbook = XLSX.utils.book_new();  
    const matchRows = [{  
       ID: match.id, Data: match.date, Squadra: ownTeam, RosaID: match.rosterId, Avversaria: match.opponent, Sede: match.venue,  
      Competizione: match.competition, NumeroPartita: match.matchNumber, Stato: match.status,  
      SetLovvey: summary.setsLovvey, SetAvversaria: summary.setsOpponent,  
      PuntiLovvey: summary.pointsLovvey, PuntiAvversaria: summary.pointsOpponent,  
      RallyTotali: summary.rallies, ACE: teamCodes.ACE, EBA: teamCodes.EBA,  
      VersioneApp: APP_VERSION, Note: match.notes || ''  
    }];  
    appendSheet(workbook, matchRows, 'Partita', [14, 12, 24, 14, 22, 16, 14, 12, 14, 14, 16, 12, 28]);  
    const setRows = (match.sets || []).map((set) => {  
      const state = C.deriveSetState(set);  
      return {  
        Set: set.number, P1: set.initial.P1, P2: set.initial.P2, P3: set.initial.P3,  
        P4: set.initial.P4, P5: set.initial.P5, P6: set.initial.P6,  
        Libero: set.liberoId ?? '', LiberoAutomatico: set.autoLibero ? 'Sì' : 'No', PrimoServizio: displayTeam(set.firstServe, match),  
        PuntiLovvey: state.scoreLovvey, PuntiAvversaria: state.scoreOpponent,  
        Rally: state.rallyCount, OraInizio: formatTime(set.startedAt), OraFine: formatTime(set.endedAt),  
        Durata: formatDuration(set.durationMs ?? elapsedSince(set.startedAt, set.endedAt)),  
        CambioCampoRally: set.courtChangeAtRally ?? '', Chiuso: set.closed ? 'Sì' : 'No'  
      };  
    });  
    appendSheet(workbook, setRows, 'Set_Formazioni');  
    const rallyRows = [];  
    const changeRows = [];
    const distributionRows = [];
    const timeoutRows = [];  
    (match.sets || []).forEach((set) => {  
      const state = C.deriveSetState(set);  
      state.rallyRows.forEach((row) => {  
        const out = {  
          Set: set.number, Rally: row.rallyNo, PuntiLovvey: row.scoreLovvey, PuntiAvversaria: row.scoreOpponent,  
          Vincitore: displayTeam(row.winner, match), Codice: row.code || '', Atleta: row.athleteId ?? '',
          PuntoAvversario: OPPONENT_POINT_TYPES.find(([key]) => key === row.opponentDetail)?.[2] || '',
          Distribuzione: (row.distribution || []).join(' → '), Palleggiatrice: row.setterId ?? '', ConteggioAlzate: (row.distribution || []).length,  
          Descrizione: row.code ? C.CODE_LABELS[row.code] : '', RotazionePrima: row.rotationBefore,  
          RotazioneDopo: row.rotationAfter, ServizioPrima: displayTeam(row.serverBefore, match), ServizioDopo: displayTeam(row.serverAfter, match),  
          AtletaServizio: row.positionsBefore?.P1 ?? '', OraPunto: formatTime(row.createdAt),  
          TempoSet: formatDuration(row.setElapsedMs), TimestampISO: row.createdAt || '',  
          RotazioneEseguita: row.lovveySideOut ? 'Sì' : 'No'  
        };  
        C.POSITION_KEYS.forEach((key) => { out[key] = row.positionsBefore?.[key] ?? ''; });  
        rallyRows.push(out);
        (row.distribution || []).forEach((number, idx) => distributionRows.push({
          Set: set.number, Rally: row.rallyNo, Ordine: idx + 1,
          Palleggiatrice: row.setterId ?? '', Destinataria: number, Rotazione: row.rotationBefore,
          PalleggiatriceInPrimaLinea: row.setterId != null && ['P2','P3','P4'].some((pos) => Number(row.positionsBefore?.[pos]) === Number(row.setterId)) ? 'Sì' : 'No',
          Esito: displayTeam(row.winner, match)
        }));  
      });  
      (set.events || []).filter((ev) => ev.type === 'timeout').forEach((ev) => timeoutRows.push({
        Set: set.number, Squadra: displayTeam(ev.team, match), PrimaDelRally: ev.atRally,
        TimestampISO: ev.createdAt
      }));
      state.substitutionRows.forEach((row) => changeRows.push({  
        Set: set.number, PrimaDelRally: row.beforeRally, PuntiLovvey: row.scoreLovvey,  
        PuntiAvversaria: row.scoreOpponent, Esce: row.exits, Entra: row.enters,  
        Tipo: row.changeType, Posizione: row.slot || '', Automatico: row.automatic ? 'Sì' : 'No',  
        Motivo: row.reason || ''  
      }));  
    });  
    appendSheet(workbook, rallyRows, 'Rally');
    appendSheet(workbook, distributionRows, 'Alzate');
    appendSheet(workbook, timeoutRows, 'Timeout');  
    appendSheet(workbook, changeRows, 'Cambi_Libero');  
    const playerRows = players.map((p) => ({  
      Numero: p.number, Nome: p.name, Ruolo: p.role, RallyGiocati: p.ralliesPlayed,  
      AP: p.AP, ACE: p.ACE, BP_storico: p.BP, MP: p.MP, EA: p.EA, EB: p.EB, ED: p.ED, EM: p.EM, EP: p.EP, ER: p.ER, I: p.I,  
      Punti: p.points, Errori: p.errors, PuntiOgni100Rally: p.pointsPer100,  
      ErroriOgni100Rally: p.errorsPer100, SaldoOgni100Rally: p.balancePer100  
    }));  
    appendSheet(workbook, playerRows, 'Statistiche_Atlete');  
    const roleRows = roles.map((r) => ({  
      Ruolo: r.role, Atlete: r.athletes, RallyGiocati: r.ralliesPlayed,  
      AP: r.AP, ACE: r.ACE, BP_storico: r.BP, MP: r.MP, EA: r.EA, EB: r.EB, ED: r.ED, EM: r.EM, EP: r.EP, ER: r.ER, I: r.I,  
      Punti: r.points, Errori: r.errors, PuntiOgni100Rally: r.pointsPer100,  
      ErroriOgni100Rally: r.errorsPer100, SaldoOgni100Rally: r.balancePer100  
    }));  
    appendSheet(workbook, roleRows, 'Statistiche_Ruoli');  
    appendSheet(workbook, roster.map((p) => ({ Rosa: ownTeam, Numero: p.number, Nome: p.name, Ruolo: p.role, Attiva: p.active ? 'Sì' : 'No' })), 'Rosa');  
    appendSheet(workbook, C.ALL_CODES.map((code) => ({  
      Codice: code,  
      Significato: C.CODE_LABELS[code],  
      Categoria: C.TEAM_CODES.includes(code) ? 'Errore avversario / punto squadra' :  
         C.ERROR_CODES.includes(code) ? `Errore ${ownTeam}` : C.LEGACY_POINT_CODES.includes(code) ? 'Punto storico v1.2' : `Punto ${ownTeam}`  
    })), 'Legenda');  
    workbook.Props = { Title: `${ownTeam} - ${match.opponent}`, Subject: 'Rilevazione rally e statistiche', Author: APP_NAME, CreatedDate: new Date() };  
    XLSX.writeFile(workbook, fileStem(match) + '.xlsx', { compression: true });  
    toast('File Excel creato.');  
  }  
  function appendSheet(workbook, rows, name, widths = null) {  
    const safeRows = rows.length ? rows : [{ Nota: 'Nessun dato registrato' }];  
    const sheet = XLSX.utils.json_to_sheet(safeRows);  
    sheet['!autofilter'] = { ref: sheet['!ref'] };  
    const headers = Object.keys(safeRows[0]);  
    sheet['!cols'] = widths ? widths.map((wch) => ({ wch })) : headers.map((header) => ({ wch: Math.max(11, Math.min(28, header.length + 3)) }));  
    sheet['!freeze'] = { xSplit: 0, ySplit: 1 };  
    XLSX.utils.book_append_sheet(workbook, sheet, name);  
  }  
  function openRosterManager() {  
    openModal('Gestione rose', `  
      <p class="muted small" style="margin-top:0">Ogni partita usa una rosa specifica. Puoi aggiungere, rinominare e aggiornare le rose senza cambiare il nome dell’app.</p>  
      <div class="roster-list">  
        ${db.rosters.map((roster) => `  
          <article class="roster-card ${roster.id === db.activeRosterId ? 'selected' : ''}">  
            <div><strong>${escapeHtml(roster.name)}</strong><small>${roster.players.length} atlete · ${roster.players.filter((player) => player.active !== false).length} attive${roster.id === db.activeRosterId ? ' · predefinita' : ''}</small></div>  
            <div class="roster-card-actions">  
              ${roster.id !== db.activeRosterId ? `<button class="btn btn-small btn-ghost" data-default-roster="${escapeAttr(roster.id)}">Predefinita</button>` : ''}  
              <button class="btn btn-small btn-soft" data-edit-roster="${escapeAttr(roster.id)}">Modifica</button>  
              <button class="btn btn-small btn-ghost" data-delete-roster="${escapeAttr(roster.id)}" aria-label="Elimina ${escapeAttr(roster.name)}">×</button>  
            </div>  
          </article>`).join('')}  
      </div>  
      <button class="btn btn-accent btn-block" id="addRoster" type="button" style="margin-top:12px">＋ Aggiungi rosa</button>  
      <div class="modal-actions"><button class="btn btn-primary" data-close>Chiudi</button></div>`);  
    modalRoot.querySelectorAll('[data-edit-roster]').forEach((button) => button.onclick = () => openRoster(button.dataset.editRoster));  
    modalRoot.querySelectorAll('[data-default-roster]').forEach((button) => button.onclick = () => {  
      db.activeRosterId = button.dataset.defaultRoster;  
      saveDb();  
      openRosterManager();  
      toast('Rosa predefinita aggiornata.');  
    });  
    modalRoot.querySelectorAll('[data-delete-roster]').forEach((button) => button.onclick = () => deleteRoster(button.dataset.deleteRoster));  
    modalRoot.querySelector('#addRoster').onclick = () => {  
      const name = clean(prompt('Nome della nuova rosa:', ''));  
      if (!name) return;  
      if (db.rosters.some((roster) => roster.name.toLocaleLowerCase('it') === name.toLocaleLowerCase('it'))) return toast('Esiste già una rosa con questo nome.');  
      const roster = { id: C.uid('roster'), name, players: [] };  
      db.rosters.push(roster);  
      db.activeRosterId = roster.id;  
      saveDb();  
      openRoster(roster.id);  
    };  
  }  
  function deleteRoster(rosterId) {  
    const roster = rosterById(rosterId);  
    if (!roster) return;  
    if (db.rosters.length === 1) return toast('Deve restare almeno una rosa.');  
    if (db.matches.some((match) => match.rosterId === rosterId)) return toast('La rosa è collegata a partite esistenti e non può essere eliminata.');  
    if (!confirm(`Eliminare la rosa “${roster.name}”?`)) return;  
    try { localStorage.removeItem(`lovvey-scout-roster-draft-${roster.id}`); } catch (_) {}  
    db.rosters = db.rosters.filter((item) => item.id !== rosterId);  
    if (db.activeRosterId === rosterId) db.activeRosterId = db.rosters[0].id;  
    saveDb();  
    openRosterManager();  
    toast('Rosa eliminata.');  
  }  
  function openRoster(rosterId = db.activeRosterId) {  
    const roster = rosterById(rosterId) || db.rosters[0];  
    if (!roster) return toast('Nessuna rosa disponibile.');  
    const draftKey = `lovvey-scout-roster-draft-${roster.id}`;  
    let savedDraft = null;  
    try {  
      const raw = localStorage.getItem(draftKey);  
      if (raw) {  
        const parsed = JSON.parse(raw);  
        if (Array.isArray(parsed.players) && typeof parsed.name === 'string') savedDraft = parsed;  
      }  
    } catch (_) { /* La rosa già salvata rimane sempre disponibile. */ }  
    const players = savedDraft ? savedDraft.players : C.deepClone(roster.players).sort((a, b) => Number(a.number) - Number(b.number));  
    const body = () => `  
      <p class="muted small" style="margin-top:0">I numeri devono essere univoci nella rosa. Le modifiche in corso sono conservate automaticamente come bozza sul dispositivo; premi “Salva rosa” per confermarle.</p>  
      <form id="rosterForm">  
        <label class="field" style="margin-bottom:10px">Nome rosa<input name="rosterName" maxlength="80" required value="${escapeAttr(savedDraft?.name ?? roster.name)}"></label>  
        <div id="rosterRows">${players.map(rosterRowHtml).join('')}</div>  
        <button class="btn btn-soft btn-block" id="addPlayer" type="button" style="margin-top:10px">＋ Aggiungi atleta</button>  
        <div class="modal-actions"><button class="btn btn-ghost" type="button" id="backToRosters">Tutte le rose</button><button class="btn btn-primary">Salva rosa</button></div>  
      </form>`;  
    openModal(`Rosa · ${roster.name}`, body());  
    // Non ricostruire il markup delle righe: innerHTML cancellerebbe i valori  
    // digitati nei campi ancora non salvati. I dati reali restano nel DOM  
    // finché l'utente non preme "Salva rosa".  
    const rowsContainer = modalRoot.querySelector('#rosterRows');  
    const readDraftRows = () => [...rowsContainer.querySelectorAll('.roster-row')].map((row) => ({  
      number: row.querySelector('[name=number]').value,  
      name: row.querySelector('[name=name]').value,  
      role: row.querySelector('[name=role]').value,  
      active: row.querySelector('[name=active]').checked  
    }));  
    const saveDraft = () => {  
      try {  
        localStorage.setItem(draftKey, JSON.stringify({  
          name: modalRoot.querySelector('[name=rosterName]').value,  
          players: readDraftRows()  
        }));  
      } catch (_) { /* L'editor funziona anche senza storage per la bozza. */ }  
    };  
    modalRoot.querySelector('#rosterForm').addEventListener('input', saveDraft);  
    modalRoot.querySelector('#rosterForm').addEventListener('change', saveDraft);  
    rowsContainer.addEventListener('click', (event) => {  
      const button = event.target.closest('.remove-player');  
      if (button && rowsContainer.contains(button)) {  
        button.closest('.roster-row').remove();  
        saveDraft();  
      }  
    });  
    modalRoot.querySelector('#backToRosters').onclick = openRosterManager;  
    modalRoot.querySelector('#addPlayer').onclick = () => {  
      rowsContainer.insertAdjacentHTML('beforeend', rosterRowHtml({ number: '', name: '', role: 'Altro', active: true }));  
      saveDraft();  
      rowsContainer.querySelector('.roster-row:last-child [name=number]').focus();  
    };  
    modalRoot.querySelector('#rosterForm').onsubmit = (event) => {  
      event.preventDefault();  
      const rosterName = clean(modalRoot.querySelector('[name=rosterName]').value);  
      if (!rosterName) return toast('Inserisci il nome della rosa.');  
      if (db.rosters.some((item) => item.id !== roster.id && item.name.toLocaleLowerCase('it') === rosterName.toLocaleLowerCase('it'))) return toast('Esiste già una rosa con questo nome.');  
      const rowElements = [...rowsContainer.querySelectorAll('.roster-row')];  
      if (rowElements.some((row) => row.querySelector('[name=number]').value.trim() === '')) return toast('Inserisci il numero di maglia per ogni atleta.');  
      const rows = rowElements.map((row) => ({  
        number: Number(row.querySelector('[name=number]').value),  
        name: clean(row.querySelector('[name=name]').value),  
        role: row.querySelector('[name=role]').value,  
        active: row.querySelector('[name=active]').checked  
      }));  
      if (rows.some((p) => !Number.isInteger(p.number) || p.number < 0 || p.number > 999)) return toast('Controlla i numeri di maglia.');  
      if (new Set(rows.map((p) => p.number)).size !== rows.length) return toast('Ci sono numeri di maglia duplicati.');  
      roster.name = rosterName;  
      roster.players = rows.sort((a, b) => a.number - b.number);  
      db.activeRosterId = roster.id;  
      db.matches.filter((match) => match.rosterId === roster.id && match.status !== 'Terminata').forEach((match) => {  
        match.rosterName = roster.name;  
        match.rosterSnapshot = C.deepClone(roster.players);  
      });  
      saveDb();  
      try { localStorage.removeItem(draftKey); } catch (_) {}  
      closeModal();  
      render();  
      toast(`Rosa ${roster.name} salvata.`);  
    };  
  }  
  function rosterRowHtml(player) {  
    return `<div class="roster-row">  
      <label class="field">#<input name="number" type="number" min="0" max="999" required value="${escapeAttr(player.number)}"></label>  
      <label class="field">Nome<input name="name" maxlength="60" value="${escapeAttr(player.name || '')}" placeholder="Facoltativo"></label>  
      <label class="field role-cell">Ruolo<select name="role">${['Banda','Centrale','Opposto','Palleggio','Libero','Altro'].map((r) => `<option ${player.role === r ? 'selected' : ''}>${r}</option>`).join('')}</select><span class="small"><input name="active" type="checkbox" style="width:auto;min-height:auto" ${player.active !== false ? 'checked' : ''}> Attiva</span></label>  
      <button class="remove-player" type="button" aria-label="Rimuovi atleta">×</button>  
    </div>`;  
  }  
  function openMenu() {  
    openModal(`Menu · v${APP_VERSION}`, `  
      <div class="grid">  
        <button class="btn btn-soft btn-block" id="menuRoster">Gestisci rose</button>  
        <button class="btn btn-ghost btn-block" id="menuBackup">Esporta backup completo</button>  
        <button class="btn btn-ghost btn-block" id="menuRestore">Importa backup</button>  
        <button class="btn btn-ghost btn-block" id="menuHelp">Guida rapida</button>  
      </div>`);  
    modalRoot.querySelector('#menuRoster').onclick = openRosterManager;  
    modalRoot.querySelector('#menuBackup').onclick = () => { exportBackup(); closeModal(); };  
    modalRoot.querySelector('#menuRestore').onclick = () => { closeModal(); importInput.click(); };  
    modalRoot.querySelector('#menuHelp').onclick = openHelp;  
  }  
  function openHelp() {  
    openModal('Guida rapida', `  
      <div class="small">  
        <p><strong>1. Rose</strong><br>Da “Gestisci rose” crea o aggiorna tutte le squadre. Ogni nuova partita resta collegata alla rosa selezionata.</p>  
        <p><strong>2. Prima del set</strong><br>Seleziona P1-P6, il libero e il primo servizio, poi premi “Inizia set” al primo servizio per avviare il cronometro.</p>  
        <p><strong>3. Dopo ogni rally</strong><br>Premi il punto della tua squadra o dell’avversaria. Ora e tempo-set vengono salvati al primo tocco.</p>  
        <p><strong>4. ACE ed EB</strong><br>L’app li attribuisce automaticamente all’atleta in P1 al servizio. EBA registra un errore di battuta avversario senza attribuzione individuale.</p>  
        <p><strong>5. Libero</strong><br>Con il libero automatico, la centrale serve in P1 e viene sostituita dopo la perdita del servizio; rientra in prima linea. Usa “Cambio giocatrice” solo per cambi reali o correzioni.</p>  
        <p><strong>6. Fine set e correzioni</strong><br>A 25 punti (15 nel quinto) con due punti di vantaggio, l’app chiede conferma. “Annulla rally” elimina l’ultimo rally e “Modifica rally” ne corregge vincitore, codice o atleta.</p>  
        <p><strong>Codici punto:</strong> AP attacco, ACE servizio diretto, MP muro, EBA errore battuta avversaria.<br><strong>Codici errore:</strong> EA attacco, EB battuta, ED difesa, EM muro, EP palleggio, ER ricezione, I infrazione.</p>  
        <p class="muted">I BP delle partite v1.2 restano leggibili come dato storico, ma non sono più inseribili.</p>  
      </div>  
      <button class="btn btn-primary btn-block" data-close>Ho capito</button>`);  
  }  
  function openModal(title, bodyHtml) {  
    modalRoot.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-label="${escapeAttr(title)}"><div class="modal-grip"></div><div class="modal-head"><h2>${escapeHtml(title)}</h2><button class="modal-close" data-close aria-label="Chiudi">×</button></div>${bodyHtml}</section>`;  
    modalRoot.querySelectorAll('[data-close]').forEach((button) => button.onclick = closeModal);  
    modalRoot.onclick = (event) => { if (event.target === modalRoot) closeModal(); };  
  }  
  function closeModal() {  
    modalRoot.innerHTML = '';  
  }  
  function exportBackup() {  
    saveDb();  
    downloadJson(db, `lovvey-scout-backup-${todayLocal()}.json`);  
    toast('Backup esportato.');  
  }  
  function importBackup(event) {  
    const file = event.target.files?.[0];  
    event.target.value = '';  
    if (!file) return;  
    const reader = new FileReader();  
    reader.onload = () => {  
      try {  
        const parsed = JSON.parse(reader.result);  
        if (!parsed || !Array.isArray(parsed.matches) || (!Array.isArray(parsed.roster) && !Array.isArray(parsed.rosters))) throw new Error('Formato non valido');  
        if (!confirm(`Importare il backup con ${parsed.matches.length} partite? L’archivio locale corrente verrà sostituito.`)) return;  
        if (Array.isArray(parsed.rosters)) {  
          db = normalizeDb(parsed);  
        } else {  
          const legacyRoster = { id: 'roster-lovvey-white', name: CONFIG.defaultTeamName || 'Lovvey White', players: C.deepClone(parsed.roster) };  
          parsed.rosters = [legacyRoster, { id: 'roster-prima-divisione', name: 'Prima Divisione', players: [] }];  
          parsed.activeRosterId = legacyRoster.id;  
          parsed.matches.forEach((match) => {  
            match.rosterId = legacyRoster.id;  
            match.rosterName = legacyRoster.name;  
            match.rosterSnapshot = C.deepClone(legacyRoster.players);  
          });  
          delete parsed.roster;  
          db = normalizeDb(parsed);  
        }  
        db.activeMatchId = null;  
        saveDb();  
        navigate('home');  
        toast('Backup importato.');  
      } catch (_) { toast(`Il file non è un backup ${APP_NAME} valido.`); }  
    };  
    reader.readAsText(file);  
  }  
  function downloadJson(data, filename) {  
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });  
    downloadBlob(blob, filename);  
  }  
  function downloadBlob(blob, filename) {  
    const url = URL.createObjectURL(blob);  
    const link = document.createElement('a');  
    link.href = url;  
    link.download = filename;  
    document.body.appendChild(link);  
    link.click();  
    link.remove();  
    setTimeout(() => URL.revokeObjectURL(url), 1000);  
  }  
  function activeMatch() {  
    return db.matches.find((match) => match.id === db.activeMatchId) || null;  
  }  
  function currentSet(match) {  
    if (!match?.sets?.length) return null;  
    return [...match.sets].reverse().find((set) => !set.closed) || match.sets[match.sets.length - 1];  
  }  
  function hasOpenSet(match) {  
    return !!match?.sets?.some((set) => !set.closed);  
  }  
  function rosterById(rosterId) {  
    return db.rosters.find((roster) => roster.id === rosterId) || null;  
  }  
  function rosterForMatch(match) {  
    if (match && Array.isArray(match.rosterSnapshot)) return match.rosterSnapshot;  
    return rosterById(match?.rosterId || db.activeRosterId)?.players || [];  
  }  
  function activeRoster(match = activeMatch()) {  
    return rosterForMatch(match).filter((player) => player.active !== false).sort((a, b) => Number(a.number) - Number(b.number));  
  }  
  function playerByNumber(number, match = activeMatch()) {  
    return rosterForMatch(match).find((player) => Number(player.number) === Number(number)) || null;  
  }  
  function teamName(match) {  
    if (!match) return rosterById(db.activeRosterId)?.name || CONFIG.defaultTeamName || 'Lovvey';  
    return match.rosterName || rosterById(match.rosterId)?.name || CONFIG.defaultTeamName || 'Lovvey';  
  }  
  function displayTeam(value, match) {  
    return value === 'Lovvey' ? teamName(match) : (match?.opponent || 'Avversaria');  
  }  
  function playerOption(player) {  
    return `<option value="${player.number}">#${player.number}${player.name ? ` · ${escapeHtml(player.name)}` : ''} · ${escapeHtml(player.role || '')}</option>`;  
  }  
  function nextSeq(set) {  
    return Math.max(0, ...(set.events || []).map((event) => Number(event.seq) || 0)) + 1;  
  }  
  function findLastIndex(array, predicate) {  
    for (let index = array.length - 1; index >= 0; index -= 1) if (predicate(array[index], index)) return index;  
    return -1;  
  }  
  function fileStem(match) {  
    return `${teamName(match)}_${match.opponent || 'Partita'}_${match.date || todayLocal()}`.replace(/[^a-zA-Z0-9À-ÿ_-]+/g, '_').replace(/_+/g, '_').slice(0, 100);  
  }  
  function todayLocal() {  
    const now = new Date();  
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);  
    return local.toISOString().slice(0, 10);  
  }  
  function elapsedSince(startIso, endIso = null) {  
    if (!startIso) return null;  
    const start = new Date(startIso).getTime();  
    const end = endIso ? new Date(endIso).getTime() : Date.now();  
    if (!Number.isFinite(start) || !Number.isFinite(end)) return null;  
    return Math.max(0, end - start);  
  }  
  function formatDuration(milliseconds) {  
    if (milliseconds == null || !Number.isFinite(Number(milliseconds))) return '—';  
    const totalSeconds = Math.max(0, Math.floor(Number(milliseconds) / 1000));  
    const hours = Math.floor(totalSeconds / 3600);  
    const minutes = Math.floor((totalSeconds % 3600) / 60);  
    const seconds = totalSeconds % 60;  
    return hours  
      ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`  
      : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;  
  }  
  function formatTime(iso) {  
    if (!iso) return '';  
    const date = new Date(iso);  
    if (!Number.isFinite(date.getTime())) return '';  
    return new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(date);  
  }  
  function formatDate(value) {  
    if (!value) return 'Data non indicata';  
    const [y, m, d] = value.split('-').map(Number);  
    return new Intl.DateTimeFormat('it-IT', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(y, m - 1, d));  
  }  
  function shortName(value) {  
    const text = String(value || 'Avversaria').trim();  
    return text.length > 13 ? text.slice(0, 12) + '…' : text;  
  }  
  function clean(value) { return String(value || '').trim(); }  
  function fmt(value) { return Number(value || 0).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }  
  function escapeHtml(value) { return String(value ?? '').replace(/[&<>'"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[ch])); }  
  function escapeAttr(value) { return escapeHtml(value); }  
  function toast(message) {  
    const el = document.getElementById('toast');  
    el.textContent = message;  
    el.classList.add('show');  
    clearTimeout(toastTimer);  
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);  
  }  
})();
