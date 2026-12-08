import { MatchAudio } from './audio.js';
import { TEAMS } from './constants.js';
import { createMatchState, resetPositionsForKickoff, stepMatch } from './engine.js';
import { InputController } from './input.js';
import { StadiumRenderer } from './renderer.js';
import { applyDeterministicShot } from './shots.js';

const canvas = document.getElementById('pitch-canvas');
const renderer = new StadiumRenderer(canvas);
const audio = new MatchAudio();

const dom = {
  homeScore: document.getElementById('score-home'),
  awayScore: document.getElementById('score-away'),
  clockText: document.getElementById('match-clock'),
  halfBadge: document.getElementById('half-badge'),
  tickerText: document.getElementById('ticker-text'),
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
  startBtn: document.getElementById('btn-start'),
  goalOverlay: document.getElementById('goal-overlay'),
  goalTeam: document.getElementById('goal-team'),
  goalScorer: document.getElementById('goal-scorer'),
  pauseOverlay: document.getElementById('pause-overlay'),
  resumeBtn: document.getElementById('btn-resume'),
  pauseRematchBtn: document.getElementById('btn-pause-rematch'),
  fulltimeOverlay: document.getElementById('fulltime-overlay'),
  ftResultBadge: document.getElementById('ft-result-badge'),
  ftHomeScore: document.getElementById('ft-home-score'),
  ftAwayScore: document.getElementById('ft-away-score'),
  ftStatsRows: document.getElementById('ft-stats-rows'),
  ftScorers: document.getElementById('ft-scorers'),
  playAgainBtn: document.getElementById('btn-play-again'),
};

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number(params.get('seed')) || 7;

let state = createMatchState(seedParam);

function startMatch() {
  audio.unlock();
  const seed = state.seed;
  state = createMatchState(seed);
  resetPositionsForKickoff(state, 'home');
  state.phase = 'kickoff';
  state.phaseTimer = 0.65;
  state.ticker = 'KICKOFF — SAKURA UNITED ATTACKING RIGHT';
  audio.playWhistle(false);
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

const isFrozenShot = applyDeterministicShot(state, input, shotParam);

dom.startBtn.addEventListener('click', startMatch);
dom.playAgainBtn.addEventListener('click', startMatch);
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

function buildStatRowHtml(label, homeVal, awayVal, suffix = '') {
  const total = Math.max(1, homeVal + awayVal);
  const homePct = Math.round((homeVal / total) * 100);
  return `
    <div class="stat-row">
      <span class="stat-val home">${homeVal}${suffix}</span>
      <div class="stat-center">
        <span class="stat-label">${label}</span>
        <div class="stat-bar-track">
          <div class="stat-bar-home" style="width:${homePct}%"></div>
        </div>
      </div>
      <span class="stat-val away">${awayVal}${suffix}</span>
    </div>
  `;
}

let lastFtKey = '';

function syncHud() {
  dom.homeScore.textContent = String(state.score.home);
  dom.awayScore.textContent = String(state.score.away);
  dom.clockText.textContent = formatClock(state.clock);

  if (state.phase === 'fulltime') dom.halfBadge.textContent = 'FULL TIME';
  else if (state.phase === 'title') dom.halfBadge.textContent = 'PRE-MATCH';
  else if (state.phase === 'paused') dom.halfBadge.textContent = 'PAUSED';
  else dom.halfBadge.textContent = state.clock > 60 ? '1ST HALF' : '2ND HALF';

  dom.tickerText.textContent = state.ticker;

  const active = state.players.find((p) => p.id === state.controlledId);
  if (active) {
    dom.playerName.textContent = `#${active.num} ${active.name.toUpperCase()}`;
    dom.playerRole.textContent = active.role;
    dom.staminaFill.style.width = `${Math.round(active.stamina)}%`;
    dom.staminaFill.classList.toggle('low', active.stamina < 25);
  }
  dom.powerFill.style.width = `${Math.round((state.charging ? state.shotCharge : 0) * 100)}%`;

  const totalPoss = state.stats.home.possessionTicks + state.stats.away.possessionTicks;
  const homePossPct = totalPoss > 0 ? Math.round((state.stats.home.possessionTicks / totalPoss) * 100) : 50;
  dom.possHomeBar.style.width = `${homePossPct}%`;
  dom.possAwayBar.style.width = `${100 - homePossPct}%`;

  dom.titleOverlay.classList.toggle('hidden', state.phase !== 'title');
  dom.pauseOverlay.classList.toggle('hidden', state.phase !== 'paused');
  dom.goalOverlay.classList.toggle('hidden', state.phase !== 'goal');
  dom.fulltimeOverlay.classList.toggle('hidden', state.phase !== 'fulltime');

  if (state.phase === 'goal' && state.lastGoal) {
    const team = TEAMS[state.lastGoal.team];
    dom.goalTeam.textContent = team.name;
    dom.goalOverlay.dataset.team = state.lastGoal.team;
    dom.goalScorer.textContent = `#${state.lastGoal.scorerNum} ${state.lastGoal.scorerName} • ${state.lastGoal.minute}`;
  }

  if (state.phase === 'fulltime') {
    const ftKey = `${state.score.home}-${state.score.away}-${state.goalEvents.length}`;
    if (ftKey !== lastFtKey) {
      lastFtKey = ftKey;
      dom.ftHomeScore.textContent = String(state.score.home);
      dom.ftAwayScore.textContent = String(state.score.away);
      if (state.score.home > state.score.away) {
        dom.ftResultBadge.textContent = 'SAKURA UNITED VICTORY';
        dom.ftResultBadge.dataset.outcome = 'win';
      } else if (state.score.home < state.score.away) {
        dom.ftResultBadge.textContent = 'COBALT ATHLETIC VICTORY';
        dom.ftResultBadge.dataset.outcome = 'loss';
      } else {
        dom.ftResultBadge.textContent = 'HONORS EVEN • DRAW';
        dom.ftResultBadge.dataset.outcome = 'draw';
      }

      const h = state.stats.home;
      const a = state.stats.away;
      dom.ftStatsRows.innerHTML = [
        buildStatRowHtml('POSSESSION', homePossPct, 100 - homePossPct, '%'),
        buildStatRowHtml('SHOTS', h.shots, a.shots),
        buildStatRowHtml('ON TARGET', h.onTarget, a.onTarget),
        buildStatRowHtml('PASSES', h.passes, a.passes),
        buildStatRowHtml('TACKLES', h.tackles, a.tackles),
        buildStatRowHtml('SAVES', h.saves, a.saves),
      ].join('');

      dom.ftScorers.innerHTML = state.goalEvents.length > 0
        ? state.goalEvents.map((g) => `<span class="scorer-chip ${g.team}">${TEAMS[g.team].short} • ${g.scorerName} ${g.minute}</span>`).join('')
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
    audio.handleEvents(state.events);
  } else {
    // Keep subtle petal & crowd idle drift paused/clean on shot frames, or animate gently without altering physics
    renderer.time += dt * 0.35;
  }

  renderer.render(state, input, isFrozenShot ? 0 : dt);
  syncHud();
  requestAnimationFrame(frame);
}

syncHud();
renderer.render(state, input, 0);
requestAnimationFrame(frame);
