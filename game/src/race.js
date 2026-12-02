import { CARS, RIVAL_ROSTER } from './settings.js';
import { CIRCUIT, pointAt } from './circuit.js';

export function createWeekend() {
  return { screen: 'title', selected: 1, race: null, pausedFrom: null, flash: '', flashTime: 0 };
}

export function startRace(game) {
  const playerCar = CARS[game.selected];
  game.race = {
    phase: 'grid', countdown: 3, penalty: 0, falseStart: false, goGlow: 0,
    elapsed: 0, lapStartedAt: 0, lap: 1, bestLap: Infinity, lastLap: 0,
    player: { distance: 0, lane: 0, speed: 0, boost: 34, drifting: false, gravel: false, sparks: 0, car: playerCar },
    rivals: RIVAL_ROSTER.map((rival, i) => ({ ...rival, distance: [180, -110, -320, -590, -850][i], speed: rival.pace, lane: rival.lane, rank: i + 1 })),
    result: null, slipstream: false, driftScore: 0,
  };
  game.screen = 'race'; game.pausedFrom = null; game.flash = '3'; game.flashTime = 0.8;
}

export function restartRace(game) { startRace(game); }

export function updateRace(game, dt, input) {
  const race = game.race;
  if (!race) return;
  if (game.flashTime > 0) game.flashTime = Math.max(0, game.flashTime - dt);
  if (race.phase === 'grid') {
    if (input.boost) race.falseStart = true;
    race.countdown -= dt;
    if (race.countdown <= 0) {
      if (race.falseStart && race.penalty === 0) {
        race.penalty = 3; game.flash = 'FALSE START  ·  +3.0 SEC'; game.flashTime = 1.8;
      } else if (race.penalty > 0) {
        race.penalty -= dt;
        if (race.penalty <= 0) greenFlag(game);
      } else greenFlag(game);
    } else {
      const light = String(Math.max(1, Math.ceil(race.countdown)));
      if (game.flash !== light) { game.flash = light; game.flashTime = 1; }
    }
    return;
  }
  if (race.phase !== 'drive') return;
  race.elapsed += dt;
  const player = race.player;
  const place = pointAt(player.distance / CIRCUIT.length);
  const bend = Math.abs(place.curve);
  const safe = Math.max(102, Math.min(224, 235 - bend * 5200));
  const car = player.car;
  let target = car.cruise;
  if (input.brake) target = Math.max(62, target - 104);
  if (input.boost && player.boost > 0) target = car.top;
  const gripResponse = input.brake ? 5.4 : 2.1;
  player.speed += (target - player.speed) * Math.min(1, gripResponse * dt);
  if (input.boost && player.boost > 0) player.boost = Math.max(0, player.boost - 30 * dt);
  const rivals = race.rivals;
  race.slipstream = rivals.some(r => r.distance > player.distance && r.distance - player.distance < 175 && Math.abs(r.lane - player.lane) < 46);
  if (race.slipstream) player.speed = Math.min(car.top + 8, player.speed + 17 * dt);
  player.drifting = Boolean(input.drift && player.speed > 78 && bend > 0.0025);
  if (player.drifting) {
    player.boost = Math.min(100, player.boost + (12 + bend * 220) * car.drift * dt);
    race.driftScore += dt;
  }
  const turn = input.steer;
  if (turn) player.lane += turn * 100 * dt;
  else player.lane *= Math.max(0, 1 - 0.7 * dt);
  if (player.drifting) player.lane += (turn || Math.sign(place.curve)) * 13 * dt;
  const overspeed = Math.max(0, player.speed - safe);
  if (overspeed > 3 && bend > 0.004 && !input.brake && !player.drifting) {
    player.lane += Math.sign(place.curve) * Math.min(28, overspeed * 0.16) * dt;
    player.speed = Math.max(safe, player.speed - overspeed * 0.48 * dt);
  }
  player.lane = Math.max(-65, Math.min(65, player.lane));
  player.gravel = Math.abs(player.lane) > 43;
  if (player.gravel) {
    player.speed = Math.max(72, player.speed - 19 * dt);
    player.sparks = Math.min(1, player.sparks + dt * 3);
  } else player.sparks = Math.max(0, player.sparks - dt * 2.5);

  const velocity = Math.max(42, player.speed) * 0.84;
  const beforeLap = Math.floor(player.distance / CIRCUIT.length);
  player.distance += velocity * dt;
  const afterLap = Math.floor(player.distance / CIRCUIT.length);
  if (afterLap > beforeLap) {
    race.lastLap = race.elapsed - race.lapStartedAt;
    race.bestLap = Math.min(race.bestLap, race.lastLap);
    race.lapStartedAt = race.elapsed;
    race.lap = afterLap + 1;
    game.flash = afterLap >= 3 ? 'CHEQUERED' : `LAP ${race.lap}  ·  ${formatTime(race.lastLap)}`;
    game.flashTime = 1.7;
  }

  for (const rival of rivals) {
    const gap = player.distance - rival.distance;
    const catchUp = Math.max(-18, Math.min(20, gap * 0.035));
    const targetSpeed = Math.max(116, Math.min(180, rival.pace + catchUp));
    rival.speed += (targetSpeed - rival.speed) * Math.min(1, dt * 0.75);
    rival.distance += rival.speed * 0.84 * dt;
    const laneWave = Math.sin(rival.distance / 190 + rival.rank) * 7;
    rival.lane += (rival.lane + laneWave - rival.lane) * dt * 0.7;
  }
  if (player.distance >= CIRCUIT.length * 3) {
    race.phase = 'finish';
    race.player.distance = CIRCUIT.length * 3;
    const ordered = [player, ...rivals].sort((a, b) => b.distance - a.distance);
    race.result = { position: ordered.indexOf(player) + 1, time: race.elapsed + (race.falseStart ? 3 : 0), bestLap: race.bestLap, lastLap: race.lastLap };
    game.flash = 'FINISH'; game.flashTime = 4;
  }
}

function greenFlag(game) {
  game.race.phase = 'drive';
  game.race.player.speed = 132;
  game.flash = 'GO!'; game.flashTime = 1.4;
  game.race.lapStartedAt = game.race.elapsed;
}

export function racePosition(race) {
  if (!race) return 1;
  return [race.player, ...race.rivals].sort((a, b) => b.distance - a.distance).indexOf(race.player) + 1;
}

export function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '--:--.--';
  const minutes = Math.floor(seconds / 60), whole = Math.floor(seconds % 60), centis = Math.floor((seconds % 1) * 100);
  return `${String(minutes).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

export function driveDescription(race) {
  if (!race) return '';
  if (race.phase === 'grid') return race.penalty > 0 ? 'FALSE START · HOLD THE LINE' : 'LIGHTS OUT IN A MOMENT';
  if (race.phase === 'finish') return 'THE COAST HAS A NEW STORY';
  if (race.slipstream) return 'SLIPSTREAM · +17 KM/H';
  if (race.player.gravel) return 'GRAVEL · EASE BACK TO THE ROAD';
  if (race.player.drifting) return 'CONTROLLED SLIDE · BOOST BUILDING';
  const curve = Math.abs(pointAt(race.player.distance / CIRCUIT.length).curve);
  return curve > 0.012 ? 'HAIRPIN AHEAD · BRAKE BEFORE TURN-IN' : 'AUTO-CRUISE · PICK YOUR LINE';
}
