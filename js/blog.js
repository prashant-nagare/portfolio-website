/* Writeups archive page: search, category pills, tag filtering, URL state sync */

import { escapeHtml, formatDate, loadPostsIndex, severityPillClass } from "./shared.js";

async function initBlog() {
  const grid = document.getElementById("posts-grid");
  const searchInput = document.getElementById("blog-search");
  const categoryBar = document.getElementById("category-filters");
  const resultsMeta = document.getElementById("results-meta");
  const activeTagBar = document.getElementById("active-tag-bar");
  const activeTagLabel = document.getElementById("active-tag-label");
  const clearTagBtn = document.getElementById("clear-tag-btn");
  const emptyState = document.getElementById("blog-empty");
  const resetBtn = document.getElementById("reset-filters-btn");
  if (!grid) return;

  const posts = await loadPostsIndex();
  const params = new URLSearchParams(window.location.search);

  let state = {
    q: params.get("q") || "",
    category: params.get("category") || "All",
    tag: params.get("tag") || "",
  };

  if (searchInput) searchInput.value = state.q;

  const categories = ["All", ...new Set(posts.map((p) => p.category).filter(Boolean))];
  if (!categories.includes(state.category)) state.category = "All";

  const syncUrl = () => {
    const next = new URLSearchParams();
    if (state.q.trim()) next.set("q", state.q.trim());
    if (state.category !== "All") next.set("category", state.category);
    if (state.tag) next.set("tag", state.tag);
    const qs = next.toString();
    const newUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState({}, "", newUrl);
  };

  const renderCategories = () => {
    if (!categoryBar) return;
    categoryBar.innerHTML = categories
      .map(
        (cat) =>
          `<button type="button" class="filter-btn" data-category="${escapeHtml(cat)}" aria-pressed="${String(
            state.category === cat
          )}">${escapeHtml(cat)}</button>`
      )
      .join("");
  };

  const renderPosts = () => {
    const q = state.q.trim().toLowerCase();
    const filtered = posts.filter((p) => {
      if (state.category !== "All" && p.category !== state.category) return false;
      if (state.tag && !(p.tags || []).includes(state.tag)) return false;
      if (q) {
        const haystack = `${p.title} ${p.summary} ${p.category} ${(p.tags || []).join(" ")}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (resultsMeta) {
      resultsMeta.textContent = `${filtered.length} of ${posts.length} writeup${posts.length === 1 ? "" : "s"}`;
    }

    if (activeTagBar && activeTagLabel) {
      activeTagBar.hidden = !state.tag;
      activeTagLabel.textContent = state.tag;
    }

    if (!filtered.length) {
      grid.innerHTML = "";
      if (emptyState) emptyState.hidden = false;
      return;
    }

    if (emptyState) emptyState.hidden = true;
    grid.innerHTML = filtered
      .map((post) => {
        const href = `post.html?slug=${encodeURIComponent(post.slug)}`;
        const pillCls = severityPillClass(post.severity);
        const tagsHtml = (post.tags || [])
          .map(
            (t) =>
              `<button type="button" class="tag-btn" data-filter-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`
          )
          .join("");

        return `<article class="post-card">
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
  };

  renderCategories();
  renderPosts();

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      state.q = searchInput.value;
      syncUrl();
      renderPosts();
    });
  }

  if (categoryBar) {
    categoryBar.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-category]");
      if (!btn) return;
      state.category = btn.dataset.category;
      renderCategories();
      syncUrl();
      renderPosts();
    });
  }

  grid.addEventListener("click", (e) => {
    const tagBtn = e.target.closest("[data-filter-tag]");
    if (!tagBtn) return;
    state.tag = tagBtn.dataset.filterTag;
    syncUrl();
    renderPosts();
  });

  if (clearTagBtn) {
    clearTagBtn.addEventListener("click", () => {
      state.tag = "";
      syncUrl();
      renderPosts();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      state = { q: "", category: "All", tag: "" };
      if (searchInput) searchInput.value = "";
      renderCategories();
      syncUrl();
      renderPosts();
    });
  }
}

document.addEventListener("DOMContentLoaded", initBlog);
