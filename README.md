# Prashant Nagare — Cybersecurity Portfolio & Writeups

A fast, zero-build cybersecurity portfolio website and Markdown-powered technical writeups blog designed for instant deployment on **Netlify**.

## Features

- **Tactical Obsidian & Signal Emerald theme** with a persisted light/dark mode toggle (`js/theme-init.js` prevents flash on load).
- **Interactive terminal** (`prashant@sec-ops:~$`) with quick-command chips (`whoami`, `impact`, `certs`, `projects`, `skills`, `writeups`, `contact`, `theme`, `clear`) and arrow-key history.
- **Command Palette (`⌘K` / `Ctrl+K` / `/`)** built with the native `<dialog>` element to jump between sections, search blog writeups, or run quick actions.
- **Filterable Projects showcase** highlighting enterprise security platforms (`VM-Flow`, `Centralized Vulnerability Rescan & Validation Portal`), offensive research (`SecurityWiki`), and client-recognized automation (`Security Automation & Telemetry Suite`).
- **Markdown Security Blog** (`blog.html` + `post.html`) with live search, category/tag filters synced to URL parameters, reading progress bar, sticky TOC, syntax-highlighted code blocks with Copy buttons, callouts, and pipe tables.
- **Strict Security Headers** in `netlify.toml` (`script-src 'self'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`).
- **Netlify Forms Ready** contact form (`data-netlify="true"` with honeypot spam field).

## Directory Structure

```text
Portfolio-Website/
├── index.html              # Main portfolio page
├── blog.html               # Writeups archive with search & filters
├── post.html               # Markdown article reader
├── 404.html                # Custom cybersecurity 404 page
├── netlify.toml            # Netlify build, headers & redirects config
├── favicon.svg / og-card.svg
├── feed.xml                # Auto-generated RSS 2.0 feed
├── sitemap.xml             # Auto-generated sitemap
├── css/
│   ├── tokens.css          # Theme variables & typography
│   ├── main.css            # Portfolio & shared component styles
│   └── blog.css            # Archive, reader & Markdown prose styles
├── js/
│   ├── theme-init.js       # Pre-paint theme loader
│   ├── shared.js           # Nav, theme toggle, command palette, toast
│   ├── terminal.js         # Hero interactive terminal
│   ├── portfolio.js        # Project filters, writeup preview & Netlify form
│   ├── markdown.js         # XSS-safe Markdown parser + syntax highlighter
│   ├── blog.js             # Blog search & filtering
│   └── post.js             # Article renderer, TOC & progress bar
├── posts/
│   ├── index.json          # Auto-generated post manifest
│   └── *.md                # Writeup Markdown files
└── scripts/
    └── build-posts.py      # Zero-dependency Python 3 manifest/RSS/sitemap generator
```

## Local Preview

No Node.js or build toolchain is required. From this folder, run:

```bash
python3 -m http.server 8080
```

Then open `http://127.0.0.1:8080/`.

## Adding a New Writeup

1. Create a new `.md` file inside `posts/` (e.g., `posts/my-new-writeup.md`) using this frontmatter format:

```markdown
---
title: Your Writeup Title
date: 2026-12-20
category: Vulnerability Management
tags: [Qualys, Python, CVSS]
severity: HIGH
summary: A concise one-sentence summary shown on cards and RSS feeds.
featured: true
---

Your Markdown content here...
```

2. Regenerate `posts/index.json`, `feed.xml`, and `sitemap.xml`:

```bash
python3 scripts/build-posts.py
```

3. Preview locally and commit/push to deploy.

## Deploying to Netlify

1. Connect this repository to a new Netlify site (or run `netlify deploy --prod` from the CLI).
2. Publish directory is `.` (already configured in `netlify.toml` with no build step needed).
3. To enable the contact form: open **Forms → Enable form detection** in your Netlify project dashboard, then trigger a redeploy.
4. Keep `.netlify` in `.gitignore` (already included).
