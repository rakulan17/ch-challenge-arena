(() => {
  const cfg = window.APP_CONFIG || {};
  const $ = (id) => document.getElementById(id);

  // ---- Sound Engine (Web Audio API, 0 externe Dateien) ----
  let soundEnabled = true;
  let audioCtx = null;
  function beep(freq = 440, dur = 0.08, type = "sine", vol = 0.08) {
    if (!soundEnabled) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = vol;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  // ---- Storage ----
  const STORE_KEY = "ch_challenge_arena_bests_v1";
  const loadBests = () => {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; }
    catch (_) { return {}; }
  };
  const saveBest = (mode, val, lowerIsBetter = false) => {
    const bests = loadBests();
    const prev = bests[mode];
    const isRecord = prev === undefined || (lowerIsBetter ? val < prev : val > prev);
    if (isRecord) {
      bests[mode] = val;
      try { localStorage.setItem(STORE_KEY, JSON.stringify(bests)); } catch (_) {}
    }
    return isRecord;
  };
  function renderBests() {
    const b = loadBests();
    $("best-swiss").textContent = b.swiss !== undefined ? `Rekord: ${b.swiss} Pkt.` : "Rekord: –";
    $("best-reaction").textContent = b.reaction !== undefined ? `Rekord: ${b.reaction} ms` : "Rekord: –";
    $("best-oddone").textContent = b.oddone !== undefined ? `Rekord: ${b.oddone} Pkt.` : "Rekord: –";
  }

  // ---- Init Branding ----
  if (cfg.siteTitle) $("site-title").textContent = cfg.siteTitle;
  if (cfg.siteTagline) $("site-tagline").textContent = cfg.siteTagline;
  if (cfg.ads && cfg.ads.enabled) {
    const slot = $("home-ad-slot");
    slot.textContent = cfg.ads.noteText || "Werbung";
    slot.classList.remove("hidden");
  }
  renderBests();

  // ---- View Switching ----
  let currentMode = null;
  let activeIntervals = [];
  let activeTimeouts = [];
  function clearTimers() {
    activeIntervals.forEach(clearInterval);
    activeTimeouts.forEach(clearTimeout);
    activeIntervals = [];
    activeTimeouts = [];
  }
  function showView(id) {
    clearTimers();
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    $(id).classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function showToast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    setTimeout(() => t.classList.add("hidden"), 2200);
  }

  $("btn-home").addEventListener("click", () => { renderBests(); showView("view-home"); });
  $("btn-sound").addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    $("btn-sound").textContent = soundEnabled ? "🔊" : "🔇";
  });

  document.querySelectorAll(".mode-card").forEach((card) => {
    card.addEventListener("click", () => {
      const m = card.dataset.mode;
      if (m === "swiss") startSwiss();
      if (m === "reaction") startReaction();
      if (m === "oddone") startOddOne();
    });
  });

  // ---- Helper: Shuffle ----
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ============================================
  // MODE 1: SCHWEIZERDEUTSCH-QUIZ
  // ============================================
  function startSwiss() {
    currentMode = "swiss";
    showView("view-swiss");
    const questions = shuffle(window.SWISS_QUESTIONS).slice(0, 10);
    let idx = 0, score = 0, correctCount = 0, streak = 0, locked = false;
    const Q_TIME = 12000;

    function nextQ() {
      if (idx >= questions.length) {
        const isRec = saveBest("swiss", score, false);
        let rank = "Tourist im Zug nach Zürich 🧳";
        let badge = "😅";
        if (correctCount >= 9) { rank = "Absoluter CH-Ehrenbürger 🇨🇭"; badge = "👑"; }
        else if (correctCount >= 7) { rank = "Starker Dialekt-Profi 💪"; badge = "🏆"; }
        else if (correctCount >= 5) { rank = "Solide Basis – fast drin! 👌"; badge = "🔥"; }

        showResult({
          modeTitle: "Schweizerdeutsch-Test",
          badge,
          scoreText: `${correctCount}/10 (${score} Pkt.)`,
          rank,
          isRecord: isRec,
          shareText: `Ich habe im Schweizerdeutsch-Test ${correctCount}/10 (${score} Pkt.) geholt! (${rank}) Schaffst du mehr?`
        });
        return;
      }

      locked = false;
      const q = questions[idx];
      $("swiss-progress").textContent = `${idx + 1}/10`;
      $("swiss-score").textContent = String(score);
      $("swiss-streak").textContent = `${streak}🔥`;
      $("swiss-word").textContent = q.word;
      $("swiss-hint").textContent = "";

      const opts = $("swiss-options");
      opts.innerHTML = "";
      const mapped = shuffle(q.options.map((text, i) => ({ text, correct: i === q.answer })));
      mapped.forEach((opt) => {
        const b = document.createElement("button");
        b.className = "option-btn";
        b.textContent = opt.text;
        b.addEventListener("click", () => handleAnswer(b, opt.correct, mapped, remaining));
        opts.appendChild(b);
      });

      let start = Date.now();
      let remaining = Q_TIME;
      $("swiss-timer-fill").style.width = "100%";
      clearTimers();
      const iv = setInterval(() => {
        remaining = Math.max(0, Q_TIME - (Date.now() - start));
        $("swiss-timer-fill").style.width = `${(remaining / Q_TIME) * 100}%`;
        if (remaining <= 6000 && !$("swiss-hint").textContent) {
          $("swiss-hint").textContent = `Hinweis: ${q.hint}`;
        }
        if (remaining <= 0) {
          clearInterval(iv);
          if (!locked) handleAnswer(null, false, mapped, 0);
        }
      }, 60);
      activeIntervals.push(iv);

      function handleAnswer(btn, isOk, allOpts, rem) {
        if (locked) return;
        locked = true;
        clearTimers();
        const btns = Array.from(opts.querySelectorAll("button"));
        btns.forEach((el, i) => {
          el.disabled = true;
          if (allOpts[i].correct) el.classList.add("correct");
        });
        if (isOk) {
          correctCount++;
          streak++;
          const timeBonus = Math.round((rem / Q_TIME) * 50);
          score += 100 + timeBonus + (streak > 1 ? streak * 15 : 0);
          beep(660, 0.1, "triangle");
        } else {
          streak = 0;
          if (btn) btn.classList.add("wrong");
          beep(220, 0.18, "sawtooth", 0.06);
        }
        $("swiss-score").textContent = String(score);
        $("swiss-streak").textContent = `${streak}🔥`;
        idx++;
        const to = setTimeout(nextQ, 950);
        activeTimeouts.push(to);
      }
    }

    nextQ();
  }

  // ============================================
  // MODE 2: REAKTIONSZEIT-CHALLENGE
  // ============================================
  function startReaction() {
    currentMode = "reaction";
    showView("view-reaction");
    const TOTAL = 5;
    let round = 0;
    let times = [];
    let state = "idle"; // idle, waiting, go, early, result
    let goTime = 0;
    const pad = $("react-pad");

    function updateHud() {
      $("react-round").textContent = `${Math.min(round + 1, TOTAL)}/${TOTAL}`;
      if (times.length) {
        const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
        $("react-avg").textContent = `${avg} ms`;
        $("react-last").textContent = `${times[times.length - 1]} ms`;
      } else {
        $("react-avg").textContent = "–";
        $("react-last").textContent = "–";
      }
    }

    function setPad(newState, emoji, title, sub) {
      state = newState;
      pad.className = `reaction-pad state-${newState}`;
      $("react-emoji").textContent = emoji;
      $("react-title").textContent = title;
      $("react-sub").textContent = sub;
    }

    updateHud();
    setPad("idle", "⚡", "Tippen zum Starten", "5 Runden. Warte bis es GRÜN wird – dann sofort klicken!");

    pad.onclick = () => {
      clearTimers();
      if (state === "idle" || state === "early" || state === "result") {
        setPad("waiting", "🟥", "Warten...", "Noch nicht klicken! Gleich wird es grün.");
        const delay = 1400 + Math.random() * 2800;
        const to = setTimeout(() => {
          goTime = performance.now();
          setPad("go", "🟩", "JETZT KLICKEN!", "Los los los!");
          beep(880, 0.06, "sine", 0.07);
        }, delay);
        activeTimeouts.push(to);
      } else if (state === "waiting") {
        beep(200, 0.2, "sawtooth", 0.06);
        setPad("early", "⚠️", "Zu früh!", "Tippen für einen neuen Versuch.");
      } else if (state === "go") {
        const ms = Math.max(1, Math.round(performance.now() - goTime));
        times.push(ms);
        round++;
        beep(720, 0.08, "triangle");
        updateHud();
        if (round >= TOTAL) {
          const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
          const isRec = saveBest("reaction", avg, true);
          let rank = "Entspanntes Faultier 🦥";
          let badge = "🐢";
          if (avg < 210) { rank = "E-Sport-Reflexe! ⚡"; badge = "👑"; }
          else if (avg < 255) { rank = "Blitzschnell! 🔥"; badge = "🏆"; }
          else if (avg < 310) { rank = "Schneller als die meisten! 👍"; badge = "🚀"; }
          else if (avg < 380) { rank = "Solider Durchschnitt 😊"; badge = "⚡"; }
          showResult({
            modeTitle: "Reaktionszeit-Challenge",
            badge,
            scoreText: `${avg} ms Ø`,
            rank,
            isRecord: isRec,
            shareText: `Meine durchschnittliche Reaktionszeit ist ${avg} ms! (${rank}) Bist du schneller?`
          });
        } else {
          setPad("result", "✅", `${ms} ms`, "Tippen für die nächste Runde.");
        }
      }
    };
  }

  // ============================================
  // MODE 3: FINDE DEN AUSREISSER
  // ============================================
  function startOddOne() {
    currentMode = "oddone";
    showView("view-oddone");
    const DURATION = 30000;
    let score = 0, level = 1, start = Date.now(), ended = false;
    const pairs = shuffle(window.ODD_ONE_PAIRS);

    function drawLevel() {
      const size = level <= 2 ? 3 : level <= 5 ? 4 : level <= 9 ? 5 : 6;
      const pair = pairs[(level - 1) % pairs.length];
      const flip = Math.random() > 0.5;
      const common = flip ? pair[0] : pair[1];
      const odd = flip ? pair[1] : pair[0];
      const total = size * size;
      const oddIndex = Math.floor(Math.random() * total);

      $("odd-level").textContent = String(level);
      $("odd-score").textContent = String(score);
      const grid = $("odd-grid");
      grid.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
      grid.innerHTML = "";

      for (let i = 0; i < total; i++) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "odd-cell";
        cell.textContent = i === oddIndex ? odd : common;
        cell.addEventListener("click", () => {
          if (ended) return;
          if (i === oddIndex) {
            score += 10 + level * 2;
            level++;
            beep(740, 0.06, "triangle");
            cell.classList.add("right-flash");
            setTimeout(() => { if (!ended) drawLevel(); }, 90);
          } else {
            start -= 1500; // 1.5s Zeitstrafe
            beep(190, 0.14, "sawtooth", 0.06);
            cell.classList.add("wrong-flash");
            setTimeout(() => cell.classList.remove("wrong-flash"), 260);
          }
        });
        grid.appendChild(cell);
      }
    }

    drawLevel();
    const iv = setInterval(() => {
      const rem = Math.max(0, DURATION - (Date.now() - start));
      $("odd-time").textContent = `${Math.ceil(rem / 1000)}s`;
      $("odd-timer-fill").style.width = `${(rem / DURATION) * 100}%`;
      if (rem <= 0) {
        ended = true;
        clearInterval(iv);
        const isRec = saveBest("oddone", score, false);
        let rank = "Guter Start 👀";
        let badge = "🎯";
        if (level >= 14) { rank = "Adleraugen-Legende! 🦅"; badge = "👑"; }
        else if (level >= 10) { rank = "Mega scharfer Blick! 🔥"; badge = "🏆"; }
        else if (level >= 6) { rank = "Flotte Augen! ⚡"; badge = "😎"; }
        showResult({
          modeTitle: "Finde den Ausreisser",
          badge,
          scoreText: `${score} Pkt. (Lvl ${level})`,
          rank,
          isRecord: isRec,
          shareText: `Ich habe bei „Finde den Ausreisser“ Level ${level} mit ${score} Punkten geschafft! Schaffst du mehr?`
        });
      }
    }, 60);
    activeIntervals.push(iv);
  }

  // ============================================
  // ERGEBNIS & SHARE-CARD GENERATOR (1080x1080)
  // ============================================
  let lastShareText = "";

  function drawShareCard({ modeTitle, badge, scoreText, rank }) {
    const c = $("share-canvas");
    const ctx = c.getContext("2d");
    const W = c.width, H = c.height;

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#0b0f1a");
    grad.addColorStop(0.55, "#191c3a");
    grad.addColorStop(1, "#3d0f27");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle circles
    ctx.fillStyle = "rgba(0, 212, 255, 0.14)";
    ctx.beginPath(); ctx.arc(160, 180, 220, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255, 59, 92, 0.18)";
    ctx.beginPath(); ctx.arc(920, 880, 260, 0, Math.PI * 2); ctx.fill();

    // Inner Card
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    roundRect(ctx, 80, 90, W - 160, H - 180, 48);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#00d4ff";
    ctx.font = "800 34px sans-serif";
    ctx.fillText((cfg.siteTitle || "CH-CHALLENGE ARENA").toUpperCase(), W / 2, 195);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "700 40px sans-serif";
    ctx.fillText(modeTitle, W / 2, 265);

    ctx.font = "120px sans-serif";
    ctx.fillText(badge, W / 2, 435);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 104px sans-serif";
    ctx.fillText(scoreText, W / 2, 575);

    ctx.fillStyle = "#fbbf24";
    ctx.font = "700 42px sans-serif";
    ctx.fillText(rank, W / 2, 655);

    // CTA Pill
    ctx.fillStyle = "#ff3b5c";
    roundRect(ctx, 210, 745, W - 420, 96, 48);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 40px sans-serif";
    ctx.fillText("SCHAFFST DU MEHR?", W / 2, 808);

    const urlDisplay = (cfg.shareUrl || window.location.href).replace(/^https?:\/\//, "").slice(0, 44);
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "600 28px sans-serif";
    ctx.fillText(urlDisplay, W / 2, 920);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function showResult(data) {
    showView("view-result");
    $("result-badge").textContent = data.badge;
    $("result-title").textContent = data.modeTitle;
    $("result-score").textContent = data.scoreText;
    $("result-rank").textContent = data.rank;
    $("result-record").classList.toggle("hidden", !data.isRecord);

    const url = cfg.shareUrl || window.location.href;
    lastShareText = `${data.shareText}\n${url}`;
    drawShareCard(data);

    // Promo / Monetarisierungsbox
    const promo = cfg.promo;
    if (promo && promo.enabled && promo.url) {
      $("promo-badge").textContent = promo.badge || "Tipp";
      $("promo-title").textContent = promo.title || "";
      $("promo-text").textContent = promo.text || "";
      $("promo-link").textContent = promo.buttonText || "Ansehen";
      $("promo-link").href = promo.url;
      $("promo-box").classList.remove("hidden");
    } else {
      $("promo-box").classList.add("hidden");
    }
  }

  $("btn-share-whatsapp").addEventListener("click", () => {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(lastShareText)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  });

  $("btn-download-card").addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = `challenge-ergebnis-${currentMode || "score"}.png`;
    link.href = $("share-canvas").toDataURL("image/png");
    link.click();
    showToast("Bild gespeichert!");
  });

  $("btn-copy-text").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(lastShareText);
      showToast("Challenge-Text kopiert!");
    } catch (_) {
      showToast("Bitte manuell kopieren");
    }
  });

  $("btn-retry").addEventListener("click", () => {
    if (currentMode === "swiss") startSwiss();
    else if (currentMode === "reaction") startReaction();
    else if (currentMode === "oddone") startOddOne();
    else showView("view-home");
  });
})();
