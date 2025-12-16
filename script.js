// ====== Config ======
const NUM_SAMPLES = 100;        // curve sampling resolution
const NUM_TANGENTS = 12;        // how many tangents to draw
const TANGENT_LEN = 40;         // length of tangent glyph
const SPRING_K = 20.0;          // spring stiffness
const DAMPING = 6.0;            // damping factor
const MASS = 1.0;               // point mass
const TARGET_LERP = 0.2;        // how fast mouse maps to target

// ====== Basic vector helpers ======
function vec(x = 0, y = 0) { return { x, y }; }
function add(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }
function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
function mul(a, s) { return { x: a.x * s, y: a.y * s }; }
function len(a) { return Math.hypot(a.x, a.y); }
function norm(a) {
  const l = len(a);
  if (l === 0) return { x: 0, y: 0 };
  return { x: a.x / l, y: a.y / l };
}

// ====== Bézier math (4 control points) ======
// B(t) = (1−t)^3 P0 + 3(1−t)^2 t P1 + 3(1−t) t^2 P2 + t^3 P3
function bezierPoint(P0, P1, P2, P3, t) {
  const u = 1 - t;
  const u2 = u * u;
  const u3 = u2 * u;
  const t2 = t * t;
  const t3 = t2 * t;

  return {
    x: u3 * P0.x +
       3 * u2 * t * P1.x +
       3 * u * t2 * P2.x +
       t3 * P3.x,
    y: u3 * P0.y +
       3 * u2 * t * P1.y +
       3 * u * t2 * P2.y +
       t3 * P3.y
  };
}

// B'(t) = 3(1−t)^2(P1−P0) + 6(1−t)t(P2−P1) + 3t^2(P3−P2)
function bezierTangent(P0, P1, P2, P3, t) {
  const u = 1 - t;
  const u2 = u * u;
  const t2 = t * t;

  const term1 = mul(sub(P1, P0), 3 * u2);
  const term2 = mul(sub(P2, P1), 6 * u * t);
  const term3 = mul(sub(P3, P2), 3 * t2);

  return add(add(term1, term2), term3);
}

// ====== Canvas setup ======
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// ====== Control points & physics state ======
// P0, P3 fixed endpoints
let P0 = vec(canvas.width * 0.15, canvas.height * 0.5);
let P3 = vec(canvas.width * 0.85, canvas.height * 0.5);

// P1, P2 dynamic, with velocities and spring targets
let P1 = vec(canvas.width * 0.35, canvas.height * 0.3);
let P2 = vec(canvas.width * 0.65, canvas.height * 0.7);

let v1 = vec(0, 0);
let v2 = vec(0, 0);

// Targets where springs pull P1/P2
let target1 = { ...P1 };
let target2 = { ...P2 };

// Mouse-based input
let mousePos = null;
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mousePos = vec(e.clientX - rect.left, e.clientY - rect.top);
});

// Simple mapping: mouse defines a "bow" in the middle of the rope
function updateTargetsFromMouse() {
  if (!mousePos) return;

  // Midpoint of P0–P3
  const mid = mul(add(P0, P3), 0.5);

  // Vector from straight midpoint to mouse, scaled
  const offset = mul(sub(mousePos, mid), 0.6);

  // Place targets symmetrically around mid with some offset
  const base1 = add(P0, mul(sub(mid, P0), 0.6));
  const base2 = add(P3, mul(sub(mid, P3), 0.6));

  // Smoothly interpolate current target toward new desired positions
  const desired1 = add(base1, offset);
  const desired2 = add(base2, offset);

  target1.x += (desired1.x - target1.x) * TARGET_LERP;
  target1.y += (desired1.y - target1.y) * TARGET_LERP;
  target2.x += (desired2.x - target2.x) * TARGET_LERP;
  target2.y += (desired2.y - target2.y) * TARGET_LERP;
}

// ====== Spring–damping integration ======
// acceleration = -k * (position - target) - damping * velocity
function stepSpring(dt, pos, vel, target) {
  const displacement = sub(pos, target);
  const springForce = mul(displacement, -SPRING_K);
  const dampingForce = mul(vel, -DAMPING);
  const accel = mul(add(springForce, dampingForce), 1 / MASS);

  vel.x += accel.x * dt;
  vel.y += accel.y * dt;

  pos.x += vel.x * dt;
  pos.y += vel.y * dt;
}

// ====== Main loop ======
let lastTime = performance.now();

function loop(now) {
  requestAnimationFrame(loop);

  const dtMs = now - lastTime;
  lastTime = now;
  // Clamp dt for stability
  const dt = Math.min(dtMs / 1000, 0.03);

  updateTargetsFromMouse();

  // Physics step for P1, P2
  stepSpring(dt, P1, v1, target1);
  stepSpring(dt, P2, v2, target2);

  render();
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw curve samples
  ctx.lineWidth = 3;
  const grad = ctx.createLinearGradient(P0.x, P0.y, P3.x, P3.y);
  grad.addColorStop(0, '#4fd1c5');
  grad.addColorStop(1, '#63b3ed');
  ctx.strokeStyle = grad;

  ctx.beginPath();
  for (let i = 0; i <= NUM_SAMPLES; i++) {
    const t = i / NUM_SAMPLES;
    const p = bezierPoint(P0, P1, P2, P3, t);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();

  // Draw control points
  drawControlPoint(P0, '#f56565');
  drawControlPoint(P1, '#f6e05e');
  drawControlPoint(P2, '#f6e05e');
  drawControlPoint(P3, '#f56565');

  // Draw control polygon (for clarity)
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(P0.x, P0.y);
  ctx.lineTo(P1.x, P1.y);
  ctx.lineTo(P2.x, P2.y);
  ctx.lineTo(P3.x, P3.y);
  ctx.stroke();

  // Draw tangents
  drawTangents();
}

function drawControlPoint(p, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
  ctx.fill();
}

// Compute and draw normalized tangent vectors at intervals
function drawTangents() {
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 1;

  for (let i = 0; i <= NUM_TANGENTS; i++) {
    const t = i / NUM_TANGENTS;
    const p = bezierPoint(P0, P1, P2, P3, t);
    const tan = bezierTangent(P0, P1, P2, P3, t);
    const n = norm(tan);
    const start = p;
    const end = add(p, mul(n, TANGENT_LEN));

    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  }
}

// Start animation
requestAnimationFrame(loop);
