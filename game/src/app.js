import { MatchAudio } from './audio.js';
import {
  ATMOSPHERES,
  CLUB_LIST,
  CUP_ROUNDS,
  FORMATION_LIST,
  FORMATIONS_MAP,
  STANCES,
  buildCrestSvg,
  createCupTournament,
} from './formations.js';
import { computeManOfTheMatch, createMatchState, resetPositionsForKickoff, stepMatch } from './engine.js';
import { InputController } from './input.js';
import { StadiumRenderer } from './renderer.js';
import { applyDeterministicShot } from './shots.js';

const canvas = document.getElementById('pitch-canvas');
const renderer = new StadiumRenderer(canvas);
const audio = new MatchAudio();

const dom = {
  tacticPill: document.getElementById('tactic-pill'),
  tacticLabel: document.getElementById('tactic-label'),
  cupRoundPill: document.getElementById('cup-round-pill'),
  crestHome: document.getElementById('crest-home'),
  crestAway: document.getElementById('crest-away'),
  nameHome: document.getElementById('name-home'),
  nameAway: document.getElementById('name-away'),
  tagHome: document.getElementById('tag-home'),
  tagAway: document.getElementById('tag-away'),
  homeScore: document.getElementById('score-home'),
  awayScore: document.getElementById('score-away'),
  clockText: document.getElementById('match-clock'),
  halfBadge: document.getElementById('half-badge'),
  momentumSparkbar: document.getElementById('momentum-sparkbar'),
  tickerText: document.getElementById('ticker-text'),
  shootoutPill: document.getElementById('shootout-pill'),
  soDotsHome: document.getElementById('so-dots-home'),
  soDotsAway: document.getElementById('so-dots-away'),
  soScore: document.getElementById('so-score'),
  playerName: document.getElementById('hud-player-name'),
  playerRole: document.getElementById('hud-player-role'),
  staminaFill: document.getElementById('stamina-fill'),
  powerFill: document.getElementById('power-fill'),
  possHomeBar: document.getElementById('poss-home-bar'),
  possAwayBar: document.getElementById('poss-away-bar'),
  muteBtn: document.getElementById('btn-mute'),
  pauseBtn: document.getElementById('btn-pause'),
  rematchBtn: document.getElementById('btn-rematch'),
  titleOverlay: document.getElementById('title-overlay'),
  setupCrestHome: document.getElementById('setup-crest-home'),
  setupCrestAway: document.getElementById('setup-crest-away'),
  setupNameHome: document.getElementById('setup-name-home'),
  setupNameAway: document.getElementById('setup-name-away'),
  setupStyleHome: document.getElementById('setup-style-home'),
  setupStyleAway: document.getElementById('setup-style-away'),
  modePills: document.getElementById('mode-pills'),
  atmospherePills: document.getElementById('atmosphere-pills'),
  formationPills: document.getElementById('formation-pills'),
  durationPills: document.getElementById('duration-pills'),
  difficultyPills: document.getElementById('difficulty-pills'),
  startBtn: document.getElementById('btn-start'),
  goalOverlay: document.getElementById('goal-overlay'),
  goalTeam: document.getElementById('goal-team'),
  goalScorer: document.getElementById('goal-scorer'),
  goalTag: document.getElementById('goal-tag'),
  pauseOverlay: document.getElementById('pause-overlay'),
  resumeBtn: document.getElementById('btn-resume'),
  pauseRematchBtn: document.getElementById('btn-pause-rematch'),
  fulltimeOverlay: document.getElementById('fulltime-overlay'),
  ftResultBadge: document.getElementById('ft-result-badge'),
  ftHeading: document.getElementById('ft-heading'),
  ftHomeName: document.getElementById('ft-home-name'),
  ftAwayName: document.getElementById('ft-away-name'),
  ftHomeScore: document.getElementById('ft-home-score'),
  ftAwayScore: document.getElementById('ft-away-score'),
  ftCupBracket: document.getElementById('ft-cup-bracket'),
  ftMotmName: document.getElementById('ft-motm-name'),
  ftMotmRating: document.getElementById('ft-motm-rating'),
  ftStatsRows: document.getElementById('ft-stats-rows'),
  ftScorers: document.getElementById('ft-scorers'),
  nextRoundBtn: document.getElementById('btn-next-round'),
  playAgainBtn: document.getElementById('btn-play-again'),
  changeClubBtn: document.getElementById('btn-change-club'),
};

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number(params.get('seed')) || 7;

const matchConfig = {
  seed: seedParam,
  homeClubIdx: 0,
  awayClubIdx: 1,
  formationId: 'diamond',
  durationSec: 120,
  difficulty: 'pro',
  mode: 'quick',
  atmosphere: 'twilight',
};

function currentOptions(tournamentOverride = null) {
  const homeClub = CLUB_LIST[matchConfig.homeClubIdx];
  const awayClub = CLUB_LIST[matchConfig.awayClubIdx];
  return {
    seed: matchConfig.seed,
    homeClubId: homeClub.id,
    awayClubId: awayClub.id,
    formationId: matchConfig.formationId,
    durationSec: matchConfig.durationSec,
    difficulty: matchConfig.difficulty,
    atmosphere: matchConfig.atmosphere,
    tournament: tournamentOverride,
  };
}

let state = createMatchState(currentOptions());

function syncHeaderClubs() {
  const home = state.clubs.home;
  const away = state.clubs.away;
  dom.crestHome.innerHTML = buildCrestSvg(home, 28);
  dom.crestAway.innerHTML = buildCrestSvg(away, 28);
  dom.nameHome.textContent = home.name;
  dom.nameAway.textContent = away.name;
  dom.tagHome.textContent = home.short;
  dom.tagAway.textContent = away.short;
  dom.ftHomeName.textContent = home.name;
  dom.ftAwayName.textContent = away.name;
}

function renderSetupUi() {
  const home = CLUB_LIST[matchConfig.homeClubIdx];
  const away = CLUB_LIST[matchConfig.awayClubIdx];
  dom.setupCrestHome.innerHTML = buildCrestSvg(home, 34);
  dom.setupCrestAway.innerHTML = buildCrestSvg(away, 34);
  dom.setupNameHome.textContent = home.name;
  dom.setupNameAway.textContent = away.name;
  dom.setupStyleHome.textContent = `${home.styleTag} • You`;
  dom.setupStyleAway.textContent = `${away.styleTag} • AI`;

  syncHeaderClubs();

  for (const btn of dom.modePills.querySelectorAll('.opt-pill')) {
    btn.classList.toggle('active', btn.dataset.mode === matchConfig.mode);
  }
  for (const btn of dom.atmospherePills.querySelectorAll('.opt-pill')) {
    btn.classList.toggle('active', btn.dataset.atmo === matchConfig.atmosphere);
  }
  for (const btn of dom.formationPills.querySelectorAll('.opt-pill')) {
    btn.classList.toggle('active', btn.dataset.form === matchConfig.formationId);
  }
  for (const btn of dom.durationPills.querySelectorAll('.opt-pill')) {
    btn.classList.toggle('active', Number(btn.dataset.dur) === matchConfig.durationSec);
  }
  for (const btn of dom.difficultyPills.querySelectorAll('.opt-pill')) {
    btn.classList.toggle('active', btn.dataset.diff === matchConfig.difficulty);
  }
}

dom.formationPills.innerHTML = FORMATION_LIST.map(
  (f) => `<button type="button" class="opt-pill" data-form="${f.id}">${f.label}</button>`,
).join('');

dom.formationPills.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-form]');
  if (!btn) return;
  matchConfig.formationId = btn.dataset.form;
  state = createMatchState(currentOptions());
  renderSetupUi();
});

dom.modePills.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-mode]');
  if (!btn) return;
  matchConfig.mode = btn.dataset.mode;
  renderSetupUi();
});

dom.atmospherePills.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-atmo]');
  if (!btn) return;
  matchConfig.atmosphere = btn.dataset.atmo;
  state = createMatchState(currentOptions());
  renderSetupUi();
});

document.getElementById('btn-prev-home').addEventListener('click', () => {
  matchConfig.homeClubIdx = (matchConfig.homeClubIdx - 1 + CLUB_LIST.length) % CLUB_LIST.length;
  if (matchConfig.homeClubIdx === matchConfig.awayClubIdx) {
    matchConfig.homeClubIdx = (matchConfig.homeClubIdx - 1 + CLUB_LIST.length) % CLUB_LIST.length;
  }
  state = createMatchState(currentOptions());
  renderSetupUi();
});
document.getElementById('btn-next-home').addEventListener('click', () => {
  matchConfig.homeClubIdx = (matchConfig.homeClubIdx + 1) % CLUB_LIST.length;
  if (matchConfig.homeClubIdx === matchConfig.awayClubIdx) {
    matchConfig.homeClubIdx = (matchConfig.homeClubIdx + 1) % CLUB_LIST.length;
  }
  state = createMatchState(currentOptions());
  renderSetupUi();
});
document.getElementById('btn-prev-away').addEventListener('click', () => {
  matchConfig.awayClubIdx = (matchConfig.awayClubIdx - 1 + CLUB_LIST.length) % CLUB_LIST.length;
  if (matchConfig.awayClubIdx === matchConfig.homeClubIdx) {
    matchConfig.awayClubIdx = (matchConfig.awayClubIdx - 1 + CLUB_LIST.length) % CLUB_LIST.length;
  }
  state = createMatchState(currentOptions());
  renderSetupUi();
});
document.getElementById('btn-next-away').addEventListener('click', () => {
  matchConfig.awayClubIdx = (matchConfig.awayClubIdx + 1) % CLUB_LIST.length;
  if (matchConfig.awayClubIdx === matchConfig.homeClubIdx) {
    matchConfig.awayClubIdx = (matchConfig.awayClubIdx + 1) % CLUB_LIST.length;
  }
  state = createMatchState(currentOptions());
  renderSetupUi();
});

dom.durationPills.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-dur]');
  if (!btn) return;
  matchConfig.durationSec = Number(btn.dataset.dur);
  state = createMatchState(currentOptions());
  renderSetupUi();
});

dom.difficultyPills.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-diff]');
  if (!btn) return;
  matchConfig.difficulty = btn.dataset.diff;
  state = createMatchState(currentOptions());
  renderSetupUi();
});

function launchRound(tournamentObj) {
  audio.unlock();
  lastFtKey = '';
  const opts = currentOptions(tournamentObj);
  if (tournamentObj) {
    opts.awayClubId = tournamentObj.opponents[tournamentObj.roundIndex];
    if (tournamentObj.roundIndex === 2) opts.atmosphere = 'sunset';
  }
  state = createMatchState(opts);
  resetPositionsForKickoff(state, 'home');
  state.phase = 'kickoff';
  state.phaseTimer = 0.65;
  const roundLabel = tournamentObj ? `${CUP_ROUNDS[tournamentObj.roundIndex].label} — ` : '';
  state.ticker = `${roundLabel}${state.clubs.home.name} VS ${state.clubs.away.name} UNDERWAY!`;
  syncHeaderClubs();
  audio.playWhistle(false);
}

function startMatch() {
  const home = CLUB_LIST[matchConfig.homeClubIdx];
  const away = CLUB_LIST[matchConfig.awayClubIdx];
  const cup = matchConfig.mode === 'cup' ? createCupTournament(home.id, away.id, state.rng) : null;
  launchRound(cup);
}

function advanceCupMatch() {
  if (!state.tournament || state.tournament.roundIndex >= 2) return;
  const nextTourney = {
    ...state.tournament,
    roundIndex: state.tournament.roundIndex + 1,
  };
  launchRound(nextTourney);
}

function openSetupScreen() {
  state = createMatchState(currentOptions());
  state.phase = 'title';
  renderSetupUi();
}

function togglePause() {
  if (state.phase === 'playing' || state.phase === 'kickoff' || state.phase === 'restart') {
    state.prevPhase = state.phase;
    state.phase = 'paused';
  } else if (state.phase === 'paused') {
    state.phase = state.prevPhase || 'playing';
  }
}

function toggleMute() {
  const muted = audio.toggleMute();
  dom.muteBtn.textContent = muted ? 'Sound: Off' : 'Sound: On';
}

const input = new InputController(canvas, {
  onInteract: () => audio.unlock(),
  onPauseToggle: togglePause,
  onRematch: startMatch,
  onMuteToggle: toggleMute,
});

dom.tacticPill.addEventListener('click', () => {
  if (state.phase === 'playing') input.tJustPressed = true;
});

const isFrozenShot = applyDeterministicShot(state, input, shotParam);
renderSetupUi();
syncHeaderClubs();

dom.startBtn.addEventListener('click', startMatch);
dom.nextRoundBtn.addEventListener('click', advanceCupMatch);
dom.playAgainBtn.addEventListener('click', startMatch);
dom.changeClubBtn.addEventListener('click', openSetupScreen);
dom.rematchBtn.addEventListener('click', startMatch);
dom.pauseRematchBtn.addEventListener('click', startMatch);
dom.resumeBtn.addEventListener('click', togglePause);
dom.pauseBtn.addEventListener('click', togglePause);
dom.muteBtn.addEventListener('click', toggleMute);

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function buildStatRowHtml(label, homeDisplay, awayDisplay, homeNum = Number(homeDisplay), awayNum = Number(awayDisplay)) {
  const total = Math.max(0.01, homeNum + awayNum);
  const homePct = Math.round((homeNum / total) * 100);
  return `
    <div class="stat-row">
      <span class="stat-val home">${homeDisplay}</span>
      <div class="stat-center">
        <span class="stat-label">${label}</span>
        <div class="stat-bar-track">
          <div class="stat-bar-home" style="width:${homePct}%"></div>
        </div>
      </div>
      <span class="stat-val away">${awayDisplay}</span>
    </div>
  `;
}

let lastFtKey = '';
let lastMomKey = '';

function syncHud() {
  dom.homeScore.textContent = String(state.score.home);
  dom.awayScore.textContent = String(state.score.away);
  dom.clockText.textContent = formatClock(state.clock);

  const formLabel = (FORMATIONS_MAP[state.formations.home] ?? FORMATIONS_MAP.diamond).label;
  const stanceLabel = (STANCES[state.stance] ?? STANCES.balanced).label;
  dom.tacticLabel.textContent = `${formLabel} · ${stanceLabel}`;

  if (state.tournament) {
    const r = CUP_ROUNDS[state.tournament.roundIndex];
    const atmoShort = (ATMOSPHERES[state.atmosphere] ?? ATMOSPHERES.twilight).short;
    dom.cupRoundPill.textContent = `STRIKER CUP · ${r.label} · ${atmoShort}`;
    dom.cupRoundPill.classList.remove('hidden');
  } else {
    dom.cupRoundPill.classList.add('hidden');
  }

  if (state.phase === 'fulltime') dom.halfBadge.textContent = state.shootoutWinner ? 'PENALTIES' : 'FULL TIME';
  else if (state.phase === 'shootout') dom.halfBadge.textContent = 'PENALTIES';
  else if (state.phase === 'title') dom.halfBadge.textContent = 'PRE-MATCH';
  else if (state.phase === 'paused') dom.halfBadge.textContent = 'PAUSED';
  else if (state.inStoppage) dom.halfBadge.textContent = '+STOPPAGE';
  else dom.halfBadge.textContent = state.clock > state.durationSec * 0.5 ? '1ST HALF' : '2ND HALF';

  dom.tickerText.textContent = state.ticker;

  const momKey = state.momentumHistory.map((v) => v.toFixed(1)).join(',');
  if (momKey !== lastMomKey) {
    lastMomKey = momKey;
    dom.momentumSparkbar.innerHTML = state.momentumHistory
      .map((val) => {
        const cls = val > 0.12 ? 'home' : val < -0.12 ? 'away' : 'even';
        const h = Math.max(2, Math.round(2 + Math.abs(val) * 9));
        return `<span class="mom-bar ${cls}" style="height:${h}px"></span>`;
      })
      .join('');
  }

  const active = state.players.find((p) => p.id === state.controlledId);
  if (active) {
    dom.playerName.textContent = `#${active.num} ${active.name.toUpperCase()}`;
    dom.playerRole.textContent = active.role;
    dom.staminaFill.style.width = `${Math.round(active.stamina)}%`;
    dom.staminaFill.classList.toggle('low', active.stamina < 25);
  }
  const meterVal = state.charging ? state.shotCharge : (state.lastShotPower ?? 0);
  dom.powerFill.style.width = `${Math.round(meterVal * 100)}%`;

  const totalPoss = state.stats.home.possessionTicks + state.stats.away.possessionTicks;
  const homePossPct = totalPoss > 0 ? Math.round((state.stats.home.possessionTicks / totalPoss) * 100) : 50;
  dom.possHomeBar.style.width = `${homePossPct}%`;
  dom.possAwayBar.style.width = `${100 - homePossPct}%`;

  dom.shootoutPill.classList.toggle('hidden', state.phase !== 'shootout');
  if (state.phase === 'shootout' && state.shootout) {
    const so = state.shootout;
    const renderDots = (arr) =>
      Array.from({ length: Math.max(5, arr.length) }, (_, i) => `<span class="so-dot ${arr[i] ?? ''}"></span>`).join('');
    dom.soDotsHome.innerHTML = renderDots(so.kicks.home);
    dom.soDotsAway.innerHTML = renderDots(so.kicks.away);
    dom.soScore.textContent = `${so.score.home} - ${so.score.away}`;
  }

  dom.titleOverlay.classList.toggle('hidden', state.phase !== 'title');
  dom.pauseOverlay.classList.toggle('hidden', state.phase !== 'paused');
  dom.goalOverlay.classList.toggle('hidden', state.phase !== 'goal');
  dom.fulltimeOverlay.classList.toggle('hidden', state.phase !== 'fulltime');

  if (state.phase === 'goal' && state.lastGoal) {
    const club = state.clubs[state.lastGoal.team];
    dom.goalTeam.textContent = club.name;
    dom.goalOverlay.dataset.team = state.lastGoal.team;
    dom.goalScorer.textContent = `#${state.lastGoal.scorerNum} ${state.lastGoal.scorerName} • ${state.lastGoal.minute}`;
    dom.goalTag.textContent = state.lastGoal.tag ?? 'CLINICAL FINISH';
  }

  if (state.phase === 'fulltime') {
    const ftKey = `${state.score.home}-${state.score.away}-${state.goalEvents.length}-${state.shootoutWinner ?? ''}-${state.tournament?.roundIndex ?? ''}`;
    if (ftKey !== lastFtKey) {
      lastFtKey = ftKey;
      dom.ftHomeScore.textContent = String(state.score.home);
      dom.ftAwayScore.textContent = String(state.score.away);
      const winner = state.shootoutWinner ?? (state.score.home > state.score.away ? 'home' : state.score.away > state.score.home ? 'away' : null);

      if (state.tournament) {
        const t = state.tournament;
        const roundName = CUP_ROUNDS[t.roundIndex].short;
        const alreadyRecorded = t.history.some((h) => h.round === roundName);
        if (!alreadyRecorded) {
          t.history.push({
            round: roundName,
            opponent: state.clubs.away.short,
            homeScore: state.score.home,
            awayScore: state.score.away,
            won: winner === 'home',
          });
        }
        t.champion = winner === 'home' && t.roundIndex === 2;
        dom.ftHeading.textContent = t.champion ? 'STRIKER CUP CHAMPIONS' : 'FULL TIME';
        dom.ftCupBracket.classList.remove('hidden');
        dom.ftCupBracket.innerHTML = CUP_ROUNDS.map((r, idx) => {
          const rec = t.history[idx];
          if (!rec) return `<span class="bracket-node">${r.short}: PENDING</span>`;
          const cls = t.champion && idx === 2 ? 'champ' : rec.won ? 'won' : '';
          return `<span class="bracket-node ${cls}">${r.short}: ${rec.won ? 'W' : 'L'} ${rec.homeScore}-${rec.awayScore} vs ${rec.opponent}</span>`;
        }).join('');
        dom.nextRoundBtn.classList.toggle('hidden', !(winner === 'home' && t.roundIndex < 2));
      } else {
        dom.ftHeading.textContent = 'FULL TIME';
        dom.ftCupBracket.classList.add('hidden');
        dom.nextRoundBtn.classList.add('hidden');
      }

      if (winner) {
        const penNote = state.shootoutWinner ? ` (${state.shootout.score.home}-${state.shootout.score.away} PENS)` : '';
        dom.ftResultBadge.textContent = state.tournament?.champion
          ? `${state.clubs.home.name} CUP TROPHY${penNote}`
          : `${state.clubs[winner].name} VICTORY${penNote}`;
        dom.ftResultBadge.dataset.outcome = winner === 'home' ? 'win' : 'loss';
      } else {
        dom.ftResultBadge.textContent = 'HONORS EVEN • DRAW';
        dom.ftResultBadge.dataset.outcome = 'draw';
      }

      const motm = computeManOfTheMatch(state);
      dom.ftMotmName.textContent = `#${motm.player.num} ${motm.player.name.toUpperCase()} (${motm.club.name})`;
      dom.ftMotmRating.textContent = motm.rating;

      const h = state.stats.home;
      const a = state.stats.away;
      dom.ftStatsRows.innerHTML = [
        buildStatRowHtml('EXPECTED GOALS (xG)', h.xg.toFixed(2), a.xg.toFixed(2), h.xg, a.xg),
        buildStatRowHtml('POSSESSION', `${homePossPct}%`, `${100 - homePossPct}%`, homePossPct, 100 - homePossPct),
        buildStatRowHtml('SHOTS (ON TARGET)', `${h.shots} (${h.onTarget})`, `${a.shots} (${a.onTarget})`, h.shots, a.shots),
        buildStatRowHtml('PASSES', h.passes, a.passes),
        buildStatRowHtml('TACKLES', h.tackles, a.tackles),
        buildStatRowHtml('SAVES', h.saves, a.saves),
      ].join('');

      dom.ftScorers.innerHTML = state.goalEvents.length > 0
        ? state.goalEvents.map((g) => `<span class="scorer-chip ${g.team}">${state.clubs[g.team].short} • ${g.scorerName} ${g.minute}</span>`).join('')
        : '<span class="scorer-chip">0 - 0 Tactical Deadlock</span>';
    }
  }
}

let lastTs = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;

  if (!isFrozenShot) {
    const sampled = input.sampleAndConsume();
    stepMatch(state, sampled, dt);
    input.camera = state.camera;
    audio.handleEvents(state.events);
  } else {
    renderer.time += dt * 0.35;
  }

  renderer.render(state, input, isFrozenShot ? 0 : dt);
  syncHud();
  requestAnimationFrame(frame);
}

syncHud();
renderer.render(state, input, 0);
requestAnimationFrame(frame);
