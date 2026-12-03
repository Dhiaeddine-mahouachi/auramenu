(() => {
  const copy = {
    en: ["Today", "7 days", "30 days", "Custom", "From", "To", "Apply", "Download CSV", "Loading analytics…", "No activity in this period.", "Menu views", "Product interactions", "WhatsApp clicks", "Visits over time", "Sources", "Languages", "Devices", "Tables", "Popular products", "Data retention", "Off", "Apply retention", "This removes analytics outside the selected retention period. Continue?"],
    tr: ["Bugün", "7 gün", "30 gün", "Özel", "Başlangıç", "Bitiş", "Uygula", "CSV indir", "Analizler yükleniyor…", "Bu dönemde etkinlik yok.", "Menü görüntülemeleri", "Ürün etkileşimleri", "WhatsApp tıklamaları", "Zamana göre ziyaret", "Kaynaklar", "Diller", "Cihazlar", "Masalar", "Popüler ürünler", "Veri saklama", "Kapalı", "Saklama süresini uygula", "Seçilen sürenin dışındaki analizler silinir. Devam edilsin mi?"],
    ar: ["اليوم", "7 أيام", "30 يوماً", "مخصص", "من", "إلى", "تطبيق", "تنزيل CSV", "جارٍ تحميل الإحصاءات…", "لا يوجد نشاط في هذه الفترة.", "مشاهدات القائمة", "التفاعلات مع الأصناف", "نقرات واتساب", "الزيارات بمرور الوقت", "المصادر", "اللغات", "الأجهزة", "الطاولات", "الأصناف الرائجة", "الاحتفاظ بالبيانات", "إيقاف", "تطبيق مدة الاحتفاظ", "سيتم حذف الإحصاءات خارج الفترة المحددة. هل تريد المتابعة؟"],
  };
  const names = {
    tr: { direct: "Doğrudan", mobile: "Telefon", tablet: "Tablet", desktop: "Bilgisayar", unknown: "Bilinmiyor" },
    en: { direct: "Direct", mobile: "Phone", tablet: "Tablet", desktop: "Desktop", unknown: "Unknown" },
    ar: { direct: "مباشر", mobile: "هاتف", tablet: "جهاز لوحي", desktop: "حاسوب", unknown: "غير معروف" },
  };

  function mount(root, { path, lang, request }) {
    const [today, week, month, custom, from, to, apply, csv, loading, empty, views, products, clicks, timeline,
      sources, languages, devices, tables, items, retention, off, save, confirmRetention] = copy[lang] || copy.en;
    const value = new Intl.NumberFormat(lang).format;
    root.innerHTML = `<form class="st-row st-analytics-filters"><label class="am-field"><select aria-label="${custom}" name="range">
      <option value="1">${today}</option><option value="7" selected>${week}</option><option value="30">${month}</option><option value="custom">${custom}</option>
      </select></label><label class="am-field" data-custom hidden>${from}<input name="from" type="date"></label>
      <label class="am-field" data-custom hidden>${to}<input name="to" type="date"></label>
      <button type="submit" class="am-btn am-btn--brand">${apply}</button><a class="am-btn am-btn--ghost" data-csv hidden>${csv}</a></form>
      <div class="st-analytics-output" data-analytics-output aria-live="polite"></div>
      <form class="st-row" data-retention hidden><label class="am-field">${retention}<select name="days">
        ${[7, 30, 90].map(days => `<option value="${days}">${value(days)}</option>`).join("")}<option value="0">${off}</option>
      </select></label><button class="am-btn am-btn--ghost" type="submit">${save}</button></form>`;
    const form = root.querySelector("form");
    const retentionForm = root.querySelector("[data-retention]");
    const result = root.querySelector("[data-analytics-output]");
    const csvLink = root.querySelector("[data-csv]");
    const fields = form.elements;
    let lastReport, latest = 0;
    const dateBefore = (day, days) => new Date(Date.parse(day + "T00:00:00Z") - days * 86400000).toISOString().slice(0, 10);
    function groupTitle(key, label, period) {
      if (key === "series" && period.from === period.to) return String(label).padStart(2, "0") + ":00";
      if (key === "source" && ["nfc", "qr"].includes(label)) return label.toUpperCase();
      if (key === "language" && /^[a-z]{2}$/.test(label)) return new Intl.DisplayNames([lang], { type: "language" }).of(label);
      return (key === "device" || key === "source" || key === "language") ? names[lang]?.[label] || label : label;
    }
    function draw(report) {
      result.replaceChildren();
      const stats = document.createElement("div");
      stats.className = "st-stats";
      for (const [id, title] of [["view", views], ["product", products], ["whatsapp", clicks]]) {
        const item = document.createElement("div"), amount = document.createElement("b"), label = document.createElement("span");
        amount.textContent = value(report.summary.find(row => row.label === id)?.count || 0);
        label.textContent = title;
        item.append(amount, label);
        stats.append(item);
      }
      result.append(stats);
      for (const [key, title] of [["series", timeline], ["source", sources], ["language", languages], ["device", devices], ["table", tables], ["items", items]]) {
        const section = document.createElement("section"), heading = document.createElement("h3");
        heading.textContent = title;
        section.append(heading);
        const rows = report[key];
        if (!rows.length) {
          const message = document.createElement("p");
          message.textContent = empty;
          section.append(message);
        } else {
          const max = Math.max(...rows.map(row => row.count));
          const list = document.createElement("ul");
          list.className = "st-analytics-bars";
          for (const row of rows) {
            const item = document.createElement("li"), label = document.createElement("span"), bar = document.createElement("meter");
            label.textContent = `${groupTitle(key, row.label, report)} · ${value(row.count)}`;
            bar.max = max;
            bar.value = row.count;
            bar.setAttribute("aria-label", label.textContent);
            item.append(label, bar);
            list.append(item);
          }
          section.append(list);
        }
        result.append(section);
      }
    }
    async function load() {
      const sequence = ++latest;
      csvLink.hidden = true;
      result.textContent = loading;
      const query = new URLSearchParams();
      if (lastReport) {
        const range = fields.namedItem("range").value;
        const newest = lastReport.today;
        query.set("from", range === "custom" ? fields.namedItem("from").value : dateBefore(newest, Number(range) - 1));
        query.set("to", range === "custom" ? fields.namedItem("to").value : newest);
      }
      try {
        const data = await request(query);
        if (sequence !== latest) return;
        lastReport = data;
        fields.namedItem("from").value = data.from;
        fields.namedItem("to").value = data.to;
        query.set("from", data.from);
        query.set("to", data.to);
        query.set("format", "csv");
        csvLink.href = path + "?" + query;
        csvLink.hidden = false;
        retentionForm.hidden = !data.canSetRetention;
        retentionForm.elements.namedItem("days").value = data.retentionDays;
        draw(data);
      } catch (error) {
        if (sequence === latest) result.textContent = error.message;
      }
    }
    fields.namedItem("range").onchange = event => {
      const isCustom = event.target.value === "custom";
      form.querySelectorAll("[data-custom]").forEach(field => { field.hidden = !isCustom; });
      if (!isCustom) load();
    };
    form.onsubmit = event => { event.preventDefault(); load(); };
    retentionForm.onsubmit = async event => {
      event.preventDefault();
      const select = retentionForm.elements.namedItem("days");
      const days = Number(select.value);
      if (days === lastReport?.retentionDays) return;
      if (days < lastReport?.retentionDays && !confirm(confirmRetention)) {
        select.value = lastReport.retentionDays;
        return;
      }
      const button = retentionForm.querySelector("button");
      button.disabled = true;
      try {
        await request(new URLSearchParams(), { method: "POST", body: JSON.stringify({ retentionDays: days }) });
        await load();
      } catch (error) {
        result.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    };
    load();
  }

  window.AuraMenuStudioAnalytics = { mount };
})();
