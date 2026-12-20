/* Article reader page: loads Markdown writeup, builds TOC, copy buttons, progress bar, prev/next nav */

import { parseFrontmatter, renderMarkdown } from "./markdown.js";
import { copyText, escapeHtml, formatDate, loadPostsIndex, severityPillClass } from "./shared.js";

function initReadingProgress() {
  const bar = document.getElementById("reading-progress");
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

function initTocHighlight(headings) {
  const tocList = document.getElementById("toc-list");
  if (!tocList || !headings.length || !("IntersectionObserver" in window)) return;

  const links = new Map();
  tocList.querySelectorAll("a[href^='#']").forEach((a) => {
    links.set(a.getAttribute("href").slice(1), a);
  });

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          links.forEach((a) => a.classList.remove("is-active"));
          const active = links.get(entry.target.id);
          if (active) active.classList.add("is-active");
        }
      }
    },
    { rootMargin: "-84px 0px -65% 0px", threshold: 0 }
  );

  headings.forEach((h) => {
    const el = document.getElementById(h.id);
    if (el) observer.observe(el);
  });
}

function bindCodeCopyButtons(container) {
  container.addEventListener("click", async (e) => {
    const btn = e.target.closest(".copy-code-btn");
    if (!btn) return;
    const codeEl = btn.closest(".code-block")?.querySelector("code");
    const raw = codeEl?.dataset.rawCode ?? codeEl?.textContent ?? "";
    const ok = await copyText(raw, "Code copied to clipboard");
    if (ok) {
      btn.textContent = "Copied";
      window.setTimeout(() => {
        btn.textContent = "Copy";
      }, 1500);
    }
  });
}

function renderMissingState(message) {
  const header = document.getElementById("article-header");
  const layout = document.getElementById("article-layout");
  if (header) header.hidden = true;
  if (layout) {
    layout.innerHTML = `<div class="error-card" style="grid-column: 1 / -1; margin-inline: auto;">
      <p class="error-code">404</p>
      <h1>Writeup Not Found</h1>
      <p>${escapeHtml(message)}</p>
      <div class="error-actions">
        <a class="btn btn-primary" href="blog.html">Browse All Writeups</a>
        <a class="btn btn-secondary" href="index.html">Back to Portfolio</a>
      </div>
    </div>`;
  }
}

async function initPostReader() {
  initReadingProgress();

  const params = new URLSearchParams(window.location.search);
  const slug = (params.get("slug") || "").trim();
  if (!slug || !/^[a-z0-9-]+$/i.test(slug)) {
    renderMissingState("No valid writeup slug was provided in the URL.");
    return;
  }

  const posts = await loadPostsIndex();
  const idx = posts.findIndex((p) => p.slug === slug);
  if (idx === -1) {
    renderMissingState(`Could not find a writeup matching "${slug}".`);
    return;
  }

  const post = posts[idx];
  let mdText = "";
  try {
    const res = await fetch(post.file || `posts/${encodeURIComponent(slug)}.md`, { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    mdText = await res.text();
  } catch {
    renderMissingState("The Markdown file for this writeup could not be loaded.");
    return;
  }

  const { body } = parseFrontmatter(mdText);
  const { html, headings } = renderMarkdown(body);

  document.title = `${post.title} — Prashant Nagare`;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && post.summary) metaDesc.setAttribute("content", post.summary);

  const catEl = document.getElementById("article-category");
  const titleEl = document.getElementById("article-title");
  const sumEl = document.getElementById("article-summary");
  const dateEl = document.getElementById("article-date");
  const readEl = document.getElementById("article-reading-time");
  const sevEl = document.getElementById("article-severity");
  const tagsEl = document.getElementById("article-tags");
  const contentEl = document.getElementById("article-content");
  const tocSidebar = document.getElementById("toc-sidebar");
  const tocList = document.getElementById("toc-list");
  const shareBtn = document.getElementById("share-post-btn");
  const postNav = document.getElementById("post-nav");

  if (catEl) {
    catEl.textContent = post.category;
    catEl.className = `pill ${severityPillClass(post.severity)}`;
  }
  if (titleEl) titleEl.textContent = post.title;
  if (sumEl) sumEl.textContent = post.summary;
  if (dateEl) dateEl.textContent = formatDate(post.date);
  if (readEl) readEl.textContent = `${post.readingTime} min read`;
  if (sevEl) sevEl.textContent = `Severity: ${post.severity || "INFO"}`;

  if (tagsEl) {
    tagsEl.innerHTML = (post.tags || [])
      .map((t) => `<a class="tag-btn" href="blog.html?tag=${encodeURIComponent(t)}">#${escapeHtml(t)}</a>`)
      .join("");
  }

  if (contentEl) {
    contentEl.innerHTML = html;
    bindCodeCopyButtons(contentEl);
  }

  if (tocSidebar && tocList) {
    if (headings.length) {
      tocList.innerHTML = headings
        .map(
          (h) =>
            `<li class="toc-depth-${h.level}"><a href="#${escapeHtml(h.id)}">${escapeHtml(h.text)}</a></li>`
        )
        .join("");
      tocSidebar.hidden = false;
      initTocHighlight(headings);
    } else {
      tocSidebar.hidden = true;
    }
  }

  if (shareBtn) {
    shareBtn.addEventListener("click", () => {
      copyText(window.location.href, "Article link copied");
    });
  }

  if (postNav) {
    const newer = idx > 0 ? posts[idx - 1] : null;
    const older = idx < posts.length - 1 ? posts[idx + 1] : null;
    const cards = [];
    if (newer) {
      cards.push(
        `<a class="post-nav-card" href="post.html?slug=${encodeURIComponent(newer.slug)}">
          <span class="post-nav-label">← Newer Writeup</span>
          <span class="post-nav-title">${escapeHtml(newer.title)}</span>
        </a>`
      );
    } else {
      cards.push(`<div></div>`);
    }
    if (older) {
      cards.push(
        `<a class="post-nav-card" href="post.html?slug=${encodeURIComponent(older.slug)}" style="text-align: right;">
          <span class="post-nav-label">Older Writeup →</span>
          <span class="post-nav-title">${escapeHtml(older.title)}</span>
        </a>`
      );
    }
    postNav.innerHTML = cards.join("");
  }
}

document.addEventListener("DOMContentLoaded", initPostReader);
