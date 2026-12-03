(() => {
  const copy = {
    en: { products: ["Google review card", "NFC table card", "Pack of 10 NFC table cards"], table: "First table number", quantity: "Quantity", name: "Contact name", phone: "Delivery phone", city: "City", address: "Delivery address", submit: "Submit NFC request", total: "Product total", loading: "Loading NFC requests…", none: "No NFC requests yet.", done: "NFC request received.", invalid: "Check the quantity and table numbers.", statuses: { requested: "Requested", processing: "In production", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" } },
    tr: { products: ["Google yorum kartı", "NFC masa kartı", "10’lu NFC masa kartı"], table: "İlk masa numarası", quantity: "Adet", name: "İlgili kişi", phone: "Teslimat telefonu", city: "Şehir", address: "Teslimat adresi", submit: "NFC talebi gönder", total: "Ürün toplamı", loading: "NFC talepleri yükleniyor…", none: "Henüz NFC talebi yok.", done: "NFC talebi alındı.", invalid: "Adedi ve masa numaralarını kontrol edin.", statuses: { requested: "Talep alındı", processing: "Üretimde", shipped: "Kargoya verildi", delivered: "Teslim edildi", cancelled: "İptal edildi" } },
    ar: { products: ["بطاقة تقييم Google", "بطاقة NFC للطاولة", "حزمة 10 بطاقات NFC للطاولات"], table: "رقم أول طاولة", quantity: "الكمية", name: "اسم جهة الاتصال", phone: "رقم هاتف التسليم", city: "المدينة", address: "عنوان التسليم", submit: "إرسال طلب NFC", total: "إجمالي المنتجات", loading: "جارٍ تحميل طلبات NFC…", none: "لا توجد طلبات NFC بعد.", done: "تم استلام طلب NFC.", invalid: "تحقق من الكمية وأرقام الطاولات.", statuses: { requested: "تم الطلب", processing: "قيد الإنتاج", shipped: "تم الشحن", delivered: "تم التسليم", cancelled: "ملغى" } },
  };

  function mount(root, { productCatalogue, lang, request }) {
    const t = copy[lang] || copy.en;
    const format = amount => window.AURA_MENU_CONFIG.formatPrice(amount, lang);
    const label = id => t.products[productCatalogue.findIndex(p => p.id === id)] || id;
    root.innerHTML = `<form class="st-grid"><label class="am-field"><select name="productId" aria-label="NFC">
      ${productCatalogue.map(p => `<option value="${p.id}">${label(p.id)} · ${format(p.amount)}</option>`).join("")}</select></label>
      <label class="am-field">${t.quantity}<input type="number" name="quantity" required min="1" max="100" value="1"></label>
      <label class="am-field" data-table>${t.table}<input type="number" name="tableStart" min="1" max="9999" value="1"></label>
      <label class="am-field">${t.name}<input name="contactName" maxlength="100" autocomplete="name" required></label>
      <label class="am-field">${t.phone}<input name="phone" type="tel" maxlength="40" autocomplete="tel" required></label>
      <label class="am-field">${t.city}<input name="city" maxlength="100" autocomplete="address-level2" required></label>
      <label class="am-field st-wide">${t.address}<textarea name="address" maxlength="300" autocomplete="street-address" required></textarea></label>
      <output class="st-wide"></output><button type="submit" class="am-btn am-btn--brand">${t.submit}</button></form>
      <p data-order-feedback role="status"></p><div data-nfc-orders aria-live="polite"></div>`;
    const form = root.querySelector("form");
    const field = name => form.elements.namedItem(name);
    const summary = form.querySelector("output");
    const table = form.querySelector("[data-table]");
    const submit = form.querySelector("button");
    const notice = root.querySelector("[data-order-feedback]");
    const orders = root.querySelector("[data-nfc-orders]");
    let requestKey = crypto.randomUUID();
    function orderDetails() {
      const product = productCatalogue.find(item => item.id === field("productId").value);
      const quantity = Number(field("quantity").value);
      const isReview = product.id === "review-card";
      const start = isReview ? null : Number(field("tableStart").value);
      return { product, quantity, isReview, start, count: quantity * product.cards, total: product.amount * quantity };
    }
    function summarize() {
      const { isReview, start, count, total, product } = orderDetails();
      table.hidden = isReview;
      field("tableStart").required = !isReview;
      field("tableStart").disabled = isReview;
      field("quantity").max = Math.floor(100 / product.cards);
      summary.textContent = `${t.total} · ${format(total)}${!isReview && start && count ? ` · ${t.table} ${start}–${start + count - 1}` : ""}`;
    }
    async function list() {
      orders.textContent = t.loading;
      try {
        const { orders: history } = await request();
        orders.textContent = history.length ? "" : t.none;
        const list = document.createElement("ul");
        list.className = "st-menus";
        for (const order of history) {
          const item = document.createElement("li");
          item.textContent = `${label(order.productId)} × ${order.quantity} · ${format(order.total)} · ${t.statuses[order.fulfillment]}`;
          list.append(item);
        }
        orders.append(list);
      } catch (error) {
        orders.textContent = error.message;
      }
    }
    form.addEventListener("input", () => { requestKey = crypto.randomUUID(); summarize(); });
    form.onsubmit = async event => {
      event.preventDefault();
      const { product, quantity, start, count, total } = orderDetails();
      if (submit.disabled) return;
      if (count > 100 || (start !== null && start + count - 1 > 9999)) {
        notice.textContent = t.invalid;
        return;
      }
      const fields = Object.fromEntries(new FormData(form));
      submit.disabled = true;
      try {
        await request({ method: "POST", body: JSON.stringify({ ...fields, requestKey, productId: product.id,
          quantity, tableStart: start, expectedTotal: total }) });
        notice.textContent = t.done;
        form.reset();
        requestKey = crypto.randomUUID();
        summarize();
        await list();
      } catch (error) {
        notice.textContent = error.message;
      } finally {
        submit.disabled = false;
      }
    };
    summarize();
    list();
  }

  window.AuraMenuStudioNfc = { mount };
})();
