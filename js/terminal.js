/* Interactive hero terminal: reaperg0d@sec-ops:~$ */

import { escapeHtml, toggleTheme } from "./shared.js";

const PROMPT_TEXT = "reaperg0d@sec-ops:~$";

const COMMANDS = {
  help: () => [
    `<span class="t-key">Available commands:</span>`,
    `  <span class="t-ok">whoami</span>    — Profile summary & current role`,
    `  <span class="t-ok">impact</span>    — Verified enterprise VM outcomes`,
    `  <span class="t-ok">certs</span>     — Security certifications`,
    `  <span class="t-ok">projects</span>  — Flagship platforms & GitHub builds`,
    `  <span class="t-ok">skills</span>    — Security & automation stack`,
    `  <span class="t-ok">writeups</span>  — Jump to security blog archive`,
    `  <span class="t-ok">contact</span>   — Reach out / social channels`,
    `  <span class="t-ok">theme</span>     — Toggle dark / light theme`,
    `  <span class="t-ok">clear</span>     — Clear terminal buffer`,
  ].join("\n"),

  whoami: () => [
    `<span class="t-key">name:</span>     Prashant Nagare`,
    `<span class="t-key">role:</span>     Systems Engineer — Enterprise VM @ TCS`,
    `<span class="t-key">exp:</span>      5+ years in Cybersecurity`,
    `<span class="t-key">location:</span> Pune, India`,
    `<span class="t-key">focus:</span>    Qualys VMDR · Nessus · AppSec · Automation`,
    `<span class="t-muted">"If a workflow gets emailed twice, it deserves an API."</span>`,
  ].join("\n"),

  impact: () => [
    `<span class="t-ok">[OK]</span> Assets Managed:     <span class="t-key">~3,300</span> (Qualys VMDR, Cloud Agents, Nessus)`,
    `<span class="t-ok">[OK]</span> Critical Backlog:   <span class="t-warn">38%</span> -> <span class="t-ok">&lt;8%</span> (risk-based remediation)`,
    `<span class="t-ok">[OK]</span> Client Recognition: <span class="t-key">6</span> automation initiatives delivered`,
    `<span class="t-ok">[OK]</span> Compliance:         Quarterly PCI ASV external assessments`,
  ].join("\n"),

  certs: () => [
    `  <span class="t-ok">✓</span> <span class="t-key">CEH</span>    — Certified Ethical Hacker (EC-Council)`,
    `  <span class="t-ok">✓</span> <span class="t-key">CAP</span>    — Certified AppSec Practitioner (TheSecOpsGroup)`,
    `  <span class="t-ok">✓</span> <span class="t-key">AZ-500</span> — Azure Security Engineer Associate (Microsoft)`,
    `  <span class="t-ok">✓</span> <span class="t-key">CYBER</span>  — Introduction to Cyber Security (Infosys Springboard)`,
  ].join("\n"),

  projects: () => [
    `  <span class="t-key">01. VM-Flow</span>           Enterprise VM Platform (vm-flow.netlify.app)`,
    `  <span class="t-key">02. Rescan Portal</span>     Qualys API Self-Service Validation`,
    `  <span class="t-key">03. PulseTrack</span>        Rust + WASM + Netlify Blobs Tracker`,
    `  <span class="t-key">04. ExpressiveWidgets</span> 24 Material 3 Android Widgets (Java)`,
    `  <span class="t-key">05. JobScout Pro</span>      Scraping + Deduplication + Kanban`,
    `  <span class="t-key">06. Plasma AI Quota</span>   KDE Plasma 6 Panel Widget (QML)`,
  ].join("\n"),

  skills: () => [
    `<span class="t-key">VM & Governance:</span> Qualys VMDR, Cloud Agents, Tenable Nessus, PCI ASV`,
    `<span class="t-key">Offensive/AppSec:</span> Ethical Hacking, Pentesting, Bug Bounty, SAST/DAST`,
    `<span class="t-key">Enterprise Ops:</span>  ServiceNow, Splunk, Linux (Kali & Distros), Windows`,
    `<span class="t-key">Automation:</span>      Python, Qualys APIs, Bash, PowerShell, Web Builds`,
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

function initTerminal() {
  const body = document.getElementById("terminal-body");
  const form = document.getElementById("terminal-form");
  const input = document.getElementById("terminal-input");
  const chips = document.querySelectorAll("[data-term-cmd]");
  if (!body || !form || !input) return;

  const history = [];
  let historyIdx = -1;

  const appendEntry = (cmd, htmlOutput) => {
    const entry = document.createElement("div");
    entry.className = "term-entry";

    const cmdLine = document.createElement("div");
    cmdLine.className = "term-cmd-line";
    cmdLine.innerHTML = `<span class="term-prompt">${escapeHtml(PROMPT_TEXT)}</span><span>${escapeHtml(cmd)}</span>`;
    entry.appendChild(cmdLine);

    if (htmlOutput !== null) {
      const out = document.createElement("div");
      out.className = "term-output";
      out.innerHTML = htmlOutput;
      entry.appendChild(out);
    }

    body.appendChild(entry);
    body.scrollTop = body.scrollHeight;
  };

  const runCommand = (rawCmd) => {
    const cmd = rawCmd.trim();
    if (!cmd) return;
    history.push(cmd);
    historyIdx = history.length;

    const normalized = cmd.toLowerCase();
    if (normalized === "clear") {
      body.innerHTML = "";
      appendEntry("help", `<span class="t-muted">Buffer cleared. Type 'help' to list commands.</span>`);
      return;
    }

    const handler = COMMANDS[normalized];
    if (handler) {
      appendEntry(cmd, handler());
    } else {
      appendEntry(
        cmd,
        `<span class="t-err">command not found:</span> ${escapeHtml(cmd)}\n<span class="t-muted">Type 'help' for available commands.</span>`
      );
    }
  };

  // Seed initial status readout
  appendEntry("whoami && status", `${COMMANDS.whoami()}\n\n<span class="t-ok">[READY]</span> Type <span class="t-key">help</span> or click a chip below.`);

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
