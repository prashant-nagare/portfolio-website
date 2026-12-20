/* Shared utilities: theme toggle, mobile nav, command palette, clipboard, toast, reveals */

const EMAIL_ADDRESS = "prashantknagare@gmail.com";

let toastTimer = null;
let cachedPosts = null;

export function showToast(message) {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.className = "toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.classList.remove("is-visible");
  }, 2400);
}

export async function copyText(text, successMsg = "Copied to clipboard") {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    showToast(successMsg);
    return true;
  } catch {
    showToast("Copy failed — select and copy manually");
    return false;
  }
}

export function formatDate(isoDate) {
  if (!isoDate) return "";
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function severityPillClass(severity) {
  const s = String(severity || "").toUpperCase();
  if (s === "CRITICAL") return "pill-rose";
  if (s === "HIGH") return "pill-amber";
  if (s === "MEDIUM") return "pill-cyan";
  return "pill-emerald";
}

export async function loadPostsIndex() {
  if (cachedPosts) return cachedPosts;
  try {
    const res = await fetch("posts/index.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    cachedPosts = Array.isArray(data) ? data : [];
    return cachedPosts;
  } catch {
    return [];
  }
}

export function getTheme() {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

export function setTheme(theme) {
  const next = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("pn-theme", next);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  const btn = document.getElementById("theme-toggle");
  if (btn) {
    btn.setAttribute("aria-label", `Switch to ${next === "dark" ? "light" : "dark"} mode`);
    btn.setAttribute("aria-pressed", String(next === "light"));
  }
}

export function toggleTheme() {
  const next = getTheme() === "dark" ? "light" : "dark";
  document.documentElement.classList.add("theme-switching");
  setTheme(next);
  // Flush style recalculation so buttons snap cleanly without mid-transition gray frames
  void document.documentElement.offsetHeight;
  window.requestAnimationFrame(() => {
    document.documentElement.classList.remove("theme-switching");
  });
  showToast(`Switched to ${next} mode`);
  return next;
}

function initThemeToggle() {
  setTheme(getTheme());
  const btn = document.getElementById("theme-toggle");
  if (btn) {
    btn.addEventListener("click", toggleTheme);
  }
}

function initMobileNav() {
  const btn = document.getElementById("mobile-menu-btn");
  const drawer = document.getElementById("mobile-nav");
  if (!btn || !drawer) return;

  const setOpen = (open) => {
    drawer.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", String(open));
  };

  btn.addEventListener("click", () => {
    setOpen(!drawer.classList.contains("is-open"));
  });

  drawer.addEventListener("click", (e) => {
    if (e.target.closest("a")) setOpen(false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer.classList.contains("is-open")) {
      setOpen(false);
      btn.focus();
    }
  });

  document.addEventListener("click", (e) => {
    if (
      drawer.classList.contains("is-open") &&
      !drawer.contains(e.target) &&
      !btn.contains(e.target)
    ) {
      setOpen(false);
    }
  });

  const mq = window.matchMedia("(min-width: 901px)");
  mq.addEventListener?.("change", (e) => {
    if (e.matches && drawer.classList.contains("is-open")) {
      setOpen(false);
    }
  });
}

function initReveals() {
  const els = document.querySelectorAll(".reveal");
  if (!els.length) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  // Assign stagger indices inside .reveal-stagger containers
  document.querySelectorAll(".reveal-stagger").forEach((container) => {
    Array.from(container.children).forEach((child, idx) => {
      child.style.setProperty("--stagger-idx", String(idx));
    });
  });

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    },
    { rootMargin: "0px 0px -40px 0px", threshold: 0.08 }
  );

  els.forEach((el) => observer.observe(el));
}

function initCommandPalette() {
  const trigger = document.getElementById("cmd-trigger");
  const dialog = document.getElementById("cmd-palette");
  if (!dialog) return;

  const input = dialog.querySelector("#cmd-input");
  const listEl = dialog.querySelector("#cmd-list");
  let activeIndex = 0;
  let filteredItems = [];

  const isHome = Boolean(document.getElementById("hero"));
  const prefix = isHome ? "" : "index.html";

  const baseItems = [
    { group: "Navigation", label: "Home / Terminal", sub: "Overview", action: () => { window.location.href = `${prefix}#hero`; } },
    { group: "Navigation", label: "About & Philosophy", sub: "Profile", action: () => { window.location.href = `${prefix}#about`; } },
    { group: "Navigation", label: "Experience Timeline", sub: "TCS · Cognizant", action: () => { window.location.href = `${prefix}#experience`; } },
    { group: "Navigation", label: "Featured Projects", sub: "VM-Flow · Rescan Portal", action: () => { window.location.href = `${prefix}#projects`; } },
    { group: "Navigation", label: "Skills & Security Arsenal", sub: "Stack", action: () => { window.location.href = `${prefix}#skills`; } },
    { group: "Navigation", label: "Certifications & Education", sub: "CEH · CAP · AZ-500", action: () => { window.location.href = `${prefix}#certifications`; } },
    { group: "Navigation", label: "All Security Writeups", sub: "blog.html", action: () => { window.location.href = "blog.html"; } },
    { group: "Navigation", label: "Contact Prashant", sub: "Message", action: () => { window.location.href = `${prefix}#contact`; } },
    { group: "Quick Actions", label: "Copy Email Address", sub: EMAIL_ADDRESS, action: () => { copyText(EMAIL_ADDRESS, `Copied ${EMAIL_ADDRESS}`); } },
    { group: "Quick Actions", label: "Toggle Color Theme", sub: "Dark / Light", action: () => { toggleTheme(); } },
    { group: "Quick Actions", label: "Open GitHub Profile", sub: "@prashant-nagare", action: () => { window.open("https://github.com/prashant-nagare", "_blank", "noopener,noreferrer"); } },
    { group: "Quick Actions", label: "Open VM-Flow Live Demo", sub: "vm-flow.netlify.app", action: () => { window.open("https://vm-flow.netlify.app/", "_blank", "noopener,noreferrer"); } },
  ];

  let allItems = [...baseItems];

  const render = () => {
    const query = (input.value || "").trim().toLowerCase();
    filteredItems = query
      ? allItems.filter((item) => `${item.label} ${item.sub} ${item.group}`.toLowerCase().includes(query))
      : allItems;

    activeIndex = 0;
    if (!filteredItems.length) {
      listEl.innerHTML = `<div class="cmd-empty">No matches for "${escapeHtml(query)}"</div>`;
      return;
    }

    const groups = new Map();
    filteredItems.forEach((item, idx) => {
      if (!groups.has(item.group)) groups.set(item.group, []);
      groups.get(item.group).push({ item, idx });
    });

    let html = "";
    for (const [group, entries] of groups.entries()) {
      html += `<div class="cmd-group-label">${escapeHtml(group)}</div>`;
      for (const { item, idx } of entries) {
        html += `<button type="button" class="cmd-item${idx === activeIndex ? " is-active" : ""}" data-cmd-idx="${idx}" role="option" aria-selected="${idx === activeIndex}">
          <span>${escapeHtml(item.label)}</span>
          <span class="cmd-item-sub">${escapeHtml(item.sub)}</span>
        </button>`;
      }
    }
    listEl.innerHTML = html;
  };

  const updateActive = (nextIdx) => {
    if (!filteredItems.length) return;
    activeIndex = (nextIdx + filteredItems.length) % filteredItems.length;
    const buttons = listEl.querySelectorAll(".cmd-item");
    buttons.forEach((btn, i) => {
      const active = i === activeIndex;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
      if (active) btn.scrollIntoView({ block: "nearest" });
    });
  };

  const runSelected = (idx) => {
    const item = filteredItems[idx];
    if (!item) return;
    dialog.close();
    item.action();
  };

  const openPalette = async () => {
    if (dialog.open) return;
    input.value = "";
    render();
    dialog.showModal();
    input.focus();

    const posts = await loadPostsIndex();
    if (posts.length) {
      allItems = [
        ...baseItems,
        ...posts.map((p) => ({
          group: "Writeups",
          label: p.title,
          sub: p.category,
          action: () => { window.location.href = `post.html?slug=${encodeURIComponent(p.slug)}`; },
        })),
      ];
      render();
    }
  };

  if (trigger) {
    trigger.addEventListener("click", openPalette);
  }

  input.addEventListener("input", render);

  listEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cmd-idx]");
    if (btn) runSelected(Number(btn.dataset.cmdIdx));
  });

  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      updateActive(activeIndex + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      updateActive(activeIndex - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      runSelected(activeIndex);
    }
  });

  document.addEventListener("keydown", (e) => {
    const tag = (document.activeElement?.tagName || "").toLowerCase();
    const isTyping = tag === "input" || tag === "textarea" || tag === "select" || document.activeElement?.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (dialog.open) dialog.close();
      else openPalette();
    } else if (e.key === "/" && !isTyping && !dialog.open) {
      e.preventDefault();
      openPalette();
    }
  });
}

function initCopyButtons() {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-copy]");
    if (!btn) return;
    const text = btn.dataset.copy;
    const msg = btn.dataset.copyMsg || `Copied ${text}`;
    copyText(text, msg);
  });
}

function initCurrentYear() {
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initThemeToggle();
  initMobileNav();
  initReveals();
  initCommandPalette();
  initCopyButtons();
  initCurrentYear();
});
