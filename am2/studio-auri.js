(() => {
  const copy = {
    en: ["Auri menu actions", "Dish", "Price", "Availability", "Available", "Limited", "Unavailable", "Preview change", "Confirm change", "Cancel", "Save your menu edits first.", "Before", "After", "Change saved."],
    tr: ["Auri menü işlemleri", "Ürün", "Fiyat", "Stok durumu", "Mevcut", "Sınırlı", "Tükendi", "Değişikliği önizle", "Değişikliği onayla", "İptal", "Önce menü düzenlemelerini kaydedin.", "Önce", "Sonra", "Değişiklik kaydedildi."],
    ar: ["إجراءات أوري للقائمة", "الطبق", "السعر", "التوفر", "متوفر", "محدود", "غير متوفر", "معاينة التغيير", "تأكيد التغيير", "إلغاء", "احفظ تعديلات القائمة أولاً.", "قبل", "بعد", "تم حفظ التغيير."],
  };

  function mount(root, { lang, menu, request, canChange, reload }) {
    const [title, dish, price, availability, on, limited, off, preview, confirm, cancel, saveFirst, before, after, saved] = copy[lang] || copy.en;
    root.innerHTML = `<h3>${title}</h3><form class="st-grid">
      <label class="am-field">${dish}<select name="dish" required></select></label>
      <label class="am-field">${price} / ${availability}<select name="action"><option value="price">${price}</option><option value="availability">${availability}</option></select></label>
      <label class="am-field" data-price>${price}<input name="price" inputmode="decimal" maxlength="11"></label>
      <label class="am-field" data-availability hidden>${availability}<select name="available"><option value="true">${on}</option><option value="limited">${limited}</option><option value="false">${off}</option></select></label>
      <button type="submit" class="am-btn am-btn--ghost">${preview}</button></form>
      <p data-auri-status role="status"></p><section data-auri-review hidden><p data-auri-change></p>
      <button type="button" class="am-btn am-btn--brand" data-auri-confirm>${confirm}</button>
      <button type="button" class="am-btn am-btn--ghost" data-auri-cancel>${cancel}</button></section>`;
    const form = root.querySelector("form"), button = form.querySelector("button");
    const field = name => form.elements.namedItem(name);
    const status = root.querySelector("[data-auri-status]");
    const review = root.querySelector("[data-auri-review]");
    const accept = root.querySelector("[data-auri-confirm]");
    let token = "", pending = false;
    const availableLabels = { true: on, false: off, limited };
    for (const [category, group] of menu.categories.entries()) {
      for (const [item, product] of group.items.entries()) {
        field("dish").add(new Option(`${group.name} · ${product.name}`, `${category}:${item}`));
      }
    }
    button.disabled = !field("dish").options.length;
    function resetReview() { token = ""; review.hidden = true; }
    form.oninput = () => {
      resetReview();
      const isPrice = field("action").value === "price";
      root.querySelector("[data-price]").hidden = !isPrice;
      root.querySelector("[data-availability]").hidden = isPrice;
    };
    root.querySelector("[data-auri-cancel]").onclick = resetReview;
    form.onsubmit = async event => {
      event.preventDefault();
      if (pending) return;
      if (!canChange()) { status.textContent = saveFirst; return; }
      resetReview();
      const action = field("action").value;
      const [category, item] = field("dish").value.split(":").map(Number);
      const availabilityValue = field("available").value;
      const value = action === "price" ? field("price").value.trim()
        : availabilityValue === "limited" ? "limited" : availabilityValue === "true";
      pending = true;
      button.disabled = true;
      const fingerprint = JSON.stringify(Array.from(new FormData(form)));
      try {
        const result = await request("preview", { revision: menu.revision, action, category, item, value });
        if (fingerprint !== JSON.stringify(Array.from(new FormData(form)))) return;
        token = result.token;
        const display = value => action === "price" ? value : availableLabels[value];
        review.querySelector("[data-auri-change]").textContent =
          `${result.change.product} · ${before} ${display(result.change.previous)} · ${after} ${display(result.change.next)}`;
        status.textContent = "";
        review.hidden = false;
      } catch (error) {
        status.textContent = error.message;
      } finally {
        pending = false;
        button.disabled = false;
      }
    };
    accept.onclick = async () => {
      if (!token || pending) return;
      if (!canChange()) { status.textContent = saveFirst; return; }
      pending = true;
      accept.disabled = true;
      try {
        await request("confirm", { token, confirm: true });
        resetReview();
        status.textContent = saved;
        await reload();
      } catch (error) {
        status.textContent = error.message;
      } finally {
        pending = false;
        accept.disabled = false;
      }
    };
  }
  window.AuraMenuStudioAuri = { mount };
})();
