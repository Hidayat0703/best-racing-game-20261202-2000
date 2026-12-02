import { ROAD, VIEW } from './settings.js';

// Hand-drawn control points trace an original coastal loop: west hairpin, twin S bends,
// harbor hairpin, bridge straight and a narrow tunnel cut back to the start.
const KNOTS = [
  [585, 665], [390, 665], [275, 651], [194, 622], [151, 573], [142, 511],
  [167, 459], [220, 426], [293, 420], [366, 447], [430, 492], [492, 515],
  [553, 506], [608, 474], [657, 430], [710, 400], [768, 392], [821, 409],
  [866, 451], [911, 492], [970, 511], [1031, 506], [1081, 477], [1118, 430],
  [1135, 372], [1128, 326], [1099, 292], [1052, 273], [987, 261], [905, 255],
  [817, 252], [739, 254], [676, 267], [626, 292], [584, 333], [550, 379],
  [527, 426], [514, 477], [515, 528], [531, 575], [555, 620], [585, 665],
];
const STEPS = 1200;

function splinePoint(segment, t) {
  const n = KNOTS.length;
  const p0 = KNOTS[(segment - 1 + n) % n], p1 = KNOTS[segment % n];
  const p2 = KNOTS[(segment + 1) % n], p3 = KNOTS[(segment + 2) % n];
  const t2 = t * t, t3 = t2 * t;
  const blend = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return { x: blend(p0[0], p1[0], p2[0], p3[0]), y: blend(p0[1], p1[1], p2[1], p3[1]) };
}

const samples = [];
let totalLength = 0;
for (let i = 0; i <= STEPS; i++) {
  const u = i / STEPS * KNOTS.length;
  const segment = Math.min(KNOTS.length - 1, Math.floor(u));
  const point = splinePoint(segment, u - segment);
  if (i) totalLength += Math.hypot(point.x - samples[i - 1].x, point.y - samples[i - 1].y);
  samples.push({ ...point, distance: totalLength, angle: 0, curve: 0 });
}
const uniqueCount = samples.length - 1;
for (let i = 0; i < uniqueCount; i++) {
  const before = samples[(i - 1 + uniqueCount) % uniqueCount], after = samples[(i + 1) % uniqueCount];
  samples[i].angle = Math.atan2(after.y - before.y, after.x - before.x);
}
for (let i = 0; i < uniqueCount; i++) {
  const before = samples[(i - 1 + uniqueCount) % uniqueCount], after = samples[(i + 1) % uniqueCount];
  const da = Math.atan2(Math.sin(after.angle - before.angle), Math.cos(after.angle - before.angle));
  const span = (after.distance - before.distance + totalLength) % totalLength;
  samples[i].curve = da / Math.max(1, span);
}
samples[uniqueCount].angle = samples[0].angle;
samples[uniqueCount].curve = samples[0].curve;

function sampleDistance(distance) {
  const d = ((distance % totalLength) + totalLength) % totalLength;
  let lo = 0, hi = samples.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].distance <= d) lo = mid;
    else hi = mid;
  }
  const a = samples[lo], b = samples[hi];
  const f = (d - a.distance) / Math.max(0.001, b.distance - a.distance);
  const delta = Math.atan2(Math.sin(b.angle - a.angle), Math.cos(b.angle - a.angle));
  const angle = a.angle + delta * f;
  return {
    x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f,
    angle, curve: a.curve + (b.curve - a.curve) * f,
    nx: -Math.sin(angle), ny: Math.cos(angle), distance: d,
  };
}

export const CIRCUIT = Object.freeze({ length: totalLength, samples, roadWidth: ROAD.width });
export function pointAt(progress, lane = 0) {
  const p = sampleDistance(progress * totalLength);
  return { ...p, x: p.x + p.nx * lane, y: p.y + p.ny * lane };
}

export function paintCircuit(ctx) {
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const trace = () => {
    ctx.beginPath();
    for (let i = 0; i < samples.length; i += 1) {
      const p = samples[i];
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
  };
  trace(); ctx.strokeStyle = '#665f4c'; ctx.lineWidth = ROAD.shoulder + 20; ctx.stroke();
  trace(); ctx.strokeStyle = '#c1a779'; ctx.lineWidth = ROAD.shoulder; ctx.stroke();
  trace(); ctx.strokeStyle = COLORS_ROAD; ctx.lineWidth = ROAD.width; ctx.stroke();
  trace(); ctx.strokeStyle = 'rgba(235,229,202,.68)'; ctx.lineWidth = 3; ctx.setLineDash([22, 24]); ctx.stroke();
  ctx.setLineDash([]);
  trace(); ctx.strokeStyle = 'rgba(20,31,32,.72)'; ctx.lineWidth = ROAD.width + 1; ctx.stroke();
  trace(); ctx.strokeStyle = '#303b3e'; ctx.lineWidth = ROAD.width - 5; ctx.stroke();
  trace(); ctx.strokeStyle = 'rgba(223,218,192,.75)'; ctx.lineWidth = 2; ctx.setLineDash([2, 22]); ctx.stroke(); ctx.setLineDash([]);
  paintGrid(ctx, pointAt(0));
  paintBridge(ctx); paintTunnel(ctx); paintCornerBoards(ctx);
  ctx.restore();
}

const COLORS_ROAD = '#887d68';
function paintGrid(ctx, p) {
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
  const tile = 13, across = 8, along = 2;
  for (let row = 0; row < along; row++) for (let col = 0; col < across; col++) {
    ctx.fillStyle = (row + col) % 2 ? '#e9e1c8' : '#252d30';
    ctx.fillRect(-tile + row * tile, -ROAD.width / 2 + col * tile, tile, tile);
  }
  ctx.restore();
}

function paintBridge(ctx) {
  const a = pointAt(0.72), b = pointAt(0.80);
  ctx.save(); ctx.strokeStyle = '#d8c394'; ctx.lineWidth = 4;
  for (const p of [a, pointAt(0.74), pointAt(0.76), pointAt(0.78), b]) {
    ctx.beginPath(); ctx.moveTo(p.x - p.nx * 59, p.y - p.ny * 59); ctx.lineTo(p.x + p.nx * 59, p.y + p.ny * 59); ctx.stroke();
    ctx.fillStyle = '#d8c394'; ctx.beginPath(); ctx.arc(p.x + p.nx * 64, p.y + p.ny * 64, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function paintTunnel(ctx) {
  const p = pointAt(0.91);
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
  ctx.fillStyle = '#665d4c'; ctx.beginPath(); ctx.roundRect(-13, -66, 26, 132, 11); ctx.fill();
  ctx.fillStyle = '#182629'; ctx.beginPath(); ctx.roundRect(-9, -42, 18, 84, 8); ctx.fill();
  ctx.strokeStyle = '#e0c596'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-12, -47, 24, 94, 12); ctx.stroke();
  ctx.fillStyle = '#f2cf82'; ctx.beginPath(); ctx.arc(2, -34, 3.3, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(2, 34, 3.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function paintCornerBoards(ctx) {
  const boards = [
    { progress: 0.13, text: 'WEST HAIRPIN', tint: '#e9bb71', lane: 91 },
    { progress: 0.48, text: 'TWIN NEEDLE S', tint: '#8bd0bb', lane: 91 },
    { progress: 0.63, text: 'HARBOR HAIRPIN', tint: '#efa080', lane: -110 },
    { progress: 0.91, text: 'ASHFALL TUNNEL', tint: '#d7c596', x: 650, y: 550 },
  ];
  for (const board of boards) {
    const p = board.x === undefined ? pointAt(board.progress, board.lane) : board;
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.fillStyle = '#17252a'; ctx.fillRect(-62, -13, 124, 26);
    ctx.strokeStyle = board.tint; ctx.lineWidth = 2; ctx.strokeRect(-62, -13, 124, 26);
    ctx.font = '800 9px ui-sans-serif,system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff2d3'; ctx.fillText(board.text, 0, 1);
    ctx.restore();
  }
}

export function mapPoint(progress, lane = 0) {
  const p = pointAt(progress, lane);
  return { x: p.x / VIEW.width, y: p.y / VIEW.height };
}
