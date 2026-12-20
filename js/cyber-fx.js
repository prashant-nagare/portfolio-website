/* Cybersecurity visual effects: network topology canvas, text decrypt, role ticker, pointer spotlight, scroll progress */

const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const SCRAMBLE_GLYPHS = "01ABCDEF#$%&*+-/";

function initCyberCanvas() {
  const canvas = document.getElementById("cyber-bg");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let nodes = [];
  let pulses = [];
  let trail = [];
  let pings = [];
  let rafId = 0;
  let lastFrame = 0;
  let lastTrailSpawn = 0;
  const pointer = { x: -9999, y: -9999, active: false };

  const getPalette = () => {
    const isLight = document.documentElement.dataset.theme === "light";
    return isLight
      ? {
          node: "5, 150, 105",
          nodeAlt: "2, 132, 199",
          edge: "5, 150, 105",
          edgeAlpha: 0.14,
          nodeAlpha: 0.34,
          mouseAlpha: 0.28,
          pulseAlpha: 0.65,
        }
      : {
          node: "16, 185, 129",
          nodeAlt: "56, 189, 248",
          edge: "16, 185, 129",
          edgeAlpha: 0.18,
          nodeAlpha: 0.55,
          mouseAlpha: 0.36,
          pulseAlpha: 0.9,
        };
  };

  const buildNodes = () => {
    const isSmall = width < 720;
    const count = isSmall ? 20 : Math.min(48, Math.max(28, Math.floor((width * height) / 30000)));
    nodes = Array.from({ length: count }, (_, idx) => {
      const speed = isSmall ? 0.18 : 0.24;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * speed * 2,
        vy: (Math.random() - 0.5) * speed * 2,
        r: Math.random() * 1.4 + 1.2,
        alt: idx % 4 === 0,
      };
    });
    pulses = [];
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildNodes();
    if (REDUCED_MOTION) drawFrame(true);
  };

  const drawFrame = (isStatic = false) => {
    const pal = getPalette();
    ctx.clearRect(0, 0, width, height);
    const maxDist = width < 720 ? 115 : 155;
    const mouseDist = 175;

    if (!isStatic) {
      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < -12) n.x = width + 12;
        if (n.x > width + 12) n.x = -12;
        if (n.y < -12) n.y = height + 12;
        if (n.y > height + 12) n.y = -12;
      }
    }

    // Proximity mesh edges
    const activePairs = [];
    for (let i = 0; i < nodes.length; i += 1) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j += 1) {
        const b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < maxDist) {
          const alpha = (1 - dist / maxDist) * pal.edgeAlpha;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(${pal.edge}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
          if (!isStatic && activePairs.length < 30 && dist > 45) {
            activePairs.push([a, b]);
          }
        }
      }

      // Pointer link lines
      if (pointer.active && !isStatic) {
        const mdx = pointer.x - a.x;
        const mdy = pointer.y - a.y;
        const mdist = Math.hypot(mdx, mdy);
        if (mdist < mouseDist) {
          const alpha = (1 - mdist / mouseDist) * pal.mouseAlpha;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.strokeStyle = `rgba(${pal.nodeAlt}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    // Spawn occasional travelling packet pulses
    if (!isStatic && activePairs.length > 0 && pulses.length < 6 && Math.random() < 0.045) {
      const pair = activePairs[Math.floor(Math.random() * activePairs.length)];
      pulses.push({
        a: pair[0],
        b: pair[1],
        t: 0,
        speed: 0.009 + Math.random() * 0.011,
        alt: Math.random() < 0.4,
      });
    }

    for (let i = pulses.length - 1; i >= 0; i -= 1) {
      const p = pulses[i];
      p.t += p.speed;
      if (p.t >= 1) {
        pulses.splice(i, 1);
        continue;
      }
      const px = p.a.x + (p.b.x - p.a.x) * p.t;
      const py = p.a.y + (p.b.y - p.a.y) * p.t;
      const rgb = p.alt ? pal.nodeAlt : pal.node;
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb}, ${pal.pulseAlpha})`;
      ctx.fill();
    }

    // Draw nodes
    for (const n of nodes) {
      const rgb = n.alt ? pal.nodeAlt : pal.node;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb}, ${pal.nodeAlpha})`;
      ctx.fill();
    }

    // Cursor telemetry trail particles
    if (!isStatic) {
      const nowMs = performance.now();
      for (let i = trail.length - 1; i >= 0; i -= 1) {
        const pt = trail[i];
        const age = nowMs - pt.born;
        if (age >= pt.life) {
          trail.splice(i, 1);
          continue;
        }
        const ratio = 1 - age / pt.life;
        pt.x += pt.vx;
        pt.y += pt.vy;
        const rgb = pt.alt ? pal.nodeAlt : pal.node;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * ratio + 0.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${(ratio * pal.pulseAlpha * 0.72).toFixed(3)})`;
        ctx.fill();
      }

      // Click sonar ping rings
      for (let i = pings.length - 1; i >= 0; i -= 1) {
        const pg = pings[i];
        const age = nowMs - pg.born;
        if (age >= pg.life) {
          pings.splice(i, 1);
          continue;
        }
        const progress = age / pg.life;
        const radius = 8 + progress * 58;
        const alpha = (1 - progress) * pal.pulseAlpha * 0.65;
        ctx.beginPath();
        ctx.arc(pg.x, pg.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${pal.node}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }
  };

  const loop = (now) => {
    rafId = window.requestAnimationFrame(loop);
    if (document.hidden) return;
    const minInterval = pointer.active || trail.length || pings.length ? 16 : 30;
    if (now - lastFrame < minInterval) return;
    lastFrame = now;
    drawFrame(false);
  };

  window.addEventListener("resize", resize);
  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      const nowMs = performance.now();
      if (!REDUCED_MOTION && nowMs - lastTrailSpawn > 18) {
        lastTrailSpawn = nowMs;
        if (trail.length >= 28) trail.shift();
        trail.push({
          x: e.clientX + (Math.random() - 0.5) * 4,
          y: e.clientY + (Math.random() - 0.5) * 4,
          vx: (Math.random() - 0.5) * 0.45,
          vy: (Math.random() - 0.5) * 0.45,
          r: Math.random() * 1.6 + 1.1,
          born: nowMs,
          life: 440,
          alt: Math.random() < 0.38,
        });
      }
    },
    { passive: true }
  );
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (REDUCED_MOTION || e.pointerType !== "mouse") return;
      if (pings.length >= 6) pings.shift();
      pings.push({ x: e.clientX, y: e.clientY, born: performance.now(), life: 560 });
    },
    { passive: true }
  );
  window.addEventListener("pointerleave", () => {
    pointer.active = false;
  });

  // Repaint static canvas if theme changes under reduced motion
  const themeObserver = new MutationObserver(() => {
    if (REDUCED_MOTION) drawFrame(true);
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  resize();
  if (!REDUCED_MOTION) {
    rafId = window.requestAnimationFrame(loop);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        window.cancelAnimationFrame(rafId);
      } else {
        lastFrame = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    });
  }
}

function scrambleText(el, duration = 680) {
  const original = el.dataset.scrambleOriginal || el.textContent;
  el.dataset.scrambleOriginal = original;
  if (REDUCED_MOTION || !original) return;

  const start = performance.now();
  const len = original.length;

  const step = (now) => {
    const progress = Math.min(1, (now - start) / duration);
    const revealed = Math.floor(progress * len);
    let output = "";
    for (let i = 0; i < len; i += 1) {
      const ch = original[i];
      if (ch === " " || i < revealed) {
        output += ch;
      } else {
        output += SCRAMBLE_GLYPHS[Math.floor(Math.random() * SCRAMBLE_GLYPHS.length)];
      }
    }
    el.textContent = output;
    if (progress < 1) {
      window.requestAnimationFrame(step);
    } else {
      el.textContent = original;
    }
  };

  window.requestAnimationFrame(step);
}

function initScrambles() {
  const targets = document.querySelectorAll("[data-scramble]");
  if (!targets.length || REDUCED_MOTION) return;

  targets.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.95) {
      scrambleText(el, 650);
      return;
    }
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              scrambleText(entry.target, 560);
              io.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.25 }
      );
      io.observe(el);
    }
  });
}

function initRoleTicker() {
  const el = document.getElementById("role-ticker-text");
  if (!el) return;

  const phrases = [
    "Web & API Penetration Testing",
    "Bug Bounty & Access Control Research",
    "Application Security (SAST & DAST)",
    "Enterprise Vulnerability Management",
  ];

  if (REDUCED_MOTION) {
    el.textContent = phrases[0];
    return;
  }

  let phraseIdx = 0;
  let charIdx = 0;
  let deleting = false;

  const tick = () => {
    const phrase = phrases[phraseIdx];
    if (!deleting) {
      charIdx += 1;
      el.textContent = phrase.slice(0, charIdx);
      if (charIdx === phrase.length) {
        deleting = true;
        window.setTimeout(tick, 1850);
        return;
      }
      window.setTimeout(tick, 44);
    } else {
      charIdx -= 1;
      el.textContent = phrase.slice(0, charIdx);
      if (charIdx === 0) {
        deleting = false;
        phraseIdx = (phraseIdx + 1) % phrases.length;
        window.setTimeout(tick, 280);
        return;
      }
      window.setTimeout(tick, 24);
    }
  };

  el.textContent = "";
  window.setTimeout(tick, 320);
}

function initCardSpotlights() {
  if (REDUCED_MOTION) return;
  const selector = ".stat-card, .project-card, .skill-card, .cert-card, .post-card, .timeline-item";

  document.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      const card = e.target.closest?.(selector);
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${(e.clientX - rect.left).toFixed(1)}px`);
      card.style.setProperty("--my", `${(e.clientY - rect.top).toFixed(1)}px`);
    },
    { passive: true }
  );
}

function initSiteProgress() {
  const bar = document.getElementById("site-progress");
  if (!bar) return;

  const update = () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    bar.style.width = `${pct}%`;
  };

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update, { passive: true });
  update();
}

function initCursorFollower() {
  if (REDUCED_MOTION) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const aura = document.createElement("div");
  aura.id = "cursor-aura";
  aura.className = "cursor-aura";
  aura.setAttribute("aria-hidden", "true");

  const reticle = document.createElement("div");
  reticle.id = "cursor-reticle";
  reticle.className = "cursor-reticle";
  reticle.setAttribute("aria-hidden", "true");

  document.body.append(aura, reticle);

  let targetX = -999;
  let targetY = -999;
  let auraX = -999;
  let auraY = -999;
  let retX = -999;
  let retY = -999;
  let visible = false;
  let rafId = 0;

  const interactiveSelector = 'a, button, input, textarea, select, [role="button"], .term-chip';

  const render = () => {
    auraX += (targetX - auraX) * 0.13;
    auraY += (targetY - auraY) * 0.13;
    retX += (targetX - retX) * 0.24;
    retY += (targetY - retY) * 0.24;

    aura.style.transform = `translate3d(${auraX.toFixed(1)}px, ${auraY.toFixed(1)}px, 0) translate(-50%, -50%)`;
    reticle.style.setProperty("--rx", `${retX.toFixed(1)}px`);
    reticle.style.setProperty("--ry", `${retY.toFixed(1)}px`);

    if (visible && !document.hidden) {
      rafId = window.requestAnimationFrame(render);
    } else {
      rafId = 0;
    }
  };

  const ensureLoop = () => {
    if (!rafId && visible && !document.hidden) {
      rafId = window.requestAnimationFrame(render);
    }
  };

  const setVisible = (state) => {
    visible = state;
    aura.classList.toggle("is-visible", state);
    reticle.classList.toggle("is-visible", state);
    if (state) ensureLoop();
  };

  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        auraX = targetX;
        auraY = targetY;
        retX = targetX;
        retY = targetY;
        setVisible(true);
      }
      const overInteractive = Boolean(e.target?.closest?.(interactiveSelector));
      reticle.classList.toggle("is-hovering", overInteractive);
      ensureLoop();
    },
    { passive: true }
  );

  window.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType !== "mouse") return;
      reticle.classList.add("is-down");
    },
    { passive: true }
  );

  window.addEventListener(
    "pointerup",
    () => {
      reticle.classList.remove("is-down");
    },
    { passive: true }
  );

  document.addEventListener("pointerleave", () => setVisible(false));
  window.addEventListener("blur", () => setVisible(false));
}

document.addEventListener("DOMContentLoaded", () => {
  initCyberCanvas();
  initCursorFollower();
  initScrambles();
  initRoleTicker();
  initCardSpotlights();
  initSiteProgress();
});
