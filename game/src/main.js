import { CIRCUIT, pointAt } from './circuit.js';
import { createControls } from './input.js';
import { createRenderer } from './render.js';
import { createWeekend, restartRace, startRace, updateRace } from './race.js';
import { createSound } from './sound.js';
import { CARS, VIEW } from './settings.js';

const canvas = document.getElementById('rally');
const liveText = document.getElementById('status');
const game = createWeekend();
const renderer = createRenderer(canvas);
const controls = createControls(canvas, renderer.toWorld);
const sound = createSound();
const frameStep = 1 / 60;
let lastFrame = performance.now(), accumulator = 0;
let wasDrifting = false, wasGravel = false, lastPhase = 'title';

function announce(message) { liveText.textContent = message; }
function chooseCar(index) {
  if (index < 0 || index >= CARS.length) return;
  game.selected = index;
  announce(`${CARS[index].name} selected. Press Enter when ready.`);
}
function begin() {
  sound.awaken();
  startRace(game);
  announce(`${CARS[game.selected].name} on the grid. Three lights. False start adds three seconds.`);
}
function handleInput(input) {
  if (input.choose >= 0 && game.screen === 'title') chooseCar(input.choose);
  if (input.click && game.screen === 'title') {
    const { x, y } = input.click;
    if (y >= 354 && y <= 516) chooseCar(Math.max(0, Math.min(2, Math.floor((x - 318) / 215))));
    else if (x >= 489 && x <= 791 && y >= 619 && y <= 661) begin();
  }
  if (input.restart && game.screen !== 'title') { sound.awaken(); restartRace(game); announce('New race. Lights are yours.'); return; }
  if (game.screen === 'title' && input.start) begin();
  else if (game.screen === 'race' && input.pause && game.race?.phase !== 'finish') {
    game.screen = 'paused'; game.pausedFrom = 'race'; announce('Paused. Press P or Escape to rejoin.');
  } else if (game.screen === 'paused' && (input.pause || input.start)) {
    game.screen = game.pausedFrom ?? 'race'; announce('Back on circuit.');
  } else if (game.screen === 'race' && game.race?.phase === 'finish' && input.start) begin();
}

function snapshot() {
  const race = game.race;
  if (!race) return { screen: game.screen, selected: CARS[game.selected].id, trackLength: CIRCUIT.length };
  const p = race.player, corner = pointAt(p.distance / CIRCUIT.length);
  return {
    screen: game.screen, phase: race.phase, countdown: Math.ceil(Math.max(0, race.countdown)),
    car: p.car.id, distance: p.distance, progress: p.distance / CIRCUIT.length,
    lap: Math.min(3, Math.floor(p.distance / CIRCUIT.length) + 1), position: game.race.result?.position ?? currentPosition(race),
    speed: Math.round(p.speed), lane: Math.round(p.lane), gravel: p.gravel, drifting: p.drifting,
    boost: Math.round(p.boost), slipstream: race.slipstream, curve: corner.curve,
    elapsed: race.elapsed, bestLap: race.bestLap, lastLap: race.lastLap,
    player: { x: Math.round(corner.x + corner.nx * p.lane), y: Math.round(corner.y + corner.ny * p.lane) },
    rivals: race.rivals.map(r => ({ name: r.name, distance: r.distance, progress: r.distance / CIRCUIT.length, lane: r.lane, color: r.color })),
    result: race.result,
  };
}
function currentPosition(race) {
  return [race.player, ...race.rivals].sort((a, b) => b.distance - a.distance).indexOf(race.player) + 1;
}
window.ashfallSnapshot = snapshot;

function frame(now) {
  requestAnimationFrame(frame);
  const input = controls.poll();
  handleInput(input);
  const elapsed = Math.min(0.12, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  if (game.screen === 'race') {
    accumulator += elapsed;
    while (accumulator >= frameStep) {
      const before = game.race.phase;
      updateRace(game, frameStep, input);
      accumulator -= frameStep;
      if (before !== game.race.phase && game.race.phase === 'drive') sound.cue('green');
      if (before !== game.race.phase && game.race.phase === 'finish') sound.cue('finish');
      if (game.race.player.drifting && !wasDrifting) sound.cue('drift');
      if (game.race.player.gravel && !wasGravel) sound.cue('scrape');
      wasDrifting = game.race.player.drifting; wasGravel = game.race.player.gravel;
    }
    sound.update(game.race.player.speed, game.race.player.drifting);
    if (game.race.phase === 'finish' && lastPhase !== 'finish') {
      const result = game.race.result;
      announce(`Finished ${result.position}${result.position === 1 ? 'st' : result.position === 2 ? 'nd' : result.position === 3 ? 'rd' : 'th'}. Total time ${result.time.toFixed(2)} seconds. Best lap ${result.bestLap.toFixed(2)} seconds.`);
    }
    lastPhase = game.race.phase;
  }
  renderer.draw(game);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.screen === 'race' && game.race?.phase === 'drive') {
    game.screen = 'paused'; game.pausedFrom = 'race'; announce('Paused while away. Press P to rejoin.');
  }
});
announce('Ashfall Circuit. Choose a car, then enter when ready.');
requestAnimationFrame(frame);
