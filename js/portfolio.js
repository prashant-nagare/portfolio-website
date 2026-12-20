/* Home page interactions: project filters, latest writeups hydration, Netlify contact form */

import { escapeHtml, formatDate, loadPostsIndex, severityPillClass } from "./shared.js";

function initProjectFilters() {
  const buttons = document.querySelectorAll("[data-project-filter]");
  const cards = document.querySelectorAll("[data-project-category]");
  if (!buttons.length || !cards.length) return;

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.projectFilter;
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      cards.forEach((card) => {
        const match = target === "all" || card.dataset.projectCategory === target;
        card.hidden = !match;
      });
    });
  });
}

async function renderLatestWriteups() {
  const grid = document.getElementById("latest-writeups");
  if (!grid) return;

  const posts = await loadPostsIndex();
  if (!posts.length) {
    grid.innerHTML = `<div class="empty-state"><h3>Writeups loading soon</h3><p>Check back shortly or visit the archive.</p></div>`;
    return;
  }

  const featured = posts.slice(0, 4);
  grid.innerHTML = featured
    .map((post, idx) => {
      const href = `post.html?slug=${encodeURIComponent(post.slug)}`;
      const pillCls = severityPillClass(post.severity);
      const tagsHtml = (post.tags || [])
        .slice(0, 3)
        .map((t) => `<span class="pill">${escapeHtml(t)}</span>`)
        .join("");

      return `<article class="post-card" style="--stagger-idx: ${idx};">
        <div class="post-card-top">
          <span class="pill ${pillCls}">${escapeHtml(post.category)}</span>
          <span class="post-card-meta">${escapeHtml(formatDate(post.date))} · ${escapeHtml(post.readingTime)} min read</span>
        </div>
        <h3><a href="${href}">${escapeHtml(post.title)}</a></h3>
        <p class="post-card-summary">${escapeHtml(post.summary)}</p>
        <div class="post-card-footer">
          <div class="tag-row">${tagsHtml}</div>
          <a class="project-link" href="${href}">Read →</a>
        </div>
      </article>`;
    })
    .join("");
}

function initContactForm() {
  const form = document.getElementById("contact-form");
  const status = document.getElementById("form-status");
  if (!form || !status) return;

  const setStatus = (type, message) => {
    status.hidden = false;
    status.className = `form-status is-${type}`;
    status.textContent = message;
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = form.querySelector('button[type="submit"]');
    const origText = submitBtn ? submitBtn.textContent : "Send Message";

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending...";
    }

    const body = new URLSearchParams(new FormData(form)).toString();
    const isLocal = ["localhost", "127.0.0.1", ""].includes(window.location.hostname);

    try {
      const res = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });

      if (res.ok) {
        setStatus("success", "Message transmitted successfully. I'll get back to you soon.");
        form.reset();
      } else if (isLocal || res.status === 404 || res.status === 405) {
        setStatus(
          "info",
          "Local preview detected: Netlify Forms will capture submissions once deployed. You can also email prashantknagare@gmail.com directly."
        );
      } else {
        setStatus(
          "error",
          "Could not submit right now. Please try emailing prashantknagare@gmail.com directly."
        );
      }
    } catch {
      if (isLocal) {
        setStatus(
          "info",
          "Local preview detected: Netlify Forms will capture submissions once deployed. You can also email prashantknagare@gmail.com directly."
        );
      } else {
        setStatus(
          "error",
          "Network error while sending. Please email prashantknagare@gmail.com directly."
        );
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initProjectFilters();
  renderLatestWriteups();
  initContactForm();
});
