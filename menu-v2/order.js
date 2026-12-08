(() => {
  const labels = {
    en: ["Dine-in", "Takeaway", "Table number", "Order notes", "Variant", "Extras", "Regular", "Could not check this order. Please try again."],
    tr: ["Masada", "Paket", "Masa numarası", "Sipariş notu", "Seçenek", "Ekstralar", "Standart", "Sipariş kontrol edilemedi. Lütfen tekrar deneyin."],
    ar: ["داخل المطعم", "سفري", "رقم الطاولة", "ملاحظات الطلب", "الخيار", "الإضافات", "عادي", "تعذر التحقق من الطلب. حاول مرة أخرى."],
    fr: ["Sur place", "À emporter", "Numéro de table", "Notes de commande", "Variante", "Suppléments", "Standard", "Impossible de vérifier la commande. Réessayez."],
  };
  const numeric = value => Number(String(value ?? "").replace(/[٠-٩]/g, digit => digit.charCodeAt(0) - 1632)
    .replace("٫", ".").replace(/^(?:₺|€|\$)\s*|\s*(?:TRY|TL|EUR|USD|TND|₺|€|\$)$/gi, "").trim().replace(",", "."));
  const tableNumber = value => String(value || "").trim().replace(/[٠-٩]/g, digit => digit.charCodeAt(0) - 1632);
  const maximum = 20;
  const intlCurrency = code => ["TRY", "EUR", "USD", "TND"].includes(code);

  function create({ slug, revision, table, currency, items, language, sheet, escape, translate, text, icons, update, onOrder }) {
    const fallbackCurrency = intlCurrency(currency) ? currency : "TRY";
    const key = `auramenu-order:${slug}:${revision}`;
    const byKey = new Map(items.map(item => [item.orderKey, item]));
    const options = record => {
      const item = byKey.get(record.id);
      if (!item || item.available === false || !Array.isArray(record.extras)) return null;
      const variant = record.variant === null ? null : item.variants[record.variant];
      if (record.variant !== null && !variant) return null;
      const extras = record.extras.map(index => item.extras[index]);
      if (extras.some(extra => !extra)) return null;
      return { item, variant, extras };
    };
    const stored = (() => { try { return JSON.parse(sessionStorage.getItem(key)) || {}; } catch { return {}; } })();
    let lines = Array.isArray(stored.lines) ? stored.lines.filter(line => line &&
      Number.isInteger(line.quantity) && line.quantity > 0 && line.quantity <= maximum && options(line)).slice(0, 30) : [];
    let mode = stored.mode === "takeaway" ? "takeaway" : "dine-in";
    let selectedTable = typeof stored.table === "string" ? stored.table : table || "";
    const save = () => { try { sessionStorage.setItem(key, JSON.stringify({ lines, mode, table: selectedTable })); } catch {} };
    const format = (amount, code) => new Intl.NumberFormat(language(), { style: "currency", currency: code, numberingSystem: "latn" }).format(amount);
    const estimate = line => {
      const { item, variant, extras } = options(line);
      const code = [variant?.currency, item.currency].find(intlCurrency) || fallbackCurrency;
      const unit = numeric(variant?.price ?? (item.discountPrice || item.priceText || item.price)) +
        extras.reduce((total, extra) => total + numeric(extra.price), 0);
      return { amount: unit * line.quantity, code };
    };
    const total = () => {
      const sums = new Map();
      for (const line of lines) {
        const { amount, code } = estimate(line);
        if (!Number.isFinite(amount)) continue;
        sums.set(code, Math.round(((sums.get(code) || 0) + amount) * 1000) / 1000);
      }
      return sums.size ? [...sums].map(([code, amount]) => format(amount, code)).join(" + ") : format(0, fallbackCurrency);
    };

    function optionsMarkup(item) {
      const [, , , , variantLabel, extraLabel, regular] = labels[language()] || labels.en;
      const name = option => escape(translate(option.name));
      const shownPrice = option => escape(String(option.price || "") + (option.currency ? ` ${option.currency}` : ""));
      return `${item.variants.length ? `<label class="am-note">${variantLabel}
        <select data-order-variant><option value="">${regular}</option>${item.variants.map((option, index) =>
          `<option value="${index}">${name(option)} · ${shownPrice(option)}</option>`).join("")}</select></label>` : ""}
        ${item.extras.length ? `<fieldset class="am-order-options"><legend>${extraLabel}</legend>${item.extras.map((option, index) =>
          `<label><input type="checkbox" data-order-extra="${index}"> ${name(option)} · ${shownPrice(option)}</label>`).join("")}</fieldset>` : ""}`;
    }

    function add(item, quantity, dialog) {
      const value = dialog?.querySelector("[data-order-variant]")?.value;
      const variant = value ? Number(value) : null;
      const extras = [...(dialog?.querySelectorAll("[data-order-extra]:checked") || [])].map(input => Number(input.dataset.orderExtra));
      if (extras.length > 10) return false;
      const prior = lines.find(line => line.id === item.orderKey && line.variant === variant && line.extras.join(",") === extras.join(","));
      if (prior) prior.quantity = Math.min(maximum, prior.quantity + quantity);
      else if (lines.length >= 30) return false;
      else lines.push({ id: item.orderKey, variant, extras, quantity });
      save();
      update();
      return true;
    }

    function open() {
      const [dineIn, takeaway, tableLabel, notesLabel, , , , checkoutError] = labels[language()] || labels.en;
      const dialog = sheet(`<div class="am-sheet-body"><h2>${icons.bag} ${text("order")}</h2><ul class="am-cart"></ul>
        <p class="am-cart-sum">${text("total")} <b></b></p>
        <label class="am-note">${text("order")}<select data-order-mode><option value="dine-in">${dineIn}</option><option value="takeaway">${takeaway}</option></select></label>
        <label class="am-note" data-table-label>${tableLabel}<input data-table-number inputmode="numeric" maxlength="4" value="${escape(selectedTable)}"></label>
        <label class="am-note">${notesLabel}<textarea data-order-notes maxlength="240"></textarea></label>
        <p data-quote-status role="status"></p><button class="am-btn2 am-btn2--wa" data-send>${icons.wa} ${text("sendOrder")}</button></div>`, "am-sheet--cart");
      const send = dialog.querySelector("[data-send]");
      const feedback = dialog.querySelector("[data-quote-status]");
      const tableInput = dialog.querySelector("[data-table-number]");
      const orderMode = dialog.querySelector("[data-order-mode]");
      orderMode.value = mode;
      dialog.querySelector("[data-table-label]").hidden = mode !== "dine-in";
      orderMode.onchange = () => {
        mode = orderMode.value;
        dialog.querySelector("[data-table-label]").hidden = mode !== "dine-in";
        save();
      };
      tableInput.oninput = () => { selectedTable = tableNumber(tableInput.value); save(); };

      function refresh() {
        dialog.querySelector(".am-cart").innerHTML = lines.length ? lines.map((line, index) => {
          const { item, variant, extras } = options(line);
          const { amount, code } = estimate(line);
          const names = [variant, ...extras].filter(Boolean).map(option => translate(option.name));
          return `<li><span>${escape(translate(item.name))}${names.length ? `<small> · ${escape(names.join(", "))}</small>` : ""}</span>
            <div class="am-qty"><button data-row="${index}" data-delta="-1" aria-label="−">−</button><output>${line.quantity}</output>
            <button data-row="${index}" data-delta="1" aria-label="+">+</button></div><b>${Number.isFinite(amount) ? escape(format(amount, code)) : "—"}</b></li>`;
        }).join("") : `<li class="is-empty">${text("empty")}</li>`;
        dialog.querySelector(".am-cart-sum b").textContent = total();
        send.disabled = !lines.length;
      }
      dialog.querySelector(".am-cart").onclick = event => {
        const button = event.target.closest("[data-row]");
        if (!button || send.disabled) return;
        const line = lines[Number(button.dataset.row)];
        line.quantity = Math.min(maximum, line.quantity + Number(button.dataset.delta));
        if (line.quantity < 1) lines = lines.filter(entry => entry !== line);
        save();
        refresh();
        update();
      };
      send.onclick = async () => {
        if (send.disabled) return;
        send.disabled = true;
        feedback.textContent = "";
        try {
          const response = await fetch(`/api/auramenu/sites/${encodeURIComponent(slug)}/order-quote`, {
            method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lines, revision, language: language(), mode, table: mode === "dine-in" ? selectedTable : "",
              notes: dialog.querySelector("[data-order-notes]").value }),
          });
          const data = await response.json();
          if (!response.ok) throw new Error(data.error);
          const destination = new URL(data.url);
          if (destination.origin !== "https://wa.me") throw new Error();
          onOrder();
          // Navigating the parent retains the original menu URL for Back.
          window.top.location.href = destination.href;
        } catch (error) {
          feedback.textContent = error.message && error.message !== "Failed to fetch" ? error.message : checkoutError;
        } finally {
          send.disabled = !lines.length;
        }
      };
      refresh();
    }

    return { open, total, optionsMarkup, add, count: () => lines.reduce((sum, line) => sum + line.quantity, 0) };
  }

  window.AuraMenuOrder = { create };
})();
