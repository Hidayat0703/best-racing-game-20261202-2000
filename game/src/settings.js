export const VIEW = Object.freeze({ width: 1280, height: 800, header: 104, footer: 88 });
export const ROAD = Object.freeze({ width: 94, shoulder: 124, edge: 2 });
export const CARS = Object.freeze([
  { id: 'flare', name: 'FLARE / GT', line: 'LONG LEGS · LIGHT TAIL', shape: 'sprinter', color: '#f1ae57', stripe: '#fff0ca', cruise: 158, top: 226, grip: 0.79, drift: 1.05, blurb: 'Fast on the bridge. Give it room in the hairpin.' },
  { id: 'morrow', name: 'MORROW / R', line: 'EVEN HAND · ALL WEATHER', shape: 'tourer', color: '#50d3c2', stripe: '#e8fbdd', cruise: 149, top: 210, grip: 1, drift: 1, blurb: 'A calm, balanced line from the coast to the cut.' },
  { id: 'basalt', name: 'BASALT / X', line: 'SHORT GEAR · DEEP GRIP', shape: 'climber', color: '#de7383', stripe: '#ffe4cb', cruise: 137, top: 194, grip: 1.24, drift: 1.22, blurb: 'Slowest on the straight. Holds a corner like stone.' },
]);
export const RIVAL_ROSTER = Object.freeze([
  { name: 'CINDER', color: '#e96848', stripe: '#ffe3bd', shape: 'climber', pace: 147, lane: -18 },
  { name: 'TIDELINE', color: '#e4ce6f', stripe: '#293942', shape: 'sprinter', pace: 153, lane: 16 },
  { name: 'NORTH', color: '#8d9fea', stripe: '#f2e9d7', shape: 'tourer', pace: 143, lane: 9 },
  { name: 'MICA', color: '#d98ce0', stripe: '#fff0d9', shape: 'climber', pace: 150, lane: -11 },
  { name: 'PILOT', color: '#91c86a', stripe: '#183c3e', shape: 'sprinter', pace: 145, lane: 21 },
]);
export const COLORS = Object.freeze({
  ink: '#132127', ink2: '#1c3035', paper: '#f2e6c8', muted: '#9fb2a7', mint: '#69d9bb', coral: '#f27e63', gold: '#edbd70', sea: '#37747a', grass: '#75816a', road: '#303b3e', rock: '#887d68', white: '#fff9e9',
});
