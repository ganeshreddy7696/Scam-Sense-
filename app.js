(() => {
  "use strict";

  const STORAGE_KEYS = {
    users: "scamSenseUsers",
    session: "scamSenseSession",
    scans: "scamSenseScans",
    theme: "scamSenseTheme"
  };

  const samples = {
    job: "Congratulations! You are selected for a work-from-home internship with a guaranteed salary of ₹35,000. No interview required. Pay a ₹999 registration fee today to confirm your position. Offer expires in 30 minutes.",
    bank: "ALERT: Your bank account will be blocked today. Verify your account immediately and share your OTP and card details at http://bank-secure-example.test to avoid suspension.",
    prize: "Congratulations! Your mobile number has won ₹25,00,000 in our lucky draw. Claim your prize now. Pay a small processing fee to release the amount."
  };

  const rules = [
    {
      id: "payment", weight: 28, label: "Upfront payment or fee",
      explanation: "Legitimate employers and prize providers should not ask you to pay an unexpected fee to receive a job or reward.",
      advice: "Do not pay registration, processing, training or release fees. Verify the organisation using its official contact details.",
      patterns: [
        /\b(?:registration|processing|application|security|training|joining|verification)\s+fee\b/gi,
        /\bpay\s+(?:a\s+)?(?:₹|rs\.?|inr)\s?[\d,]+/gi,
        /\b(?:send|transfer|deposit|pay)\s+(?:the\s+)?(?:money|amount|fee|payment)\b/gi,
        /\bupfront\s+payment\b/gi,
        /\bpay\s+now\b/gi
      ]
    },
    {
      id: "urgency", weight: 17, label: "Urgent deadline or pressure",
      explanation: "Scam messages often pressure people to act quickly so they do not have time to verify the claim.",
      advice: "Pause. Do not let a countdown or threat rush your decision. Contact the organisation independently.",
      patterns: [
        /\b(?:within|in the next)\s+\d+\s*(?:minutes?|hours?|days?)\b/gi,
        /\b(?:act now|hurry|immediately|urgent|limited time|expires today|last chance|final warning)\b/gi,
        /\b(?:account will be blocked|account suspended|avoid suspension)\b/gi
      ]
    },
    {
      id: "job", weight: 22, label: "Unrealistic job or internship promise",
      explanation: "Guaranteed selection, unusually high pay or claims that no interview is needed can be warning signs, especially when paired with a fee.",
      advice: "Check the vacancy on the company's official careers page. Never rely only on a forwarded message or recruiter-provided link.",
      patterns: [
        /\bno interview required\b/gi,
        /\bwithout (?:any )?interview\b/gi,
        /\bguaranteed (?:job|salary|selection|placement|income)\b/gi,
        /\bselected (?:for|as) (?:the )?(?:job|internship|position)\b/gi,
        /\bwork[- ]from[- ]home\b/gi
      ]
    },
    {
      id: "link", weight: 20, label: "Link or website needs verification",
      explanation: "Unexpected links can lead to fake login pages, payment pages or downloads. A link alone does not prove a message is a scam, but it should be checked carefully.",
      advice: "Do not open unexpected links. Visit the organisation's official website by typing its address yourself.",
      patterns: [
        /\bhttps?:\/\/[^\s<>"']+/gi,
        /\bwww\.[^\s<>"']+/gi,
        /\bbit\.ly\/[^\s<>"']+/gi,
        /\btinyurl\.com\/[^\s<>"']+/gi
      ]
    },
    {
      id: "credentials", weight: 35, label: "Sensitive information request",
      explanation: "Requests for OTPs, passwords, PINs or bank/card details are high-risk. Legitimate support staff should not ask you to disclose an OTP or password.",
      advice: "Never share an OTP, password, PIN or full card details. If you already shared them, contact your bank or service provider immediately through official channels.",
      patterns: [
        /\b(?:share|send|provide|tell us|enter)\s+(?:your\s+)?(?:otp|one[- ]time password|password|pin)\b/gi,
        /\b(?:otp|one[- ]time password|password|pin)\s+(?:is required|needed|to verify)\b/gi,
        /\b(?:bank|account|card)\s+details\b/gi,
        /\b(?:cvv|card number|net banking password)\b/gi
      ]
    },
    {
      id: "prize", weight: 24, label: "Unexpected prize or lottery claim",
      explanation: "Unexpected winnings or prizes that require a fee or personal information are a common scam pattern.",
      advice: "Do not pay to claim an unexpected prize. Verify the contest through the organiser's official website and published rules.",
      patterns: [
        /\b(?:you have won|you've won|won|winner|lucky draw|lottery|prize money|claim your prize)\b/gi,
        /\b(?:congratulations).{0,60}\b(?:prize|lottery|won|winner)\b/gi
      ]
    }
  ];

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const safeParse = (value, fallback) => {
    try { return value ? JSON.parse(value) : fallback; } catch { return fallback; }
  };
  const getUsers = () => safeParse(localStorage.getItem(STORAGE_KEYS.users), []);
  const getScans = () => safeParse(localStorage.getItem(STORAGE_KEYS.scans), []);
  const getSession = () => safeParse(localStorage.getItem(STORAGE_KEYS.session), null);
  const currentUser = () => {
    const session = getSession();
    return session ? getUsers().find(user => user.id === session.userId) || null : null;
  };
  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  function setPage(page) {
    const valid = ["home", "how", "scan", "history"].includes(page) ? page : "home";
    $$(".page-section").forEach(section => section.classList.toggle("active", section.dataset.section === valid));
    $$(".nav-link").forEach(link => link.classList.toggle("active", link.dataset.page === valid));
    $("#mainNav").classList.remove("open");
    $("#menuToggle").setAttribute("aria-expanded", "false");
    history.replaceState(null, "", `#${valid}`);
    if (valid === "history") renderHistory();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateAccountArea() {
    const user = currentUser();
    const area = $("#accountArea");
    if (!user) {
      area.innerHTML = '<button class="button button-small button-outline" id="openAuth">Login / Sign up</button>';
      $("#openAuth").addEventListener("click", () => openAuth("login"));
      return;
    }
    area.innerHTML = `<div class="user-menu"><button class="button button-small button-outline" id="userMenuButton">${escapeHTML(user.name.split(" ")[0])} ▾</button><button class="button button-small button-secondary" id="logoutButton">Logout</button></div>`;
    $("#logoutButton").addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEYS.session);
      updateAccountArea();
      renderHistory();
      showToast("You have logged out.");
    });
  }

  function openAuth(tab = "login") {
    $("#authModal").hidden = false;
    setAuthTab(tab);
    $("#authMessage").textContent = "";
    setTimeout(() => $("#authEmail").focus(), 50);
  }
  function closeAuth() { $("#authModal").hidden = true; }
  function setAuthTab(tab) {
    const signup = tab === "signup";
    $$(".auth-tab").forEach(button => button.classList.toggle("active", button.dataset.authTab === tab));
    $("#nameField").hidden = !signup;
    $("#authName").required = signup;
    $("#authPassword").autocomplete = signup ? "new-password" : "current-password";
    $("#authTitle").textContent = signup ? "Create your account" : "Welcome back";
    $(".modal-subtitle").textContent = signup ? "Create a local account to save your scan history." : "Sign in to keep your scan history on this device.";
    $("#authSubmit").textContent = signup ? "Create account" : "Login";
    $("#authMessage").textContent = "";
    $("#authForm").dataset.mode = tab;
  }

  function handleAuth(event) {
    event.preventDefault();
    const mode = $("#authForm").dataset.mode;
    const email = $("#authEmail").value.trim().toLowerCase();
    const password = $("#authPassword").value;
    const name = $("#authName").value.trim();
    const message = $("#authMessage");
    const users = getUsers();

    if (!email || !password || (mode === "signup" && !name)) {
      message.textContent = "Please complete all required fields.";
      return;
    }
    if (password.length < 6) {
      message.textContent = "Use a password with at least 6 characters.";
      return;
    }

    if (mode === "signup") {
      if (users.some(user => user.email === email)) {
        message.textContent = "An account with this email already exists. Please log in.";
        return;
      }
      const user = { id: makeId(), name, email, password, createdAt: new Date().toISOString() };
      users.push(user);
      localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
      localStorage.setItem(STORAGE_KEYS.session, JSON.stringify({ userId: user.id }));
      closeAuth();
      updateAccountArea();
      renderHistory();
      showToast("Account created on this device.");
    } else {
      const user = users.find(item => item.email === email && item.password === password);
      if (!user) {
        message.textContent = "Email or password is incorrect.";
        return;
      }
      localStorage.setItem(STORAGE_KEYS.session, JSON.stringify({ userId: user.id }));
      closeAuth();
      updateAccountArea();
      renderHistory();
      showToast(`Welcome back, ${user.name.split(" ")[0]}.`);
    }
  }

  function makeId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function analyzeMessage(input) {
    const message = input.trim();
    const matches = [];
    const occupied = [];

    rules.forEach(rule => {
      rule.patterns.forEach(pattern => {
        pattern.lastIndex = 0;
        let match;
        while ((match = pattern.exec(message)) !== null) {
          const start = match.index;
          const end = start + match[0].length;
          const overlaps = occupied.some(range => start < range.end && end > range.start);
          if (!overlaps && match[0].trim()) {
            matches.push({ start, end, phrase: match[0], ruleId: rule.id, label: rule.label, explanation: rule.explanation, advice: rule.advice, weight: rule.weight });
            occupied.push({ start, end });
          }
          if (match[0].length === 0) pattern.lastIndex++;
        }
      });
    });

    const matchedRuleIds = [...new Set(matches.map(item => item.ruleId))];
    const rawScore = matchedRuleIds.reduce((sum, id) => sum + (rules.find(rule => rule.id === id)?.weight || 0), 0);
    const score = Math.min(100, rawScore);
    const level = score >= 55 ? "High Risk" : score >= 25 ? "Medium Risk" : "Low Risk";
    const recommendations = [...new Set(matches.map(item => item.advice))];
    if (recommendations.length === 0) {
      recommendations.push("No common indicators were detected by this basic checker. This does not guarantee the message is safe.");
      recommendations.push("Verify the sender and any claims using an independent, official source before taking action.");
      recommendations.push("Do not share passwords, OTPs, PINs or financial details in response to an unexpected message.");
    } else {
      recommendations.push("Verify the sender through an official website or phone number you find independently.");
      recommendations.push("Do not click unexpected links or share sensitive information until you have verified the request.");
    }
    return { score, level, matches: matches.sort((a,b) => a.start - b.start), recommendations, message, createdAt: new Date().toISOString() };
  }


  function analyzeURL(input) {
    const raw = input.trim();
    let parsed;
    try {
      parsed = new URL(raw);
    } catch {
      return { error: "Please enter a complete URL, such as https://example.com/login." };
    }

    if (!["http:", "https:"].includes(parsed.protocol)) {
      return { error: "Only HTTP and HTTPS website URLs can be analysed." };
    }

    const host = parsed.hostname.toLowerCase();
    const full = raw.toLowerCase();
    const matches = [];
    const add = (phrase, id, weight, label, explanation, advice) => {
      const start = raw.toLowerCase().indexOf(phrase.toLowerCase());
      matches.push({
        start: start >= 0 ? start : 0,
        end: start >= 0 ? start + phrase.length : Math.min(raw.length, phrase.length),
        phrase: start >= 0 ? raw.slice(start, start + phrase.length) : raw,
        ruleId: id, weight, label, explanation, advice
      });
    };

    if (parsed.protocol === "http:") {
      add("http://", "http", 15, "Unencrypted HTTP connection",
        "HTTP does not encrypt information sent between the browser and website. This is a security weakness, but does not by itself prove the site is a scam.",
        "Avoid entering passwords, payment details or personal information on an HTTP page.");
    }
    if (/^(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|is\.gd|cutt\.ly|ow\.ly)$/i.test(host)) {
      add(host, "shortener", 15, "URL shortener",
        "A shortened link hides the final destination until it is expanded.",
        "Check the final destination using a trusted URL-expansion or security service before opening it.");
    }
    if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(host) || host.startsWith("[")) {
      add(host, "ip-host", 20, "IP address used as the website host",
        "A raw IP address is less typical for a public organisation's login page and can make the operator harder to identify.",
        "Do not sign in unless you can independently verify who operates this address.");
    }
    if (host.includes("xn--")) {
      add(host, "punycode", 20, "Internationalised / punycode domain",
        "Punycode can be used legitimately, but lookalike characters may make a deceptive domain resemble a trusted brand.",
        "Inspect the exact domain carefully and navigate to the organisation through its official app or known website.");
    }
    if (parsed.username || parsed.password) {
      add(raw.slice(0, raw.indexOf("@") + 1), "embedded-credentials", 25, "Credentials embedded in URL",
        "A URL containing a username or password can be deceptive and should be treated cautiously.",
        "Do not open the link. Remove it and verify the destination independently.");
    }
    const suspiciousDomainTerms = ["verify", "secure", "account", "login", "update", "support", "wallet", "bonus", "claim", "gift", "free"];
    const domainTerm = suspiciousDomainTerms.find(term => host.split(".").slice(0, -1).some(part => part.includes(term)));
    if (domainTerm) {
      add(domainTerm, "domain-keyword", 15, "Sensitive or promotional wording in domain",
        "Words such as login, verify, account or claim in a domain can be used to imitate a trusted service. This indicator alone is not proof of fraud.",
        "Check the registered domain against the organisation's official website before entering information.");
    }
    const riskyPath = /\/(?:login|signin|sign-in|verify|verification|secure|account|payment|checkout|password|reset)(?:\/|$)/i.exec(parsed.pathname);
    if (riskyPath) {
      add(riskyPath[0], "sensitive-path", 10, "Login, verification or payment path",
        "This path may request credentials or payment information. Legitimate sites also use these paths, so context matters.",
        "Only sign in after confirming the domain is the organisation's genuine website.");
    }
    const labels = host.split(".");
    if (labels.length >= 5) {
      add(host, "many-subdomains", 10, "Unusually many subdomains",
        "A long chain of subdomains can make the actual registered domain harder to notice.",
        "Read the domain from right to left and verify the registered domain independently.");
    }
    if (matches.length === 0) {
      matches.push({
        start: 0, end: raw.length, phrase: raw, ruleId: "no-url-indicators",
        weight: 0, label: "No basic URL warning pattern detected",
        explanation: "This basic local checker did not find any of its configured URL warning patterns. It has not checked reputation, ownership, malware or phishing databases.",
        advice: "A low score does not prove a website is safe. Verify the domain independently before entering information."
      });
    }

    const ids = [...new Set(matches.map(item => item.ruleId))];
    const score = Math.min(100, ids.reduce((sum, id) => sum + (matches.find(item => item.ruleId === id)?.weight || 0), 0));
    const level = score >= 55 ? "High Risk" : score >= 25 ? "Medium Risk" : "Low Risk";
    const recommendations = [...new Set(matches.map(item => item.advice))];
    recommendations.push("This is a local heuristic check only; no live threat-intelligence or reputation database was queried.");
    return { score, level, matches, recommendations, message: raw, createdAt: new Date().toISOString(), inputType: "URL" };
  }

  function highlightedText(message, matches) {
    let output = "";
    let cursor = 0;
    matches.forEach(match => {
      output += escapeHTML(message.slice(cursor, match.start));
      output += `<mark title="${escapeHTML(match.label)}">${escapeHTML(message.slice(match.start, match.end))}</mark>`;
      cursor = match.end;
    });
    output += escapeHTML(message.slice(cursor));
    return output;
  }

  function renderResult(result) {
    const levelClass = result.score >= 55 ? "high" : result.score >= 25 ? "medium" : "low";
    const uniqueFlags = [...new Map(result.matches.map(item => [item.ruleId, item])).values()];
    const flagMarkup = uniqueFlags.length
      ? uniqueFlags.map(flag => `<div class="flag-item"><strong>${escapeHTML(flag.label)}</strong><p><b>Evidence:</b> ${escapeHTML(result.matches.filter(item => item.ruleId === flag.ruleId).map(item => item.phrase).join(" · "))}</p><p>${escapeHTML(flag.explanation)}</p></div>`).join("")
      : '<p class="muted-text">No phrases from the current rule set were matched.</p>';

    $("#resultContent").innerHTML = `
      <div class="result-summary">
        <div class="score-card"><div class="score-number">${result.score}<span style="font-size:17px;color:var(--muted)">/100</span></div><span class="score-caption">RULE-BASED RISK SCORE</span><span class="level-pill level-${levelClass}">${escapeHTML(result.level)}</span></div>
        <div class="result-explanation"><h3>${result.inputType === "URL" ? `${result.matches.length} URL indicator(s) checked` : (result.matches.length ? `${result.matches.length} suspicious phrase(s) highlighted` : "No common red flags found")}</h3><p>${result.score >= 55 ? "Several strong warning patterns were found. Treat this message with caution and verify it independently." : result.score >= 25 ? "Some warning patterns were found. Check the message carefully before responding." : "Few or no known warning patterns were found. A low score does not prove that the message is genuine."} The score is a heuristic, not a probability.</p></div>
      </div>
      <div class="result-panel"><h3>${result.inputType === "URL" ? "URL with highlighted indicators" : "Your message with highlighted phrases"}</h3><div class="highlighted-message">${highlightedText(result.message, result.matches)}</div></div>
      <div class="result-panel"><h3>Why these are red flags</h3>${flagMarkup}</div>
      <div class="result-panel"><h3>Recommended next steps</h3><ol class="advice-list">${result.recommendations.map(item => `<li>${escapeHTML(item)}</li>`).join("")}</ol></div>
      <p class="privacy-note">Analysis is performed locally in your browser. URL checks are heuristic only and do not verify domain ownership, live reputation, phishing databases or malware. Scam Sense may miss new or subtle scams.</p>`;
    $("#resultsArea").hidden = false;
  }

  function saveScan(result) {
    const user = currentUser();
    if (!user) return false;
    const scans = getScans();
    scans.unshift({
      id: makeId(), userId: user.id, createdAt: result.createdAt,
      score: result.score, level: result.level, message: result.message,
      flagCount: result.matches.length
    });
    localStorage.setItem(STORAGE_KEYS.scans, JSON.stringify(scans.slice(0, 2000)));
    return true;
  }

  function runScan() {
    const input = $("#messageInput").value;
    const error = $("#scanError");
    error.textContent = "";
    if (!input.trim()) {
      error.textContent = "Please paste a message before scanning.";
      $("#messageInput").focus();
      return;
    }
    const trimmed = input.trim();
    const isURLOnly = /^(?:https?:\/\/|www\.)\S+$/i.test(trimmed);
    const result = isURLOnly
      ? analyzeURL(/^www\./i.test(trimmed) ? `https://${trimmed}` : trimmed)
      : analyzeMessage(input);
    if (result.error) {
      error.textContent = result.error;
      return;
    }
    renderResult(result);
    const saved = saveScan(result);
    $("#resultsArea").scrollIntoView({ behavior: "smooth", block: "start" });
    if (saved) showToast("Scan saved to your local history.");
    else showToast("Scan complete. Log in if you want to save it to History.");
  }

  function renderHistory() {
    const user = currentUser();
    const container = $("#historyContent");
    if (!user) {
      container.innerHTML = `<div class="empty-state"><div class="empty-icon">♙</div><h3>Log in to view your history</h3><p>You can scan without an account. Sign in or create a local account to save scans in this browser.</p><button class="button button-primary" id="historyLogin">Login / Sign up</button></div>`;
      $("#historyLogin").addEventListener("click", () => openAuth("login"));
      return;
    }
    const scans = getScans().filter(scan => scan.userId === user.id).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (!scans.length) {
      container.innerHTML = `<div class="empty-state"><div class="empty-icon">⌕</div><h3>No saved scans yet</h3><p>Your scans will appear here after you log in and analyze a message.</p><button class="button button-primary" data-go="scan">Scan a message →</button></div>`;
      return;
    }
    container.innerHTML = `<div class="history-toolbar"><span class="muted-label">${scans.length} SAVED SCAN${scans.length === 1 ? "" : "S"}</span><button class="button button-secondary button-small" id="clearHistory">Clear history</button></div><div class="history-list">${scans.map(scan => {
      const cls = scan.score >= 55 ? "high" : scan.score >= 25 ? "medium" : "low";
      return `<article class="history-item"><div><strong>${escapeHTML(scan.message.slice(0, 100))}${scan.message.length > 100 ? "…" : ""}</strong><p>${escapeHTML(scan.flagCount)} matched phrase(s)</p></div><span class="level-pill level-${cls}">${escapeHTML(scan.level)}</span><span class="history-score">${scan.score}/100</span><span class="history-date muted-label">${new Date(scan.createdAt).toLocaleString()}</span></article>`;
    }).join("")}</div>`;
    $("#clearHistory").addEventListener("click", () => {
      if (!confirm("Delete all scan history for this account from this browser?")) return;
      localStorage.setItem(STORAGE_KEYS.scans, JSON.stringify(getScans().filter(scan => scan.userId !== user.id)));
      renderHistory();
      showToast("Your scan history was cleared.");
    });
  }

  let toastTimer;
  function showToast(message) {
    let toast = $("#appToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "appToast";
      toast.style.cssText = "position:fixed;bottom:22px;left:50%;transform:translateX(-50%);z-index:80;background:var(--card-2);border:1px solid var(--border);color:var(--text);padding:11px 16px;border-radius:10px;font-size:12px;box-shadow:var(--shadow);max-width:90%;text-align:center";
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2800);
  }

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.theme) || "dark";
    document.documentElement.dataset.theme = saved;
    $("#themeToggle").textContent = saved === "dark" ? "☼" : "☾";
    $("#themeToggle").addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      localStorage.setItem(STORAGE_KEYS.theme, next);
      $("#themeToggle").textContent = next === "dark" ? "☼" : "☾";
    });
  }

  function init() {
    initTheme();
    updateAccountArea();
    renderHistory();

    $$(".nav-link").forEach(link => link.addEventListener("click", event => {
      event.preventDefault();
      setPage(link.dataset.page);
    }));
    $$("[data-go]").forEach(button => button.addEventListener("click", () => setPage(button.dataset.go)));
    $("#howPreview").addEventListener("click", event => {
      if (event.target.closest("[data-go]")) return;
    });
    $("#menuToggle").addEventListener("click", () => {
      const open = $("#mainNav").classList.toggle("open");
      $("#menuToggle").setAttribute("aria-expanded", String(open));
    });
    $("#openAuth")?.addEventListener("click", () => openAuth("login"));
    $("#closeAuth").addEventListener("click", closeAuth);
    $("#authModal").addEventListener("click", event => { if (event.target === $("#authModal")) closeAuth(); });
    $$(".auth-tab").forEach(tab => tab.addEventListener("click", () => setAuthTab(tab.dataset.authTab)));
    $("#authForm").addEventListener("submit", handleAuth);
    $("#scanButton").addEventListener("click", runScan);
    $("#clearMessage").addEventListener("click", () => {
      $("#messageInput").value = "";
      $("#charCount").textContent = "0 / 10000";
      $("#scanError").textContent = "";
      $("#messageInput").focus();
    });
    $("#messageInput").addEventListener("input", () => {
      $("#charCount").textContent = `${$("#messageInput").value.length} / 10000`;
      $("#scanError").textContent = "";
    });
    $$(".sample-button").forEach(button => button.addEventListener("click", () => {
      $("#messageInput").value = samples[button.dataset.sample];
      $("#charCount").textContent = `${$("#messageInput").value.length} / 10000`;
      $("#scanError").textContent = "";
      $("#messageInput").focus();
    }));
    $("#newScan").addEventListener("click", () => {
      $("#resultsArea").hidden = true;
      $("#messageInput").value = "";
      $("#charCount").textContent = "0 / 10000";
      $("#messageInput").focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") closeAuth();
    });
    const initial = location.hash.replace("#", "");
    setPage(["home","how","scan","history"].includes(initial) ? initial : "home");
  }

  document.addEventListener("DOMContentLoaded", init);
})();
