/* AuraMenu 2.0 — "Snack Snake": lightweight food-themed Snake game.
   Loaded only when a guest opens it; no effect on the menu's first load. */
(function () {
  "use strict";
  const FOODS = ["🍔", "🍕", "🌯", "🍩", "🥙", "🍉", "🧁", "🥐", "🍓", "🍟", "🥗", "🍋"];
  function start(root, theme, controls) {
    const legacy = controls ? null : new AbortController();
    const { signal, toggle, pause, resume } = controls || { signal: legacy.signal };
    if (legacy) {
      const observer = new MutationObserver(() => {
        if (root.isConnected) return;
        legacy.abort();
        observer.disconnect();
      });
      observer.observe(document.body, { childList: true });
    }
    const cv = root.querySelector("canvas"), ctx = cv.getContext("2d");
    const N = 16, S = cv.width / N; let snake, dir, next, food, score, timer, dead, paused;
    const bestKey = "am2-snake-best"; let best = 0; try { best = Number(localStorage.getItem(bestKey)) || 0; } catch {}
    root.querySelector("[data-best]").textContent = best;
    const place = () => {
      const cells = [];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        if (!snake.some(p => p.x === x && p.y === y)) cells.push({ x, y });
      }
      if (!cells.length) return null;
      return { ...cells[Math.floor(Math.random() * cells.length)], e: FOODS[Math.floor(Math.random() * FOODS.length)] };
    };
    function setPaused(value) {
      paused = value;
      clearInterval(timer);
      if (!dead && !paused) timer = setInterval(step, 130);
      if (toggle) {
        toggle.textContent = paused ? resume : pause;
        toggle.disabled = dead;
      }
    }
    const reset = () => {
      snake = [{ x: 7, y: 8 }, { x: 6, y: 8 }, { x: 5, y: 8 }];
      dir = next = { x: 1, y: 0 };
      score = 0;
      dead = false;
      food = place();
      upd();
      setPaused(document.hidden);
      draw();
    };
    const upd = () => (root.querySelector("[data-score]").textContent = score);
    const turn = (d) => { const m = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[d]; if (m && (m.x !== -dir.x || m.y !== -dir.y)) next = m; };
    function step() {
      dir = next; const h = { x: (snake[0].x + dir.x + N) % N, y: (snake[0].y + dir.y + N) % N };
      const eaten = h.x === food.x && h.y === food.y;
      const body = eaten ? snake : snake.slice(0, -1);
      if (body.some(p => p.x === h.x && p.y === h.y)) {
        end();
        return;
      }
      snake.unshift(h);
      if (eaten) {
        score++;
        upd();
        food = place();
        if (!food) { end(); return; }
      } else snake.pop();
      draw();
    }
    function end() {
      dead = true;
      setPaused(false);
      if (score > best) {
        best = score;
        try { localStorage.setItem(bestKey, best); } catch {}
        root.querySelector("[data-best]").textContent = best;
      }
      draw();
    }
    function draw() {
      ctx.fillStyle = theme.surface.trim() || "#fff"; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = "rgba(0,0,0,.04)"; for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if ((x + y) % 2) ctx.fillRect(x * S, y * S, S, S);
      snake.forEach((p, i) => { ctx.fillStyle = i ? theme.accent : theme.accent2; const r = S / 2.4; ctx.beginPath(); ctx.roundRect(p.x * S + 1.5, p.y * S + 1.5, S - 3, S - 3, r); ctx.fill(); });
      const h = snake[0]; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(h.x * S + S * 0.35, h.y * S + S * 0.38, 2.4, 0, 7); ctx.arc(h.x * S + S * 0.65, h.y * S + S * 0.38, 2.4, 0, 7); ctx.fill();
      ctx.font = `${S * 0.82}px system-ui, "Apple Color Emoji", "Segoe UI Emoji"`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; if (food) ctx.fillText(food.e, food.x * S + S / 2, food.y * S + S / 2 + 1);
      if (dead) { ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(0, 0, cv.width, cv.height); ctx.fillStyle = "#fff"; ctx.font = "bold 28px system-ui"; ctx.fillText(`🍽️ ${score}`, cv.width / 2, cv.height / 2); }
    }
    const key = (e) => { const k = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" }[e.key]; if (k) { e.preventDefault(); turn(k); } };
    root.addEventListener("keydown", key, { signal });
    root.querySelectorAll("[data-dir]").forEach(control => {
      control.addEventListener("click", () => turn(control.dataset.dir), { signal });
    });
    let sx, sy;
    cv.addEventListener("touchstart", event => {
      sx = event.touches[0].clientX;
      sy = event.touches[0].clientY;
    }, { passive: true, signal });
    cv.addEventListener("touchend", event => {
      const dx = event.changedTouches[0].clientX - sx;
      const dy = event.changedTouches[0].clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
      turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
    }, { signal });
    root.querySelector("[data-restart]").addEventListener("click", reset, { signal });
    toggle?.addEventListener("click", () => setPaused(!paused), { signal });
    document.addEventListener("visibilitychange", () => { if (document.hidden) setPaused(true); }, { signal });
    signal.addEventListener("abort", () => clearInterval(timer), { once: true });
    reset();
    cv.focus();
  }
  window.AuraSnake = { start };
})();
