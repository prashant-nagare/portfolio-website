/* Interactive hero terminal: prashant@sec-ops:~$ */

import { escapeHtml, toggleTheme } from "./shared.js";

const PROMPT_TEXT = "prashant@sec-ops:~$";

const COMMANDS = {
  help: () => [
    `<span class="t-key">Available commands:</span>`,
    `  <span class="t-ok">whoami</span>    — Profile summary & current role`,
    `  <span class="t-ok">scan</span>      — Run live portfolio security check`,
    `  <span class="t-ok">impact</span>    — Core focus areas & recognition`,
    `  <span class="t-ok">certs</span>     — Security certifications`,
    `  <span class="t-ok">projects</span>  — Cybersecurity platforms & research`,
    `  <span class="t-ok">skills</span>    — Offensive, VM & automation stack`,
    `  <span class="t-ok">writeups</span>  — Jump to security blog archive`,
    `  <span class="t-ok">contact</span>   — Email & social channels`,
    `  <span class="t-ok">theme</span>     — Toggle dark / light theme`,
    `  <span class="t-ok">clear</span>     — Clear terminal buffer`,
  ].join("\n"),

  whoami: () => [
    `<span class="t-key">name:</span>     Prashant Nagare`,
    `<span class="t-key">title:</span>    Cybersecurity Engineer · Pentester · Bug Bounty Hunter`,
    `<span class="t-key">role:</span>     Systems Engineer @ Tata Consultancy Services`,
    `<span class="t-key">exp:</span>      5+ years in Cybersecurity`,
    `<span class="t-key">location:</span> Pune, India`,
    `<span class="t-muted">"Think like an attacker. Engineer defense at scale."</span>`,
  ].join("\n"),

  impact: () => [
    `<span class="t-ok">[OK]</span> Offensive Focus:    Pentesting, Bug Bounty & Web/API Security`,
    `<span class="t-ok">[OK]</span> Enterprise Defense: Qualys VMDR, Cloud Agents & Tenable Nessus`,
    `<span class="t-ok">[OK]</span> Recognition:        Client-recognized security automation`,
    `<span class="t-ok">[OK]</span> Compliance:         Quarterly PCI ASV external assessments`,
  ].join("\n"),

  certs: () => [
    `  <span class="t-ok">✓</span> <span class="t-key">CEH</span>    — Certified Ethical Hacker (EC-Council)`,
    `  <span class="t-ok">✓</span> <span class="t-key">CAP</span>    — Certified AppSec Practitioner (TheSecOpsGroup)`,
    `  <span class="t-ok">✓</span> <span class="t-key">AZ-500</span> — Azure Security Engineer Associate (Microsoft)`,
  ].join("\n"),

  projects: () => [
    `  <span class="t-key">01. VM-Flow</span>                  Enterprise VM Platform (vm-flow.netlify.app)`,
    `  <span class="t-key">02. Rescan Portal</span>            Qualys API Self-Service Validation`,
    `  <span class="t-key">03. SecurityWiki</span>             Offensive Research & Findings Lab`,
    `  <span class="t-key">04. Automation Suite</span>         Python & API Telemetry Workflows`,
  ].join("\n"),

  skills: () => [
    `<span class="t-key">Offensive:</span>  Pentesting, Bug Bounty, Web/API Sec, Burp Suite, OWASP`,
    `<span class="t-key">VM & GRC:</span>   Qualys VMDR, Cloud Agents, Tenable Nessus, PCI DSS/ASV`,
    `<span class="t-key">Enterprise:</span> ServiceNow CMDB, Splunk, Linux (Kali), Windows Server`,
    `<span class="t-key">Automation:</span> Python, Qualys APIs, REST/XML, Bash, PowerShell`,
  ].join("\n"),

  writeups: () => {
    window.setTimeout(() => {
      window.location.href = "blog.html";
    }, 450);
    return `<span class="t-ok">Navigating to /blog.html ...</span>`;
  },

  contact: () => [
    `<span class="t-key">email:</span>    prashantknagare@gmail.com`,
    `<span class="t-key">github:</span>   github.com/prashant-nagare`,
    `<span class="t-key">linkedin:</span> linkedin.com/in/prashant-nagare`,
    `<span class="t-key">medium:</span>   medium.com/@reaperg0d`,
    `<span class="t-key">x:</span>        x.com/iprashantnagare`,
  ].join("\n"),

  theme: () => {
    const next = toggleTheme();
    return `<span class="t-ok">Theme updated -> ${escapeHtml(next)}</span>`;
  },
};

const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const SCAN_LINES = [
  `<span class="t-muted">[..] Initializing portfolio posture check...</span>`,
  `<span class="t-ok">[PASS]</span> Content-Security-Policy  <span class="t-key">script-src 'self'</span>`,
  `<span class="t-ok">[PASS]</span> X-Frame-Options          <span class="t-key">DENY</span>`,
  `<span class="t-ok">[PASS]</span> X-Content-Type-Options   <span class="t-key">nosniff</span>`,
  `<span class="t-ok">[PASS]</span> Referrer-Policy          <span class="t-key">strict-origin-when-cross-origin</span>`,
  `<span class="t-ok">[PASS]</span> Markdown Renderer        <span class="t-key">XSS-escaped + URL allowlist</span>`,
  `<span class="t-ok">[DONE]</span> Posture verified · <span class="t-ok">0 critical findings</span>`,
];

function initTerminal() {
  const body = document.getElementById("terminal-body");
  const form = document.getElementById("terminal-form");
  const input = document.getElementById("terminal-input");
  const chips = document.querySelectorAll("[data-term-cmd]");
  if (!body || !form || !input) return;

  const history = [];
  let historyIdx = -1;
  let activeStreamId = 0;

  const createEntry = (cmd) => {
    const entry = document.createElement("div");
    entry.className = "term-entry";

    const cmdLine = document.createElement("div");
    cmdLine.className = "term-cmd-line";
    cmdLine.innerHTML = `<span class="term-prompt">${escapeHtml(PROMPT_TEXT)}</span><span>${escapeHtml(cmd)}</span>`;
    entry.appendChild(cmdLine);

    const out = document.createElement("div");
    out.className = "term-output";
    entry.appendChild(out);

    body.appendChild(entry);
    body.scrollTop = body.scrollHeight;
    return out;
  };

  const appendEntry = (cmd, htmlOutput) => {
    const out = createEntry(cmd);
    if (htmlOutput !== null) {
      out.innerHTML = htmlOutput;
    }
    body.scrollTop = body.scrollHeight;
  };

  const streamEntry = (cmd, lines, intervalMs = 110) => {
    const myStream = ++activeStreamId;
    const out = createEntry(cmd);
    if (REDUCED_MOTION) {
      out.innerHTML = lines.join("\n");
      body.scrollTop = body.scrollHeight;
      return;
    }

    lines.forEach((line, idx) => {
      window.setTimeout(() => {
        if (myStream !== activeStreamId) return;
        const span = document.createElement("div");
        span.className = "term-line-in";
        span.innerHTML = line || "&nbsp;";
        out.appendChild(span);
        body.scrollTop = body.scrollHeight;
      }, idx * intervalMs);
    });
  };

  const runCommand = (rawCmd) => {
    const cmd = rawCmd.trim();
    if (!cmd) return;
    history.push(cmd);
    historyIdx = history.length;

    const normalized = cmd.toLowerCase();
    if (normalized === "clear") {
      activeStreamId += 1;
      body.innerHTML = "";
      appendEntry("help", `<span class="t-muted">Buffer cleared. Type 'help' to list commands.</span>`);
      return;
    }

    if (normalized === "scan") {
      streamEntry(cmd, SCAN_LINES, 140);
      return;
    }

    const handler = COMMANDS[normalized];
    if (handler) {
      streamEntry(cmd, handler().split("\n"), 45);
    } else {
      appendEntry(
        cmd,
        `<span class="t-err">command not found:</span> ${escapeHtml(cmd)}\n<span class="t-muted">Type 'help' for available commands.</span>`
      );
    }
  };

  // Seed staggered animated boot readout
  const bootLines = [
    ...COMMANDS.whoami().split("\n"),
    "",
    `<span class="t-ok">[READY]</span> Type <span class="t-key">help</span> or run <span class="t-key">scan</span> below.`,
  ];
  streamEntry("whoami && status", bootLines, 90);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    runCommand(input.value);
    input.value = "";
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp") {
      if (!history.length) return;
      e.preventDefault();
      historyIdx = Math.max(0, historyIdx - 1);
      input.value = history[historyIdx] || "";
    } else if (e.key === "ArrowDown") {
      if (!history.length) return;
      e.preventDefault();
      historyIdx = Math.min(history.length, historyIdx + 1);
      input.value = history[historyIdx] || "";
    }
  });

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      runCommand(chip.dataset.termCmd || "");
      input.focus();
    });
  });
}

document.addEventListener("DOMContentLoaded", initTerminal);
