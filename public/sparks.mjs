const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const COLORS = ["#f6e3bf", "#e7b45e", "#ffffff", "#d3e4ee"];

function createSurface(canvas, host, {ambient = 0} = {}) {
  return {
    canvas, host,
    ctx: canvas.getContext("2d"),
    w: 0, h: 0, dpr: 1,
    motes: [], rings: [], dust: [],
    ambient,
    frame: 0
  };
}

export function startSparks(layers) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const surfaces = layers.filter(layer => layer && layer.canvas).map(layer => createSurface(layer.canvas, layer.host || document.body));
  if (!surfaces.length) return {burst() {}};
  let raf = 0, last = performance.now();

  function fit(surface) {
    const rect = surface.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (w === surface.w && h === surface.h && dpr === surface.dpr) return;
    surface.w = w; surface.h = h; surface.dpr = dpr;
    surface.canvas.width = Math.round(w * dpr);
    surface.canvas.height = Math.round(h * dpr);
    surface.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    surface.dust.length = 0;
    for (let i = 0; i < surface.ambient; i++) surface.dust.push(spawnDust(surface, true));
  }

  function spawnDust(surface, initial) {
    return {
      x: rand(0, surface.w || 1), y: initial ? rand(0, surface.h || 1) : (surface.h || 1) + rand(4, 40),
      vx: rand(-8, 8), vy: -rand(4, 13), r: rand(0.6, 1.5),
      a: rand(0.05, 0.2), ph: rand(0, TAU), life: 0, ttl: rand(9, 20)
    };
  }

  function burst(x, y, power = 1, target = null, options = {}) {
    if (reduced || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let surface = null;
    if (target) {
      for (const item of surfaces) if (item.host !== document.body && item.host.contains(target)) surface = item;
    }
    if (!surface) surface = surfaces[0];
    const rect = surface.canvas.getBoundingClientRect();
    fit(surface);
    const px = x - rect.left, py = y - rect.top;
    const count = options.count ?? Math.round(14 * power + rand(0, 6));
    const colors = options.warm ? ["#fff0bc","#efbc69","#d9984a"] : COLORS;
    for (let i = 0; i < count; i++) {
      const angle = rand(0, TAU);
      const speed = rand(45, 210) * power;
      surface.motes.push({
        x: px, y: py,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(10, 50),
        r: rand(1.2, 3.1) * Math.min(1.3, power),
        ttl: rand(0.5, 1.05), life: 0,
        color: colors[(Math.random() * colors.length) | 0]
      });
    }
    if(options.ring!==false)surface.rings.push({x: px, y: py, t: 0, ttl: 0.5, r: 5, max: 34 * power + rand(0, 12)});
  }

  function advance(surface, dt) {
    const {motes, rings, dust} = surface;
    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i];
      m.life += dt;
      if (m.life >= m.ttl) { motes.splice(i, 1); continue; }
      m.vy += 260 * dt;
      m.vx *= 0.985;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.t += dt;
      if (r.t >= r.ttl) rings.splice(i, 1);
    }
    for (let i = 0; i < dust.length; i++) {
      const m = dust[i];
      m.life += dt;
      m.x += (m.vx + Math.sin(m.life * 0.9 + m.ph) * 5) * dt;
      m.y += m.vy * dt;
      if (m.life > m.ttl || m.y < -20) dust[i] = spawnDust(surface, false);
    }
  }

  function paint(surface) {
    const {ctx, w, h, motes, rings, dust} = surface;
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    if (!motes.length && !rings.length && !dust.length) return;
    ctx.globalCompositeOperation = "lighter";
    for (const m of dust) {
      const fade = Math.min(1, Math.min(m.life, m.ttl - m.life) / 2.2);
      ctx.globalAlpha = m.a * Math.max(0, fade);
      ctx.fillStyle = "#ffe9c4";
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, TAU); ctx.fill();
    }
    for (const m of motes) {
      const k = 1 - m.life / m.ttl;
      ctx.globalAlpha = Math.max(0, k);
      ctx.fillStyle = m.color;
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r * (0.4 + k * 0.6), 0, TAU); ctx.fill();
    }
    for (const r of rings) {
      const k = r.t / r.ttl;
      ctx.globalAlpha = (1 - k) * 0.45;
      ctx.strokeStyle = "#e7b45e";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r + (r.max - r.r) * (1 - Math.pow(1 - k, 2)), 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  function loop(stamp) {
    const dt = Math.min(0.05, (stamp - last) / 1000 || 0.016);
    last = stamp;
    for (const surface of surfaces) {
      surface.frame++;
      const busy = surface.motes.length || surface.rings.length;
      if (!busy && !surface.dust.length) continue;
      // Ambient dust is decorative: run near 30fps so it never competes with the 3D scene.
      if (busy || surface.frame % 2 === 0) {
        advance(surface, busy ? dt : dt * 2);
        paint(surface);
      }
    }
    raf = requestAnimationFrame(loop);
  }

  const INTERACTIVE = "button, a, .chip, .food-card, .metric, .step, summary";

  function onPointerDown(event) {
    if (event.target.closest?.(".galaxy-map")) return;
    if (event.target.closest?.(".fridge-picks, .prep-table")) return;
    const target = event.target.closest?.(INTERACTIVE);
    if (!target || target.disabled) return;
    burst(event.clientX, event.clientY, target.matches(".primary, .pill") ? 1.15 : 0.82, target);
  }

  // Cinematic spotlight follows the pointer across cards.
  let pending = null, spotlightFrame = 0;
  function onPointerMove(event) {
    pending = event;
    if (spotlightFrame) return;
    spotlightFrame = requestAnimationFrame(() => {
      spotlightFrame = 0;
      const card = pending?.target.closest?.(".card");
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", (pending.clientX - rect.left) + "px");
      card.style.setProperty("--my", (pending.clientY - rect.top) + "px");
    });
  }

  function onResize() { for (const surface of surfaces) fit(surface); }

  for (const surface of surfaces) fit(surface);
  window.addEventListener("resize", onResize);
  document.addEventListener("pointerdown", onPointerDown, {passive: true});
  document.addEventListener("pointermove", onPointerMove, {passive: true});
  last = performance.now();
  if (!reduced) raf = requestAnimationFrame(loop);

  return {
    burst,
    stop() {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointermove", onPointerMove);
    }
  };
}
