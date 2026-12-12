(function (root, factory) {  
  const api = factory();  
  if (typeof module === 'object' && module.exports) module.exports = api;  
  root.LovveyCore = api;  
})(typeof self !== 'undefined' ? self : this, function () {  
  'use strict';  
  // BP remains readable for matches recorded with v1.2, but it is no longer  
  // offered for new rallies. ACE is the direct service point in v1.3.  
  const POINT_CODES = ['AP', 'ACE', 'MP'];  
  const LEGACY_POINT_CODES = ['BP'];  
  const TEAM_CODES = ['EBA'];  
  const ERROR_CODES = ['EA', 'EB', 'ED', 'EM', 'EP', 'ER', 'I'];  
  const PLAYER_CODES = [...POINT_CODES, ...LEGACY_POINT_CODES, ...ERROR_CODES];  
  const ALL_CODES = [...POINT_CODES, ...LEGACY_POINT_CODES, ...TEAM_CODES, ...ERROR_CODES];  
  const CODE_LABELS = {  
    AP: 'Attacco punto',  
    ACE: 'Ace Lovvey',  
    BP: 'Battuta punto (storico v1.2)',  
    MP: 'Muro punto',  
    EBA: 'Errore battuta avversaria',  
    EA: 'Errore attacco',  
    EB: 'Errore battuta',  
    ED: 'Errore difesa',  
    EM: 'Errore muro',  
    EP: 'Errore palleggio',  
    ER: 'Errore ricezione',  
    I: 'Infrazione'  
  };  
  const ROLE_ORDER = ['Banda', 'Centrale', 'Opposto', 'Palleggio', 'Libero', 'Altro'];  
  const POSITION_KEYS = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'];  
  function uid(prefix = 'id') {  
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return `${prefix}-${crypto.randomUUID()}`;  
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;  
  }  
  function deepClone(value) {  
    return JSON.parse(JSON.stringify(value));  
  }  
  function rotateClockwise(positions) {  
    // Volleyball rotation when the receiving team wins the rally and gains serve:  
    // P2 → P1 → P6 → P5 → P4 → P3 → P2.  
    return {  
      P1: positions.P2,  
      P2: positions.P3,  
      P3: positions.P4,  
      P4: positions.P5,  
      P5: positions.P6,  
      P6: positions.P1  
    };  
  }  
  function normalizeInitial(initial) {  
    const out = {};  
    POSITION_KEYS.forEach((key) => {  
      const value = initial && initial[key];  
      out[key] = value === '' || value == null ? null : Number(value);  
    });  
    return out;  
  }  
  function deriveSetState(set) {  
    const initial = normalizeInitial(set.initial || {});  
    const state = {  
      scoreLovvey: 0,  
      scoreOpponent: 0,  
      server: set.firstServe === 'Avversaria' ? 'Avversaria' : 'Lovvey',  
      rotation: 1,  
      positions: deepClone(initial),  
      rallyCount: 0,  
      snapshots: {},  
      rallyRows: [],  
      substitutionRows: [],  
      liberoId: set.liberoId == null ? null : Number(set.liberoId),  
      liberoCentralId: null,  
      autoCentralIds: new Set((set.autoLiberoCentralIds || []).map(Number))  
    };  
    // A v1.2 set has no autoLibero flag and therefore keeps its historical,  
    // fully manual substitutions unchanged.  
    if (set.autoLibero && state.liberoId != null && state.autoCentralIds.size) {  
      reconcileAutoLibero(state, set, 'Inizio set');  
    }  
    const events = [...(set.events || [])].sort((a, b) => (a.seq || 0) - (b.seq || 0));  
    events.forEach((event) => {  
      if (event.type === 'substitution') {  
        const exitId = event.exits == null ? null : Number(event.exits);  
        const enterId = event.enters == null ? null : Number(event.enters);  
        let slot = event.slot || null;  
        if (!slot || state.positions[slot] !== exitId) {  
          slot = POSITION_KEYS.find((key) => state.positions[key] === exitId) || slot;  
        }  
        if (slot && POSITION_KEYS.includes(slot)) state.positions[slot] = enterId;  
        if (state.autoCentralIds.has(exitId)) state.autoCentralIds.delete(exitId);  
        if (event.entersRole === 'Centrale') state.autoCentralIds.add(enterId);  
        if (exitId === state.liberoId) state.liberoCentralId = null;  
        state.substitutionRows.push({  
          ...event,  
          beforeRally: state.rallyCount + 1,  
          scoreLovvey: state.scoreLovvey,  
          scoreOpponent: state.scoreOpponent,  
          slot  
        });  
        state.snapshots[event.id] = snapshot(state);  
        return;  
      }  
      if (event.type !== 'rally') return;  
      const before = snapshot(state);  
      const onCourt = POSITION_KEYS.map((key) => state.positions[key]).filter((id) => id != null);  
      state.rallyCount += 1;  
      const winner = event.winner === 'Lovvey' ? 'Lovvey' : 'Avversaria';  
      const lovveyWasReceiving = before.server === 'Avversaria';  
      const isLovveySideOut = winner === 'Lovvey' && lovveyWasReceiving;  
      if (winner === 'Lovvey') {  
        state.scoreLovvey += 1;  
        // Rotate exactly once only on a Lovvey side-out. Winning a rally while  
        // already serving never changes the six court positions.  
        if (isLovveySideOut) {  
          state.positions = rotateClockwise(state.positions);  
          state.rotation = state.rotation === 6 ? 1 : state.rotation + 1;  
        }  
        state.server = 'Lovvey';  
      } else {  
        state.scoreOpponent += 1;  
        // An opponent point never rotates Lovvey, regardless of who served.  
        state.server = 'Avversaria';  
      }  
      if (set.autoLibero && state.liberoId != null && state.autoCentralIds.size) {  
        reconcileAutoLibero(state, set, 'Rotazione automatica');  
      }  
      const after = snapshot(state);  
      state.rallyRows.push({  
        ...event,  
        rallyNo: state.rallyCount,  
        scoreLovvey: state.scoreLovvey,  
        scoreOpponent: state.scoreOpponent,  
        rotationBefore: before.rotation,  
        rotationAfter: after.rotation,  
        serverBefore: before.server,  
        serverAfter: after.server,  
        lovveySideOut: isLovveySideOut,  
        onCourt,  
        positionsBefore: before.positions,  
        positionsAfter: after.positions  
      });  
      state.snapshots[event.id] = after;  
    });  
    return state;  
  }  
  function reconcileAutoLibero(state, set, reason) {  
    const liberoId = state.liberoId;  
    if (liberoId == null) return;  
    let liberoSlot = POSITION_KEYS.find((key) => Number(state.positions[key]) === liberoId);  
    if (liberoSlot) {  
      const mustReturnCentral = ['P2', 'P3', 'P4'].includes(liberoSlot) ||  
        (liberoSlot === 'P1' && state.server === 'Lovvey');  
      if (mustReturnCentral && state.liberoCentralId != null) {  
        autoSwap(state, liberoSlot, liberoId, state.liberoCentralId, reason);  
        state.liberoCentralId = null;  
        liberoSlot = null;  
      }  
    }  
    if (liberoSlot) return;  
    const eligibleSlot = ['P5', 'P6', 'P1'].find((key) => {  
      const number = Number(state.positions[key]);  
      if (!state.autoCentralIds.has(number)) return false;  
      return key !== 'P1' || state.server === 'Avversaria';  
    });  
    if (!eligibleSlot) return;  
    const centralId = Number(state.positions[eligibleSlot]);  
    autoSwap(state, eligibleSlot, centralId, liberoId, reason);  
    state.liberoCentralId = centralId;  
  }  
  function autoSwap(state, slot, exits, enters, reason) {  
    state.positions[slot] = Number(enters);  
    state.substitutionRows.push({  
      id: `auto-${state.rallyCount}-${slot}-${exits}-${enters}`,  
      type: 'substitution',  
      exits: Number(exits),  
      enters: Number(enters),  
      slot,  
      changeType: 'Libero automatico',  
      automatic: true,  
      reason,  
      beforeRally: state.rallyCount + 1,  
      scoreLovvey: state.scoreLovvey,  
      scoreOpponent: state.scoreOpponent  
    });  
  }  
  function snapshot(state) {  
    return {  
      scoreLovvey: state.scoreLovvey,  
      scoreOpponent: state.scoreOpponent,  
      server: state.server,  
      rotation: state.rotation,  
      positions: deepClone(state.positions),  
      rallyCount: state.rallyCount  
    };  
  }  
  function validateLineup(initial, liberoId) {  
    const ids = POSITION_KEYS.map((key) => Number(initial[key])).filter((value) => Number.isFinite(value));  
    if (ids.length !== 6) return { ok: false, message: 'Seleziona tutte le posizioni da P1 a P6.' };  
    if (new Set(ids).size !== 6) return { ok: false, message: 'Ogni atleta può occupare una sola posizione.' };  
    if (liberoId != null && liberoId !== '' && ids.includes(Number(liberoId))) {  
      return { ok: false, message: 'Il libero non può essere anche nella formazione P1-P6.' };  
    }  
    return { ok: true };  
  }  
  function canFinishSet(scoreLovvey, scoreOpponent, setNumber) {  
    const target = Number(setNumber) === 5 ? 15 : 25;  
    return Math.max(scoreLovvey, scoreOpponent) >= target && Math.abs(scoreLovvey - scoreOpponent) >= 2;  
  }  
  function emptyPlayerStats(player) {  
    const row = {  
      number: Number(player.number),  
      name: player.name || '',  
      role: player.role || 'Altro',  
      ralliesPlayed: 0,  
      AP: 0, ACE: 0, BP: 0, MP: 0,  
      EA: 0, EB: 0, ED: 0, EM: 0, EP: 0, ER: 0, I: 0,  
      points: 0,  
      errors: 0,  
      pointsPer100: 0,  
      errorsPer100: 0,  
      balancePer100: 0  
    };  
    return row;  
  }  
  function computePlayerStats(match, roster) {  
    const rows = new Map();  
    (roster || []).forEach((player) => rows.set(Number(player.number), emptyPlayerStats(player)));  
    (match.sets || []).forEach((set) => {  
      const derived = deriveSetState(set);  
      derived.rallyRows.forEach((rally) => {  
        rally.onCourt.forEach((number) => {  
          if (!rows.has(Number(number))) rows.set(Number(number), emptyPlayerStats({ number, role: 'Altro' }));  
          rows.get(Number(number)).ralliesPlayed += 1;  
        });  
        if (rally.code && rally.athleteId != null) {  
          const number = Number(rally.athleteId);  
          if (!rows.has(number)) rows.set(number, emptyPlayerStats({ number, role: 'Altro' }));  
          const row = rows.get(number);  
           if (PLAYER_CODES.includes(rally.code)) row[rally.code] += 1;  
        }  
      });  
    });  
    rows.forEach((row) => {  
      row.points = [...POINT_CODES, ...LEGACY_POINT_CODES].reduce((sum, code) => sum + row[code], 0);  
      row.errors = ERROR_CODES.reduce((sum, code) => sum + row[code], 0);  
      const factor = row.ralliesPlayed ? 100 / row.ralliesPlayed : 0;  
      row.pointsPer100 = round2(row.points * factor);  
      row.errorsPer100 = round2(row.errors * factor);  
      row.balancePer100 = round2((row.points - row.errors) * factor);  
    });  
    return [...rows.values()].sort((a, b) => a.number - b.number);  
  }  
  function computeRoleStats(playerStats) {  
    const map = new Map();  
    (playerStats || []).forEach((player) => {  
      const role = player.role || 'Altro';  
      if (!map.has(role)) {  
        map.set(role, {  
          role,  
          athletes: 0,  
          ralliesPlayed: 0,  
          points: 0,  
          errors: 0,  
           AP: 0, ACE: 0, BP: 0, MP: 0,  
          EA: 0, EB: 0, ED: 0, EM: 0, EP: 0, ER: 0, I: 0,  
          pointsPer100: 0,  
          errorsPer100: 0,  
          balancePer100: 0  
        });  
      }  
      const row = map.get(role);  
      row.athletes += 1;  
      row.ralliesPlayed += player.ralliesPlayed;  
      PLAYER_CODES.forEach((code) => { row[code] += player[code]; });  
      row.points += player.points;  
      row.errors += player.errors;  
    });  
    map.forEach((row) => {  
      const factor = row.ralliesPlayed ? 100 / row.ralliesPlayed : 0;  
      row.pointsPer100 = round2(row.points * factor);  
      row.errorsPer100 = round2(row.errors * factor);  
      row.balancePer100 = round2((row.points - row.errors) * factor);  
    });  
    return [...map.values()].sort((a, b) => {  
      const ai = ROLE_ORDER.indexOf(a.role);  
      const bi = ROLE_ORDER.indexOf(b.role);  
      return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);  
    });  
  }  
  function matchSummary(match) {  
    let setsLovvey = 0;  
    let setsOpponent = 0;  
    let pointsLovvey = 0;  
    let pointsOpponent = 0;  
    let rallies = 0;  
    const setRows = [];  
    (match.sets || []).forEach((set) => {  
      const state = deriveSetState(set);  
      pointsLovvey += state.scoreLovvey;  
      pointsOpponent += state.scoreOpponent;  
      rallies += state.rallyCount;  
      if (set.closed) {  
        if (state.scoreLovvey > state.scoreOpponent) setsLovvey += 1;  
        else setsOpponent += 1;  
      }  
      setRows.push({ set: set.number, lovvey: state.scoreLovvey, opponent: state.scoreOpponent, rallies: state.rallyCount, closed: !!set.closed });  
    });  
    return { setsLovvey, setsOpponent, pointsLovvey, pointsOpponent, rallies, setRows };  
  }  
  function computeTeamCodes(match) {  
    const totals = {};  
    ALL_CODES.forEach((code) => { totals[code] = 0; });  
    (match.sets || []).forEach((set) => {  
      deriveSetState(set).rallyRows.forEach((rally) => {  
        if (ALL_CODES.includes(rally.code)) totals[rally.code] += 1;  
      });  
    });  
    return totals;  
  }  
  function round2(value) {  
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;  
  }  
  return {  
    POINT_CODES,  
    LEGACY_POINT_CODES,  
    TEAM_CODES,  
    ERROR_CODES,  
    PLAYER_CODES,  
    ALL_CODES,  
    CODE_LABELS,  
    POSITION_KEYS,  
    ROLE_ORDER,  
    uid,  
    deepClone,  
    rotateClockwise,  
    deriveSetState,  
    validateLineup,  
    canFinishSet,  
    computePlayerStats,  
    computeRoleStats,  
    computeTeamCodes,  
    matchSummary,  
    round2  
  };  
});
