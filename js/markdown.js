/* Safe zero-dependency Markdown parser + lightweight syntax highlighter */

import { escapeHtml } from "./shared.js";

function sanitizeUrl(url) {
  const trimmed = String(url || "").trim();
  if (!trimmed) return "#";
  if (trimmed.startsWith("#") || trimmed.startsWith("/") || trimmed.startsWith("./") || trimmed.startsWith("../")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed, window.location.origin);
    if (["http:", "https:", "mailto:"].includes(parsed.protocol)) {
      return trimmed;
    }
  } catch {
    return "#";
  }
  return "#";
}

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-") || "section";
}

export function parseFrontmatter(raw) {
  const normalized = String(raw || "").replace(/\r\n/g, "\n");
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) return { meta: {}, body: normalized };

  const meta = {};
  for (const line of match[1].split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes(":")) continue;
    const idx = trimmed.indexOf(":");
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim();

    if (val.startsWith("[") && val.endsWith("]")) {
      meta[key] = val
        .slice(1, -1)
        .split(",")
        .map((s) => s.trim().replace(/^["']|["']$/g, ""))
        .filter(Boolean);
    } else if (val === "true" || val === "false") {
      meta[key] = val === "true";
    } else {
      meta[key] = val.replace(/^["']|["']$/g, "");
    }
  }
  return { meta, body: match[2].trim() };
}

function highlightCode(rawCode, lang) {
  const l = String(lang || "").toLowerCase();
  const escaped = escapeHtml(rawCode);

  if (["python", "py"].includes(l)) {
    return escaped.replace(
      /(#.*$)|(&quot;(?:\\.|[^&]|&(?!quot;))*&quot;|&#39;(?:\\.|[^&]|&(?!#39;))*&#39;)|(\b(?:from|import|def|class|return|if|elif|else|for|while|in|and|or|not|with|as|try|except|raise|True|False|None|is)\b)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*(?=\())/gm,
      (m, com, str, kw, num, fn) => {
        if (com) return `<span class="tok-com">${com}</span>`;
        if (str) return `<span class="tok-str">${str}</span>`;
        if (kw) return `<span class="tok-kw">${kw}</span>`;
        if (num) return `<span class="tok-num">${num}</span>`;
        if (fn) return `<span class="tok-fn">${fn}</span>`;
        return m;
      }
    );
  }

  if (["bash", "sh", "shell"].includes(l)) {
    return escaped.replace(
      /(#.*$)|(&quot;[^&]*&quot;|&#39;[^&]*&#39;)|(\b(?:openssl|grep|curl|python3|git|cd|export|echo|sudo|rpm|apt)\b)|(\s-{1,2}[A-Za-z0-9-]+)/gm,
      (m, com, str, kw, flag) => {
        if (com) return `<span class="tok-com">${com}</span>`;
        if (str) return `<span class="tok-str">${str}</span>`;
        if (kw) return `<span class="tok-fn">${kw}</span>`;
        if (flag) return `<span class="tok-num">${flag}</span>`;
        return m;
      }
    );
  }

  if (l === "http") {
    return escaped
      .replace(/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/gm, `<span class="tok-kw">$1</span>`)
      .replace(/^([A-Za-z-]+)(:)/gm, `<span class="tok-key">$1</span>$2`)
      .replace(/(&quot;[^&]*&quot;)/g, `<span class="tok-str">$1</span>`);
  }

  if (["json", "yaml", "yml"].includes(l)) {
    return escaped
      .replace(/(#.*$)/gm, `<span class="tok-com">$1</span>`)
      .replace(/^(\s*[A-Za-z0-9_.-]+)(:)/gm, `<span class="tok-key">$1</span>$2`)
      .replace(/(&quot;[^&]*&quot;)(?=\s*:)/g, `<span class="tok-key">$1</span>`)
      .replace(/:\s*(&quot;[^&]*&quot;)/g, `: <span class="tok-str">$1</span>`)
      .replace(/\b(true|false|null)\b/g, `<span class="tok-kw">$1</span>`)
      .replace(/\b(\d+(?:\.\d+)?)\b/g, `<span class="tok-num">$1</span>`);
  }

  if (["js", "javascript", "ts", "typescript", "sql"].includes(l)) {
    return escaped.replace(
      /(\/\/.*$|--.*$)|(&quot;[^&]*&quot;|&#39;[^&]*&#39;)|(\b(?:const|let|var|function|return|async|await|if|else|for|of|import|export|SELECT|FROM|WHERE|AND|OR|JOIN|INSERT|UPDATE)\b)|(\b\d+(?:\.\d+)?\b)/gm,
      (m, com, str, kw, num) => {
        if (com) return `<span class="tok-com">${com}</span>`;
        if (str) return `<span class="tok-str">${str}</span>`;
        if (kw) return `<span class="tok-kw">${kw}</span>`;
        if (num) return `<span class="tok-num">${num}</span>`;
        return m;
      }
    );
  }

  return escaped;
}

function renderInline(rawText) {
  // Extract inline code spans first so formatting rules do not run inside code
  const codeTokens = [];
  let text = escapeHtml(rawText).replace(/`([^`]+)`/g, (_, code) => {
    const token = `\u0000CODE${codeTokens.length}\u0000`;
    codeTokens.push(`<code>${code}</code>`);
    return token;
  });

  // Links: [label](url)
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
    const safeHref = escapeHtml(sanitizeUrl(url.replace(/&amp;/g, "&")));
    const isExternal = /^https?:\/\//i.test(safeHref);
    const extra = isExternal ? ` target="_blank" rel="noopener noreferrer"` : "";
    return `<a href="${safeHref}"${extra}>${label}</a>`;
  });

  // Bold, italic, strikethrough
  text = text
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/~~([^~]+)~~/g, "<del>$1</del>");

  // Restore inline code
  return text.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeTokens[Number(idx)] || "");
}

function splitTableRow(line) {
  const cleaned = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return cleaned.split("|").map((cell) => cell.trim());
}

export function renderMarkdown(md) {
  const lines = String(md || "").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  const headings = [];
  const usedIds = new Map();

  const makeHeadingId = (raw) => {
    const base = slugify(raw.replace(/`|\*|\|/g, ""));
    const count = usedIds.get(base) || 0;
    usedIds.set(base, count + 1);
    return count === 0 ? base : `${base}-${count}`;
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // Blank line
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Fenced code block
    const fenceMatch = line.match(/^```([\w-]*)\s*$/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || "text";
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].match(/^```\s*$/)) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1; // skip closing fence
      const rawCode = codeLines.join("\n");
      const highlighted = highlightCode(rawCode, lang);
      out.push(
        `<div class="code-block">
          <div class="code-block-header">
            <span class="code-lang">${escapeHtml(lang)}</span>
            <button type="button" class="copy-code-btn">Copy</button>
          </div>
          <pre><code data-raw-code="${escapeHtml(rawCode)}">${highlighted}</code></pre>
        </div>`
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line.trim())) {
      out.push("<hr />");
      i += 1;
      continue;
    }

    // Headings
    const hMatch = line.match(/^(#{2,4})\s+(.*)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      const rawTitle = hMatch[2].trim();
      const id = makeHeadingId(rawTitle);
      if (level <= 3) {
        headings.push({ level, id, text: rawTitle.replace(/\*\*|`/g, "") });
      }
      out.push(
        `<h${level} id="${escapeHtml(id)}">${renderInline(rawTitle)}<a class="heading-anchor" href="#${escapeHtml(id)}" aria-label="Link to section">#</a></h${level}>`
      );
      i += 1;
      continue;
    }

    // Blockquote or GitHub callout
    if (line.trim().startsWith(">")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      const calloutMatch = quoteLines[0]?.match(/^\[!(NOTE|TIP|WARNING|IMPORTANT)\]\s*$/i);
      if (calloutMatch) {
        const kind = calloutMatch[1].toLowerCase();
        const bodyText = quoteLines.slice(1).join(" ").trim();
        out.push(
          `<div class="callout callout-${escapeHtml(kind)}" role="note">
            <span class="callout-title">${escapeHtml(kind)}</span>
            <p>${renderInline(bodyText)}</p>
          </div>`
        );
      } else {
        out.push(`<blockquote><p>${renderInline(quoteLines.join(" ").trim())}</p></blockquote>`);
      }
      continue;
    }

    // Pipe table
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1])
    ) {
      const headers = splitTableRow(line);
      i += 2; // skip header + separator
      const rows = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      const thead = headers.map((h) => `<th>${renderInline(h)}</th>`).join("");
      const tbody = rows
        .map((r) => `<tr>${headers.map((_, idx) => `<td>${renderInline(r[idx] || "")}</td>`).join("")}</tr>`)
        .join("");
      out.push(`<div class="table-wrap"><table><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table></div>`);
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i += 1;
      }
      out.push(`<ul>${items.map((item) => `<li>${renderInline(item)}</li>`).join("")}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i += 1;
      }
      out.push(`<ol>${items.map((item) => `<li>${renderInline(item)}</li>`).join("")}</ol>`);
      continue;
    }

    // Paragraph
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].startsWith("#") &&
      !lines[i].startsWith(">") &&
      !lines[i].startsWith("```") &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^(-{3,}|\*{3,}|_{3,})\s*$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length) {
      out.push(`<p>${renderInline(paraLines.join(" "))}</p>`);
    }
  }

  return { html: out.join("\n"), headings };
}
