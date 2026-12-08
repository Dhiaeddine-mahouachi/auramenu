/* AuraMenu Studio — manage a menu after login.
   Real mode: existing AuraMenu API (claim + GET/PATCH /dashboard/:id, shared AuraDigital session).
   Demo mode (?demo=1): sample restaurant, saved only in this browser. */
(function () {
  "use strict";
  const S = window.AuraSite, { designs, byId } = window.AURAMENU_DESIGNS;
  const API = window.AURA_MENU_CONFIG?.apiBase || "/api/auramenu";
  const publicBase = window.AURAMENU_ACCOUNTS_ORIGIN ? location.origin : window.AURA_MENU_CONFIG.publicBase;
  const params = new URLSearchParams(location.search);
  const DEMO = params.get("demo") === "1";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  const ALLERGENS = ["gluten", "crustaceans", "eggs", "fish", "peanuts", "soy", "milk", "nuts", "celery", "mustard", "sesame", "sulphites", "lupin", "molluscs"];

  const copy = {
    tr: { tTeam: "Ekip", teamIntro: "Menünü birlikte yönettiğin kişiler. Editörler ürün, fiyat ve stok değiştirebilir; yöneticiler tasarım ve bilgileri de değiştirebilir. Plan ve ekip yalnızca sahipte.", teamEmail: "AuraDigital e-postası", teamRole: "Rol", teamAdd: "Ekle", teamRemove: "Çıkar", teamLeave: "Ekipten ayrıl", teamNote: "Kişinin doğrulanmış bir AuraDigital hesabı olmalı.", teamAdded: "Eklendi.", teamErr: "Ekip yüklenemedi.", rOwner: "Sahip", rManager: "Yönetici", rEditor: "Editör", you: "sen", roleEditor: "Editör olarak ürünleri, fiyatları ve stok durumunu değiştirebilirsin.", roleManager: "Yönetici olarak menüyü, tasarımı ve bilgileri değiştirebilirsin. Plan ve ekip sahibe ait.", myMenus: "Menülerim", openThis: "Aç", title: "AuraMenu Studio", tOverview: "Genel bakış", tMenu: "Menüm", tDesign: "Tasarım", tInfo: "Bilgiler & saatler", tMedia: "Video", tQr: "QR & NFC", tPlan: "Plan & ödeme", logout: "Çıkış", openMenu: "Menüyü aç ↗", save: "Kaydet", live: "Canlı önizleme", hello: "Selam şef!", saved: "Kaydedildi ✓", savedDemo: "Demo: bu tarayıcıya kaydedildi ✓", unsaved: "Kaydedilmemiş değişiklikler var", demoBanner: "Demo Studio · Değişiklikler sadece bu tarayıcıda saklanır, hiçbir şey yayınlanmaz.", locked: "Düzenleme şu an kapalı: planını yenilediğinde tekrar açılır. Değişiklikleri yine de önizleyebilirsin.", noMenu: "Bu hesapta açık bir menü bulunamadı.", noMenuText: "Menü bağlantındaki numarayla aç veya yeni bir menü oluştur.", menuId: "Menü numarası", openId: "Aç", create: "Yeni menü oluştur", errLoad: "Menü yüklenemedi. Bağlantını kontrol et.", errSave: "Kaydedilemedi: ", status: { live: "Yayında", pending: "Onay bekliyor", draft: "Taslak", demo: "Demo" },
      ovTitle: "Bugün menünde neler var?", ovItems: "ürün", ovCats: "kategori", ovSold: "tükendi", ovDesign: "tasarım", ovUrl: "Menü adresin", copy: "Kopyala", copied: "Kopyalandı", quick: "Hızlı işlemler", qPrice: "Fiyat güncelle", qSold: "Tükendi işaretle", qDesign: "Tasarımı değiştir", qQr: "QR indir",
      cat: "Kategori", addCat: "+ Kategori ekle", addItem: "+ Ürün ekle", name: "Ad", desc: "Açıklama", price: "Fiyat", photo: "Fotoğraf bağlantısı (https)", video: "Video bağlantısı (mp4, isteğe bağlı)", ingredients: "İçindekiler", allergens: "Alerjenler", avail: "Durum", aOn: "Mevcut", aLow: "Az kaldı", aOut: "Tükendi", featured: "Şefin seçimi", remove: "Sil", up: "Yukarı", down: "Aşağı", icon: "Simge",
      dTitle: "Lezzetini seç", dText: "Tasarımı değiştirdiğinde ürünlerin, fiyatların ve QR kodun aynı kalır.", current: "Seçili",
      iBiz: "İşletme", bizName: "İşletme adı", tagline: "Kısa slogan", address: "Adres", maps: "Google Haritalar bağlantısı (isteğe bağlı)", review: "Google yorum bağlantısı", wa: "WhatsApp numarası", phone: "Telefon", currency: "Ana para birimi", hours: "Çalışma saatleri", closed: "Kapalı", socials: "Sosyal medya", days: ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"],
      mTitle: "Menü videosu", mText: "Menünün üstünde küçük bir video gösterilir (dikey, 5–15 sn, mp4). Sessiz başlar, misafir sesi açabilir.", vSrc: "Video bağlantısı (https …mp4)", vPoster: "Kapak görseli (isteğe bağlı)", vTitle: "Video başlığı", vRemove: "Videoyu kaldır",
      qTitle: "QR kodun", qText: "Bu QR hep aynı adresi açar. Menünü güncellesen de yeniden basman gerekmez.", qDownload: "PNG indir", nfcTitle: "NFC kart", nfcText: "AuraDigital NFC kartın bu adresi açacak şekilde programlanır. Masaya koy, misafir telefonunu dokundursun.", nfcBtn: "NFC kart iste",
      pTitle: "Planın", pPaid: "Ödenen dönem sonu", pStatus: "Ödeme ve yenileme", pDetails: "Ödeme detaylarını gör", pNoData: "Plan bilgisi demo modunda gösterilmez." },
    en: { tTeam: "Team", teamIntro: "People who manage this menu with you. Editors can change items, prices and stock; managers can also change design and info. Plan and team stay with the owner.", teamEmail: "AuraDigital email", teamRole: "Role", teamAdd: "Add", teamRemove: "Remove", teamLeave: "Leave team", teamNote: "The person needs a verified AuraDigital account.", teamAdded: "Added.", teamErr: "Could not load the team.", rOwner: "Owner", rManager: "Manager", rEditor: "Editor", you: "you", roleEditor: "As an editor you can change items, prices and stock.", roleManager: "As a manager you can change the menu, design and info. Plan and team belong to the owner.", myMenus: "My menus", openThis: "Open", title: "AuraMenu Studio", tOverview: "Overview", tMenu: "My menu", tDesign: "Design", tInfo: "Info & hours", tMedia: "Video", tQr: "QR & NFC", tPlan: "Plan & payment", logout: "Log out", openMenu: "Open menu ↗", save: "Save", live: "Live preview", hello: "Hey, chef!", saved: "Saved ✓", savedDemo: "Demo: saved in this browser ✓", unsaved: "You have unsaved changes", demoBanner: "Demo Studio · Changes stay in this browser only; nothing is published.", locked: "Editing is closed right now: it reopens when your plan is renewed. You can still preview changes.", noMenu: "No open menu found on this account.", noMenuText: "Open it with the number from your menu link, or create a new menu.", menuId: "Menu number", openId: "Open", create: "Create a new menu", errLoad: "Couldn't load the menu. Check your connection.", errSave: "Couldn't save: ", status: { live: "Live", pending: "Awaiting approval", draft: "Draft", demo: "Demo" },
      ovTitle: "What's on your menu today?", ovItems: "dishes", ovCats: "categories", ovSold: "sold out", ovDesign: "design", ovUrl: "Your menu address", copy: "Copy", copied: "Copied", quick: "Quick actions", qPrice: "Update prices", qSold: "Mark sold out", qDesign: "Change design", qQr: "Download QR",
      cat: "Category", addCat: "+ Add category", addItem: "+ Add dish", name: "Name", desc: "Description", price: "Price", photo: "Photo link (https)", video: "Video link (mp4, optional)", ingredients: "Ingredients", allergens: "Allergens", avail: "Status", aOn: "Available", aLow: "Few left", aOut: "Sold out", featured: "Chef's pick", remove: "Delete", up: "Up", down: "Down", icon: "Icon",
      dTitle: "Find your flavour", dText: "Switching design keeps your dishes, prices and QR code exactly the same.", current: "Selected",
      iBiz: "Business", bizName: "Business name", tagline: "Short tagline", address: "Address", maps: "Google Maps link (optional)", review: "Google review link", wa: "WhatsApp number", phone: "Phone", currency: "Main currency", hours: "Opening hours", closed: "Closed", socials: "Social media", days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      mTitle: "Menu video", mText: "A small video shows at the top of your menu (vertical, 5–15 s, mp4). It starts muted; guests can turn sound on.", vSrc: "Video link (https …mp4)", vPoster: "Cover image (optional)", vTitle: "Video title", vRemove: "Remove video",
      qTitle: "Your QR code", qText: "This QR always opens the same address, so you never reprint it when the menu changes.", qDownload: "Download PNG", nfcTitle: "NFC card", nfcText: "Your AuraDigital NFC card is programmed with this address. Put it on the table; guests tap their phone.", nfcBtn: "Request an NFC card",
      pTitle: "Your plan", pPaid: "Paid until", pStatus: "Payment and renewal", pDetails: "See payment details", pNoData: "Plan details aren't shown in demo mode." },
    ar: { tTeam: "الفريق", teamIntro: "الأشخاص الذين يديرون هذه القائمة معك. المحرر يغيّر الأصناف والأسعار والتوفر، والمدير يغيّر أيضاً التصميم والمعلومات. الخطة والفريق للمالك فقط.", teamEmail: "بريد AuraDigital", teamRole: "الدور", teamAdd: "إضافة", teamRemove: "إزالة", teamLeave: "مغادرة الفريق", teamNote: "يجب أن يكون لدى الشخص حساب AuraDigital مؤكد.", teamAdded: "تمت الإضافة.", teamErr: "تعذر تحميل الفريق.", rOwner: "المالك", rManager: "مدير", rEditor: "محرر", you: "أنت", roleEditor: "بصفتك محرراً يمكنك تغيير الأصناف والأسعار والتوفر.", roleManager: "بصفتك مديراً يمكنك تغيير القائمة والتصميم والمعلومات. الخطة والفريق للمالك.", myMenus: "قوائمي", openThis: "فتح", title: "استوديو AuraMenu", tOverview: "نظرة عامة", tMenu: "قائمتي", tDesign: "التصميم", tInfo: "المعلومات والساعات", tMedia: "الفيديو", tQr: "QR وNFC", tPlan: "الخطة والدفع", logout: "خروج", openMenu: "افتح القائمة ↗", save: "حفظ", live: "معاينة مباشرة", hello: "أهلاً يا شيف!", saved: "تم الحفظ ✓", savedDemo: "تجريبي: حُفظ في هذا المتصفح ✓", unsaved: "لديك تغييرات غير محفوظة", demoBanner: "استوديو تجريبي · تبقى التغييرات في هذا المتصفح فقط ولا يُنشر شيء.", locked: "التعديل مغلق الآن ويُفتح عند تجديد خطتك. يمكنك معاينة التغييرات.", noMenu: "لم يتم العثور على قائمة في هذا الحساب.", noMenuText: "افتحها بالرقم الموجود في رابط قائمتك أو أنشئ قائمة جديدة.", menuId: "رقم القائمة", openId: "فتح", create: "أنشئ قائمة جديدة", errLoad: "تعذر تحميل القائمة. تحقق من الاتصال.", errSave: "تعذر الحفظ: ", status: { live: "منشورة", pending: "بانتظار الموافقة", draft: "مسودة", demo: "تجريبي" },
      ovTitle: "ماذا في قائمتك اليوم؟", ovItems: "طبق", ovCats: "قسم", ovSold: "نفد", ovDesign: "التصميم", ovUrl: "عنوان قائمتك", copy: "نسخ", copied: "تم النسخ", quick: "إجراءات سريعة", qPrice: "تحديث الأسعار", qSold: "تعليم كنافد", qDesign: "تغيير التصميم", qQr: "تنزيل QR",
      cat: "القسم", addCat: "+ أضف قسماً", addItem: "+ أضف طبقاً", name: "الاسم", desc: "الوصف", price: "السعر", photo: "رابط الصورة (https)", video: "رابط فيديو (mp4، اختياري)", ingredients: "المكونات", allergens: "مسببات الحساسية", avail: "الحالة", aOn: "متوفر", aLow: "كمية قليلة", aOut: "نفد", featured: "اختيار الشيف", remove: "حذف", up: "أعلى", down: "أسفل", icon: "رمز",
      dTitle: "اختر نكهتك", dText: "تغيير التصميم يُبقي أطباقك وأسعارك ورمز QR كما هي.", current: "المختار",
      iBiz: "المطعم", bizName: "اسم المطعم", tagline: "شعار قصير", address: "العنوان", maps: "رابط خرائط Google (اختياري)", review: "رابط تقييم Google", wa: "رقم واتساب", phone: "الهاتف", currency: "العملة الأساسية", hours: "ساعات العمل", closed: "مغلق", socials: "التواصل الاجتماعي", days: ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"],
      mTitle: "فيديو القائمة", mText: "يظهر فيديو صغير أعلى قائمتك (عمودي، 5–15 ثانية، mp4). يبدأ بلا صوت ويمكن للضيف تشغيله.", vSrc: "رابط الفيديو (https …mp4)", vPoster: "صورة الغلاف (اختياري)", vTitle: "عنوان الفيديو", vRemove: "إزالة الفيديو",
      qTitle: "رمز QR الخاص بك", qText: "هذا الرمز يفتح العنوان نفسه دائماً، فلا حاجة لإعادة الطباعة عند تعديل القائمة.", qDownload: "تنزيل PNG", nfcTitle: "بطاقة NFC", nfcText: "تُبرمج بطاقة NFC من AuraDigital على هذا العنوان. ضعها على الطاولة ليلمسها الضيف بهاتفه.", nfcBtn: "اطلب بطاقة NFC",
      pTitle: "خطتك", pPaid: "مدفوعة حتى", pStatus: "الدفع والتجديد", pDetails: "عرض تفاصيل الدفع", pNoData: "لا تظهر تفاصيل الخطة في الوضع التجريبي." },
  };
  const t = (k) => copy[S.lang]?.[k] ?? copy.en[k];

  const publishingCopy = {
    en: { publish: "Publish menu", published: "Menu published", save: "Save your changes before publishing.", failed: "Couldn't publish the menu." },
    tr: { publish: "Menüyü yayınla", published: "Menü yayınlandı", save: "Yayınlamadan önce değişiklikleri kaydet.", failed: "Menü yayınlanamadı." },
    ar: { publish: "انشر القائمة", published: "تم نشر القائمة", save: "احفظ تغييراتك قبل النشر.", failed: "تعذر نشر القائمة." },
  };
  const publishing = () => publishingCopy[S.lang] ?? publishingCopy.en;
  const historyCopy = {
    en: ["Published versions", "Preview", "Restore", "Return to current preview", "No published versions yet.", "Publish this version to the public menu?", "Version restored", "More versions"],
    tr: ["Yayınlanan sürümler", "Önizle", "Geri yükle", "Geçerli önizlemeye dön", "Henüz yayınlanan sürüm yok.", "Bu sürüm yayındaki menü olarak yayınlansın mı?", "Sürüm geri yüklendi", "Daha fazla sürüm"],
    ar: ["الإصدارات المنشورة", "معاينة", "استعادة", "العودة إلى المعاينة الحالية", "لا توجد إصدارات منشورة بعد.", "هل تريد نشر هذا الإصدار في القائمة العامة؟", "تمت استعادة الإصدار", "المزيد من الإصدارات"],
  };

  const historyPublish = {
    en: ["Publish this version", "Previewing version", "System", "Team member", "Administrator", "Menu access token"],
    tr: ["Bu sürümü yayınla", "Önizlenen sürüm", "Sistem", "Ekip üyesi", "Yönetici", "Menü erişim anahtarı"],
    ar: ["انشر هذا الإصدار", "معاينة الإصدار", "النظام", "عضو الفريق", "المسؤول", "رمز الوصول إلى القائمة"],
  };
  let historicalMenu = null;
  let menu = null, tab = "overview", dirty = false, frameReady = false, canEdit = true, role = "owner", designTier = null;
  // Tabs each role may open; the server enforces the same rules on save.
  const ROLE_TABS = { owner: null, manager: ["overview", "menu", "design", "info", "media", "qr", "analytics", "team"], editor: ["overview", "menu", "qr"] };
  const allowed = (name) => !ROLE_TABS[role] || ROLE_TABS[role].includes(name);

  /* ── API adapters (AuraDigital: restaurant/design presentation + item metadata) ── */
  const DAYS_RE = /\b(mon|tue|wed|thu|fri|sat|sun)\s+(\d{1,2}:\d{2}-\d{1,2}:\d{2}|closed)/gi;
  function mapCategories(categories, mapItem, mapCategory = category => category) {
    return (categories || []).map(category => ({
      ...mapCategory(category),
      items: (category.items || []).map(mapItem),
      ...(category.subcategories?.length ? { subcategories: mapCategories(category.subcategories, mapItem, mapCategory) } : {}),
    }));
  }
  const categoryAt = path => path.split(".").reduce((category, index) => category.subcategories?.[index], { subcategories: menu.categories });
  const categorySiblings = path => path.includes(".") ? categoryAt(path.slice(0, path.lastIndexOf("."))).subcategories : menu.categories;
  const categoryIndex = path => Number(path.split(".").at(-1));
  const categoryCopy = {
    en: ["Category photo URL", "Add subcategory", "Show category", "Show product photos", "Show category photos", "Show prices"],
    tr: ["Kategori fotoğrafı bağlantısı", "Alt kategori ekle", "Kategoriyi göster", "Ürün fotoğraflarını göster", "Kategori fotoğraflarını göster", "Fiyatları göster"],
    ar: ["رابط صورة القسم", "أضف قسماً فرعياً", "أظهر القسم", "أظهر صور المنتجات", "أظهر صور الأقسام", "أظهر الأسعار"],
    fr: ["Lien de la photo de catégorie", "Ajouter une sous-catégorie", "Afficher la catégorie", "Afficher les photos des produits", "Afficher les photos des catégories", "Afficher les prix"],
  };
  const categoryLabels = () => categoryCopy[S.lang] || categoryCopy.en;

  function withStableIds(categories) {
    return categories.map((category, index) => ({
      ...category,
      id: category.id || String(index),
      items: (category.items || []).map((item, itemIndex) => ({ ...item, id: item.id || String(itemIndex) })),
      ...(category.subcategories ? { subcategories: withStableIds(category.subcategories) } : {}),
    }));
  }
  function fromServer(m) {
    const r = m.restaurant || {}, d = m.design || {}, l = r.links || {};
    const hours = {}; let x, n = 0; DAYS_RE.lastIndex = 0; while ((x = DAYS_RE.exec(m.openingHours || ""))) { n++; hours[x[1].toLowerCase()] = x[2] === "closed" ? "" : x[2]; }
    if (r.hours && typeof r.hours === "object") { Object.assign(hours, r.hours); n = 7; }
    const isVideo = (u) => /\.(mp4|webm|m4v)(\?|$)/i.test(String(u || ""));
    return { ...m, templateId: window.AURAMENU_V2?.code(m.templateId) || m.templateId, hours: n >= 3 ? hours : {}, socials: { instagram: l.instagram || "", tiktok: l.tiktok || "", facebook: l.facebook || "" }, reviewUrl: l.review || "", mapsUrl: l.directions || "", logo: r.logo || "", video: r.video?.src ? { src: r.video.src, poster: r.video.poster || "", title: "" } : { src: isVideo(d.cover) ? d.cover : "", poster: "", title: "" }, accent: d.accent || "",
      categories: mapCategories(withStableIds(m.categories || []), (i) => ({ ...i, available: i.available === "limited" ? "limited" : i.available !== false, allergens: (i.allergens || []).map((a) => (typeof a === "object" ? a.en || a.tr || "" : String(a)).toLowerCase()), ingredients: Array.isArray(i.ingredients) ? i.ingredients.map((v) => (typeof v === "object" ? v.tr || v.en || "" : v)).join(", ") : i.ingredients || "", featured: Boolean(i.featured || i.bestseller) })) };
  }
  function toServer(m) {
    const hoursText = DAYS.some((d) => m.hours?.[d] !== undefined) ? DAYS.map((d) => `${d} ${m.hours?.[d] || "closed"}`).join("; ") : m.openingHours || "";
    const links = Object.fromEntries([["instagram", m.socials?.instagram], ["tiktok", m.socials?.tiktok], ["facebook", m.socials?.facebook], ["review", m.reviewUrl], ["directions", m.mapsUrl]].filter(([, v]) => /^https:\/\//i.test(v || "")));
    const design = { ...(m.design || {}) };
    if (/^https:\/\/\S+\.(mp4|webm|m4v)(\?|$)/i.test(m.video?.src || "")) design.cover = m.video.src; else if (/\.(mp4|webm|m4v)/i.test(design.cover || "")) delete design.cover;
    if (/^#[0-9a-f]{6}$/i.test(m.accent || "")) { design.accent = m.accent; design.primary = m.accent; }
    const { hours, socials, reviewUrl, mapsUrl, video, accent, ...rest } = m;
    return { ...rest, openingHours: hoursText.slice(0, 220), restaurant: { ...(m.restaurant || {}), links, ...(/^https:\/\//i.test(m.logo || "") ? { logo: m.logo } : {}), ...(DAYS.some((d) => m.hours?.[d] !== undefined) ? { hours: Object.fromEntries(DAYS.map((d) => [d, m.hours?.[d] || ""])) } : {}), ...(/^https:\/\/\S+\.(mp4|webm|m4v)(\?|$)/i.test(m.video?.src || "") ? { video: { src: m.video.src, ...(/^https:\/\//i.test(m.video.poster || "") ? { poster: m.video.poster } : {}) } } : {}) }, design,
      categories: mapCategories(m.categories, ({ video: _v, ...i }) => ({ ...i, available: i.available === "limited" ? "limited" : i.available !== false, bestseller: Boolean(i.featured), allergens: (i.allergens || []).slice(0, 20), ingredients: String(i.ingredients || "").split(",").map((v) => v.trim()).filter(Boolean).slice(0, 20) })) };
  }

  /* ── Data loading ──────────────────────────────────────────────────── */
  function demoMenu() {
    const saved = (() => { try { return JSON.parse(localStorage.getItem("am2-studio-demo") || "null"); } catch { return null; } })();
    if (saved) return saved;
    const d = byId.sofra, D = window.AURAMENU_DEMO, tr = (v) => (v && typeof v === "object" ? v.tr || v.en : v || "");
    return { id: "demo", slug: "sofra-ocakbasi", status: "demo", templateId: "std-01", businessName: d.restaurant.name, tagline: tr(d.restaurant.tagline), address: "Örnek Mah. Lezzet Sok. No: 7, Fatih / İstanbul", whatsapp: "905555555555", phone: "+90 555 555 55 55", currency: "TRY", menuLanguage: "tr",
      hours: { ...D.base.hours }, socials: { ...D.base.socials }, reviewUrl: "", mapsUrl: "", video: { src: "media/video/grill.mp4", poster: "media/video/grill-poster.jpg", title: "" },
      categories: D.sets.grill.map((c) => ({ name: tr(c.name), emoji: c.icon, items: c.items.map((i) => ({ name: tr(i.name), description: tr(i.desc), price: String(i.price), imageUrl: i.img, featured: (i.tags || []).includes("chef"), available: i.available ?? true, allergens: [...(i.allergens || [])], ingredients: tr(i.ingredients), video: "" })) })) };
  }
  async function req(path, opt = {}) {
    const headers = { "Content-Type": "application/json" };
    const r = await fetch(API + path, { ...opt, headers, credentials: "same-origin" }); const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`); return d;
  }
  async function load() {
    window.AuraMascot?.set(document.querySelector(".st-mascot"), "loading", 1400);
    if (DEMO) { menu = demoMenu(); $("banner").hidden = false; $("banner").textContent = t("demoBanner"); return boot(); }
    try {
      const response = await fetch("/api/auramenu/account/session", { cache: "no-store", credentials: "same-origin", signal: AbortSignal.timeout(8000) });
      if (!response.ok && response.status !== 401) throw Error("Session unavailable");
      const sess = response.ok ? await response.json() : {};
      if (!sess.user?.emailVerified) { location.replace(`/signin.html?lang=${S.lang}&next=${encodeURIComponent("studio.html" + location.search)}`); return; }
      $("hello").textContent = `${t("hello")} ${sess.user.name ? "· " + sess.user.name : ""}`;
    } catch { return showError(t("errLoad")); }
    // Use the current account's authoritative menu list, never another
    // restaurant left in localStorage from a previous account.
    let mine;
    try {
      const response = await fetch("/api/auramenu/account/menus", { cache: "no-store", credentials: "same-origin", signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw Error("Menus");
      mine = await response.json();
    } catch { return showError(t("errLoad")); }
    const menus = Array.isArray(mine.menus) ? mine.menus : [];
    const requested = params.get("id");
    let id = requested && menus.some(m => m.id === requested) ? requested : "";
    if (!id && menus.length > 1) return showMyMenus(menus);
    if (!id && menus.length === 1) id = menus[0].id;
    if (!id) return showNoMenu();
    try {
      const data = await req(`/dashboard/${encodeURIComponent(id)}`);
      menu = fromServer(data.menu || data);
      role = ["owner", "manager", "editor"].includes((data.menu || data).role) ? (data.menu || data).role : "owner";
      // The plan decides the designs: Standard/Annual → standard, Premium → premium (server enforces the same).
      const da = (data.menu || data).designAccess || {}, hasPremium = Array.isArray(da.premium) && da.premium.length > 0;
      designTier = da.standard && !hasPremium ? "standard" : !da.standard && hasPremium ? "premium" : null;
      canEdit = Boolean(menu.editAccess?.active || menu.billing?.active);
      if (!canEdit) { $("banner").hidden = false; $("banner").textContent = t("locked"); }
      boot();
    } catch { showNoMenu(); }
  }
  function showMyMenus(list) {
    $("panel").innerHTML = `<div class="st-card"><h2>${t("myMenus")}</h2><ul class="st-menus">${list.map((m) => `<li><span><b>${esc(m.businessName || m.slug)}</b><small>auramenu.space/${esc(m.slug)}</small></span><a class="am-btn am-btn--brand" href="studio.html?id=${encodeURIComponent(m.id)}&lang=${S.lang}">${t("openThis")}</a></li>`).join("")}</ul></div>`;
  }
  function showError(m) { $("panel").innerHTML = `<div class="st-card"><h2>${esc(m)}</h2></div>`; }
  function showNoMenu() {
    setTimeout(() => window.AuraMascot?.all(), 0);
    $("panel").innerHTML = `<div class="st-card st-empty"><span data-mascot="sleep"></span><h2>${t("noMenu")}</h2><p>${t("noMenuText")}</p><form id="idForm" class="st-row"><label class="am-field"><span>${t("menuId")}</span><input id="idIn" required></label><button class="am-btn am-btn--brand">${t("openId")}</button></form><a class="am-btn am-btn--ghost" href="builder.html?lang=${S.lang}">${t("create")}</a></div>`;
    $("idForm").onsubmit = (e) => { e.preventDefault(); location.href = `studio.html?id=${encodeURIComponent($("idIn").value.trim())}&lang=${S.lang}`; };
  }

  /* ── Preview (same render contract as builder.js) ──────────────────── */
  function engineMenu() {
    const selected = historicalMenu || menu;
    return { ...selected, theme: selected.accent ? { accent: selected.accent } : selected.theme, menuLanguage: S.lang, categories: mapCategories(selected.categories, i => ({ ...i, imageUrl: i.imageData || i.imageUrl, tags: i.featured ? ["chef"] : [] })) };
  }
  function loadFrame() {
    frameReady = false;
    const selected = historicalMenu || menu;
    const legacyFiles = { modern: "c.html", orbit: "b.html", maison: "a.html", taste3d: "d.html" };
    const legacy = historicalMenu && Object.hasOwn(legacyFiles, selected.templateId) ? legacyFiles[selected.templateId] : "";
    $("preview").src = legacy
      ? `${legacy}?embedded=1`
      : `menu-v2.html?design=${encodeURIComponent(byId[selected.templateId] ? selected.templateId : "std-01")}&embedded=1`;
    $("designName").textContent = byId[selected.templateId]?.name || selected.templateId;
  }
  let pt; function push() { clearTimeout(pt); pt = setTimeout(() => frameReady && $("preview").contentWindow?.postMessage({ type: "auramenu:render", menu: engineMenu(), draft: true }, location.origin === "null" ? "*" : location.origin), 80); }
  window.addEventListener("message", (e) => { if (e.source === $("preview").contentWindow && e.data?.type === "auramenu:template-ready") { frameReady = true; push(); } });

  /* ── Tabs ──────────────────────────────────────────────────────────── */
  const field = (label, key, val, type = "text", extra = "") => `<label class="am-field"><span>${label}</span><input type="${type}" data-k="${key}" value="${esc(val)}" ${extra}></label>`;
  const analyticsTitle = () => ({ tr: "Analizler", en: "Analytics", ar: "الإحصاءات" })[S.lang] || "Analytics";
  const photoCopy = {
    en: { upload: "Choose a photo", remove: "Remove photo", invalidPhoto: "Choose a JPEG, PNG, WebP or AVIF image.", sourceTooLarge: "Choose a photo under 20 MB.", photoTooLarge: "This photo could not be compressed." },
    tr: { upload: "Fotoğraf seç", remove: "Fotoğrafı kaldır", invalidPhoto: "JPEG, PNG, WebP veya AVIF seçin.", sourceTooLarge: "20 MB altında bir fotoğraf seçin.", photoTooLarge: "Bu fotoğraf sıkıştırılamadı." },
    ar: { upload: "اختر صورة", remove: "إزالة الصورة", invalidPhoto: "اختر صورة JPEG أو PNG أو WebP أو AVIF.", sourceTooLarge: "اختر صورة بحجم أقل من 20 ميغابايت.", photoTooLarge: "تعذر ضغط هذه الصورة." },
  };
  const photoLabels = () => photoCopy[S.lang] || photoCopy.en;
  function itemOptions(item, categoryIndex, itemIndex) {
    const labels = {
      en: ["Variants", "Extras", "Add", "Remove"], tr: ["Seçenekler", "Ekstralar", "Ekle", "Kaldır"],
      ar: ["الخيارات", "الإضافات", "إضافة", "إزالة"],
    };
    const [variants, extras, add, remove] = labels[S.lang] || labels.en;
    return [["variants", variants], ["extras", extras]].map(([key, title]) => {
      const scope = `${categoryIndex}:${itemIndex}:${key}`;
      const options = item[key] || [];
      return `<fieldset class="st-wide st-order-options"><legend>${title}</legend>${options.map((option, index) => {
        const value = (typeof option.name === "object" ? option.name?.[S.lang] || "" : option.name) || "";
        const code = `${scope}:${index}`;
        return `<div class="st-row"><label class="am-field">${t("name")}<input maxlength="100" data-option-field="${code}:name" value="${esc(value)}"></label>
          <label class="am-field">${t("price")}<input maxlength="40" inputmode="decimal" data-option-field="${code}:price" value="${esc(option.price)}"></label>
          <button type="button" class="am-btn am-btn--sm am-btn--ghost" data-option-remove="${code}">${remove}</button></div>`;
      }).join("")}${options.length < 20 ? `<button type="button" class="am-btn am-btn--sm am-btn--ghost" data-option-add="${scope}">${add}</button>` : ""}</fieldset>`;
    }).join("");
  }
  const views = {
    analytics() {
      return `<div class="st-card"><h2>${analyticsTitle()}</h2><div id="studioAnalytics"></div></div>`;
    },
    team() {
      return `<div class="st-card"><h2>${t("tTeam")}</h2><p class="st-muted">${t("teamIntro")}</p><ul class="st-menus" id="teamList"><li>…</li></ul>${role === "owner" ? `<form class="st-row st-team-add" id="teamForm"><label class="am-field"><span>${t("teamEmail")}</span><input id="teamEmail" type="email" required autocomplete="off"></label><label class="am-field"><span>${t("teamRole")}</span><select id="teamRole"><option value="editor">${t("rEditor")}</option><option value="manager">${t("rManager")}</option></select></label><button class="am-btn am-btn--brand">${t("teamAdd")}</button></form><p class="st-muted">${t("teamNote")}</p>` : ""}</div>`;
    },
    overview() {
      const items = menu.categories.flatMap((c) => c.items), sold = items.filter((i) => i.available === false).length;
      const url = new URL(`/${encodeURIComponent(menu.slug || "")}`, publicBase);
      const history = historyCopy[S.lang] || historyCopy.en;
      return `<div class="st-card st-hero"><h2>${t("ovTitle")}</h2><div class="st-stats"><div><b>${items.length}</b><span>${t("ovItems")}</span></div><div><b>${menu.categories.length}</b><span>${t("ovCats")}</span></div><div><b>${sold}</b><span>${t("ovSold")}</span></div><div><b>${esc(byId[menu.templateId]?.name || "—")}</b><span>${t("ovDesign")}</span></div></div></div>
        <div class="st-card"><h3>${t("ovUrl")}</h3><div class="st-url"><code>${esc(url.host + url.pathname)}</code><button class="am-btn am-btn--sm" data-copy="${esc(url.href)}">${t("copy")}</button></div>${!DEMO && menu.canPublish ? `<button type="button" class="am-btn am-btn--brand" data-publish>${publishing().publish}</button>` : ""}</div>
        ${!DEMO && Number.isSafeInteger(menu.revision) ? `<div class="st-card"><button type="button" class="am-btn am-btn--ghost" data-history>${history[0]}</button><div id="publicationHistory" aria-live="polite"></div></div>` : ""}
        <div class="st-card"><h3>${t("quick")}</h3><div class="st-quick"><button data-go="menu">✏️ ${t("qPrice")}</button><button data-go="menu">🚫 ${t("qSold")}</button><button data-go="design">🎨 ${t("qDesign")}</button><button data-go="qr">🔳 ${t("qQr")}</button></div></div>`;
    },
    menu() {
      const tools = !DEMO && Number.isSafeInteger(menu.revision) && canEdit ? '<section id="studioAuri" class="st-card"></section>' : '';
      const [photoLabel, addSubcategory, showCategory] = categoryLabels();
      const renderCategories = (categories, parent = "") => categories.map((c, index) => {
        const ci = parent ? `${parent}.${index}` : String(index);
        return `<section class="st-card st-cat"><div class="st-cat-head"><input class="st-emoji" data-c="${ci}" data-ck="emoji" value="${esc(c.emoji || "🍽️")}" aria-label="${t("icon")}" maxlength="4"><input class="st-cat-name" data-c="${ci}" data-ck="name" value="${esc(c.name)}" aria-label="${t("cat")}"><button class="st-ico" data-cmove="${ci}:-1" aria-label="${t("up")}">↑</button><button class="st-ico" data-cmove="${ci}:1" aria-label="${t("down")}">↓</button><button class="st-ico st-del" data-cdel="${ci}" aria-label="${t("remove")}">✕</button></div>
        <div class="st-row"><label class="am-field"><span>${photoLabel}</span><input type="url" data-c="${ci}" data-ck="imageUrl" value="${esc(c.imageUrl)}"></label>
        <label class="am-field">${photoLabels().upload}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" data-category-photo="${ci}"></label>
        <button type="button" class="am-btn am-btn--sm am-btn--ghost" data-category-photo-remove="${ci}" ${c.imageUrl || c.imageData ? "" : "hidden"}>${photoLabels().remove}</button>
        <label class="am-check"><input type="checkbox" data-category-visible="${ci}" ${c.visible !== false ? "checked" : ""}> ${showCategory}</label></div>
        ${c.items.map((it, ii) => `<details class="st-item"${ii === 0 && ci === "0" ? " open" : ""}><summary>${it.imageUrl ? `<img src="${esc(it.imageUrl)}" alt="" loading="lazy">` : `<span class="st-noimg">${esc(c.emoji || "🍽️")}</span>`}<b>${esc(it.name || "—")}</b><span class="st-av st-av--${it.available === false ? "out" : it.available === "limited" ? "low" : "on"}"></span><em>${esc(it.price)} ${esc(menu.currency || "TRY")}</em></summary>
          <div class="st-item-grid">${["name", "price"].map((k) => `<label class="am-field"><span>${t(k)}</span><input data-c="${ci}" data-i="${ii}" data-ik="${k}" value="${esc(it[k])}" ${k === "price" ? 'inputmode="decimal"' : ""}></label>`).join("")}
          <label class="am-field st-wide"><span>${t("desc")}</span><textarea rows="2" data-c="${ci}" data-i="${ii}" data-ik="description">${esc(it.description)}</textarea></label>
          <label class="am-field st-wide"><span>${t("ingredients")}</span><input data-c="${ci}" data-i="${ii}" data-ik="ingredients" value="${esc(it.ingredients)}"></label>
          <label class="am-field"><span>${t("photo")}</span><input type="url" data-c="${ci}" data-i="${ii}" data-ik="imageUrl" value="${esc(it.imageUrl)}"></label>
          <div class="st-wide st-row"><label class="am-field">${photoLabels().upload}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" data-image-upload="${ci}:${ii}" ${canEdit ? "" : "disabled"}></label>
          <button type="button" class="am-btn am-btn--sm am-btn--ghost" data-image-remove="${ci}:${ii}" ${it.imageUrl || it.imageData || it.imageSmall ? "" : "hidden"}>${photoLabels().remove}</button></div>
          <label class="am-field"><span>${t("video")}</span><input type="url" data-c="${ci}" data-i="${ii}" data-ik="video" value="${esc(it.video)}"></label>
          <fieldset class="st-wide st-seg"><legend>${t("avail")}</legend>${[[true, "aOn"], ["limited", "aLow"], [false, "aOut"]].map(([v, k]) => `<label><input type="radio" name="av-${ci}-${ii}" data-c="${ci}" data-i="${ii}" data-av="${v}" ${String(it.available ?? true) === String(v) ? "checked" : ""}><span>${t(k)}</span></label>`).join("")}<label class="st-feat"><input type="checkbox" data-c="${ci}" data-i="${ii}" data-feat ${it.featured ? "checked" : ""}><span>⭐ ${t("featured")}</span></label></fieldset>
          <fieldset class="st-wide st-al"><legend>${t("allergens")}</legend>${ALLERGENS.map((a) => `<label><input type="checkbox" data-c="${ci}" data-i="${ii}" data-al="${a}" ${(it.allergens || []).includes(a) ? "checked" : ""}><span>${a}</span></label>`).join("")}</fieldset>
          ${window.AuraMenuDishTranslations.fields(it, S.lang, esc, ci, ii)}
          ${itemOptions(it, ci, ii)}
          <div class="st-wide st-item-actions"><button class="st-ico" data-imove="${ci}:${ii}:-1">↑</button><button class="st-ico" data-imove="${ci}:${ii}:1">↓</button><button class="am-btn am-btn--sm am-btn--ghost st-del" data-idel="${ci}:${ii}">${t("remove")}</button></div></div></details>`).join("")}
        <button class="st-add" data-iadd="${ci}">${t("addItem")}</button>
        ${ci.split(".").length < 3 ? `<button class="st-add" data-subcategory="${ci}">${addSubcategory}</button>` : ""}
        </section>${renderCategories(c.subcategories || [], ci)}`;
      }).join("");
      return tools + renderCategories(menu.categories) + `<button class="am-btn am-btn--ghost" data-cadd style="width:100%">${t("addCat")}</button>`;
    },
    design() {
      const switches = ["images", "categoryImages", "prices"].map((key, index) => `<label class="am-check"><input type="checkbox" data-design-switch="${key}" ${menu.design?.[key] !== false ? "checked" : ""}> ${categoryLabels()[index + 3]}</label>`).join(" ");
      return `<div class="st-card"><h2>${t("dTitle")}</h2><p class="st-muted">${t("dText")}</p><div class="st-row">${switches}</div><div class="st-designs">${designs.filter((d) => !designTier || d.tier === designTier || d.code === menu.templateId).map((d) => `<button class="st-design${d.code === menu.templateId ? " is-on" : ""}" data-design="${d.code}"><img src="media/gallery-v3/${d.id}.webp?v=category-first-1" alt="" loading="lazy"><span>${esc(d.name)}${d.tier === "premium" ? " ★" : ""}</span>${d.code === menu.templateId ? `<em>${t("current")}</em>` : ""}</button>`).join("")}</div></div>`;
    },
    info() {
      const h = menu.hours || {}, s = menu.socials || {};
      return `<div class="st-card"><h3>${t("iBiz")}</h3><div class="st-grid">${field(t("bizName"), "businessName", menu.businessName)}${field(t("tagline"), "tagline", menu.tagline)}${field(t("address"), "address", menu.address)}${field(t("maps"), "mapsUrl", menu.mapsUrl, "url")}${field(t("review"), "reviewUrl", menu.reviewUrl, "url")}${field(t("wa"), "whatsapp", menu.whatsapp, "tel")}${field(t("phone"), "phone", menu.phone, "tel")}<label class="am-field"><span>🎨</span><input type="color" data-k="accent" value="${esc(menu.accent || (byId[menu.templateId]?.accent) || "#6E2037")}"></label><label class="am-field"><span>${t("currency")}</span><select data-k="currency">${["TRY", "USD", "EUR", "TND"].map((c) => `<option ${c === menu.currency ? "selected" : ""}>${c}</option>`).join("")}</select></label></div></div>
        <div class="st-card"><h3>${t("hours")}</h3><div class="st-hours">${DAYS.map((d, i) => { const [a, b] = (h[d] || "").split("-"); return `<div class="st-hour"><b>${t("days")[i]}</b><input type="time" data-h="${d}" data-p="0" value="${esc(a || "")}"><span>–</span><input type="time" data-h="${d}" data-p="1" value="${esc(b || "")}"><label class="am-check"><input type="checkbox" data-hclosed="${d}" ${h[d] ? "" : "checked"}> ${t("closed")}</label></div>`; }).join("")}</div></div>
        <div class="st-card"><h3>${t("socials")}</h3><div class="st-grid">${["instagram", "tiktok", "facebook"].map((k) => `<label class="am-field"><span>${k[0].toUpperCase() + k.slice(1)}</span><input type="url" data-s="${k}" value="${esc(s[k] || "")}"></label>`).join("")}</div></div>`;
    },
    media() {
      const v = menu.video || {};
      return `<div class="st-card"><h2>🎬 ${t("mTitle")}</h2><p class="st-muted">${t("mText")}</p><div class="st-grid">${field(t("vSrc"), "video.src", v.src, "url")}${field(t("vPoster"), "video.poster", v.poster, "url")}${field(t("vTitle"), "video.title", v.title)}</div>${v.src ? `<video class="st-vid" src="${esc(v.src)}" muted loop playsinline autoplay></video>` : ""}<button class="am-btn am-btn--sm am-btn--ghost" data-vremove>${t("vRemove")}</button></div>`;
    },
    qr() {
      return `<div class="st-card"><h2>${t("qTitle")}</h2><p class="st-muted">${t("qText")}</p><div id="studioQr"></div></div>
        <div class="st-card"><h3>${t("nfcTitle")}</h3>${!DEMO && role === "owner" ? `<div id="studioNfc"></div>` : `<p class="st-muted">${t("nfcText")}</p><a class="am-btn am-btn--ghost" href="https://auradigitalworks.com/nfc" target="_blank" rel="noopener">${t("nfcBtn")}</a>`}</div>`;
    },
    plan() {
      if (DEMO || !menu.billing) return `<div class="st-card"><h2>${t("pTitle")}</h2><p class="st-muted">${t("pNoData")}</p></div>`;
      const b = menu.billing;
      return `<div class="st-card"><h2>${t("pTitle")}</h2><div class="st-stats"><div><b>${esc(b.planName || "—")}</b><span>${Number.isFinite(b.amount) ? esc(window.AURA_MENU_CONFIG.formatPrice(b.amount, S.lang)) : "—"}</span></div><div><b>${b.paidUntil ? new Date(b.paidUntil).toLocaleDateString(S.lang) : "—"}</b><span>${t("pPaid")}</span></div></div><a class="am-btn am-btn--brand" href="status.html?id=${encodeURIComponent(menu.id)}&lang=${S.lang}">${t("pDetails")}</a></div>`;
    },
  };

  function render() {
    if (!allowed(tab) || (DEMO && tab === "analytics")) tab = "overview";
    const analyticsButton = document.querySelector('[data-tab="analytics"]');
    analyticsButton.querySelector("span").textContent = analyticsTitle();
    document.querySelectorAll("[data-tab]").forEach((b) => { b.hidden = b.dataset.tab === "analytics" && DEMO || !DEMO && !allowed(b.dataset.tab); });
    if (role !== "owner" && !DEMO && canEdit) { $("banner").hidden = false; $("banner").textContent = t(role === "editor" ? "roleEditor" : "roleManager"); }
    document.querySelectorAll("[data-tab]").forEach((b) => (b.dataset.tab === tab ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
    $("panel").innerHTML = views[tab](); wire();
    $("bizName").textContent = menu.businessName || "AuraMenu";
    const st = DEMO ? "demo" : (menu.status === "approved" && menu.paymentStatus === "paid" && (!menu.billing || menu.billing.active)) ? "live" : menu.status === "pending" ? "pending" : "draft";
    $("statusBadge").textContent = t("status")[st]; $("statusBadge").dataset.s = st;
    $("openMenu").href = DEMO ? `menu-v2.html?design=${menu.templateId}` : new URL(`/${encodeURIComponent(menu.slug || "")}`, publicBase).href;
    const auri = $("studioAuri");
    if (auri) {
      const path = `/account/menus/${encodeURIComponent(menu.id)}/auri/`;
      window.AuraMenuStudioAuri.mount(auri, {
        lang: S.lang, menu, canChange: () => !dirty && !$("save").disabled,
        request: (action, body) => req(path + action, { method: "POST", body: JSON.stringify(body) }),
        reload: async () => {
          const result = await req(`/dashboard/${encodeURIComponent(menu.id)}`);
          menu = fromServer(result.menu);
          render();
          push();
        },
      });
    }
    if (tab === "qr") {
      drawQr();
      const nfc = $("studioNfc");
      if (nfc) window.AuraMenuStudioNfc.mount(nfc, {
        lang: S.lang, productCatalogue: window.AURA_MENU_CONFIG.nfcProducts,
        request: options => req(`/account/menus/${encodeURIComponent(menu.id)}/nfc`, options),
      });
    }
    if (tab === "team") loadTeam();
    if (tab === "analytics") {
      const path = `/account/menus/${encodeURIComponent(menu.id)}/analytics`;
      window.AuraMenuStudioAnalytics.mount($("studioAnalytics"), {
        lang: S.lang, path: API + path,
        request: (query, options) => req(path + (query.size ? "?" + query : ""), options),
      });
    }
  }
  const changed = () => { dirty = true; $("save").classList.add("is-dirty"); push(); };
  function wire() {
    const P = $("panel");
    P.querySelectorAll("[data-k]").forEach((el) => el.addEventListener("input", () => { const k = el.dataset.k; if (k.startsWith("video.")) { menu.video = menu.video || {}; menu.video[k.slice(6)] = el.value.trim(); } else menu[k] = el.value; if (k === "businessName") $("bizName").textContent = el.value; changed(); }));
    P.querySelectorAll("[data-s]").forEach((el) => el.addEventListener("input", () => { menu.socials = menu.socials || {}; menu.socials[el.dataset.s] = el.value.trim(); changed(); }));
    const hours = () => { menu.hours = menu.hours || {}; DAYS.forEach((d) => { const closed = P.querySelector(`[data-hclosed="${d}"]`).checked; const a = P.querySelector(`[data-h="${d}"][data-p="0"]`).value, b = P.querySelector(`[data-h="${d}"][data-p="1"]`).value; menu.hours[d] = closed || !a || !b ? "" : `${a}-${b}`; }); menu.openingHours = ""; changed(); };
    P.querySelectorAll("[data-h],[data-hclosed]").forEach((el) => el.addEventListener("change", hours));
    P.querySelectorAll("[data-ck]").forEach((el) => el.addEventListener("input", () => { const category = categoryAt(el.dataset.c); category[el.dataset.ck] = el.value; if (el.dataset.ck === "imageUrl") delete category.imageData; changed(); }));
    P.querySelectorAll("[data-ik]").forEach((el) => el.addEventListener("input", () => { const it = categoryAt(el.dataset.c).items[el.dataset.i]; it[el.dataset.ik] = el.value; if (el.dataset.ik === "name") el.closest("details").querySelector("summary b").textContent = el.value || "—"; changed(); }));
    P.querySelectorAll("[data-fr-field]").forEach(input => input.addEventListener("input", () => {
      const item = categoryAt(input.dataset.frCategory).items[input.dataset.frItem];
      window.AuraMenuDishTranslations.change(item, input.dataset.frField, input.value);
      changed();
    }));
    const productFor = code => {
      const [category, item] = code.split(":");
      return categoryAt(category)?.items[item];
    };
    P.querySelectorAll("[data-category-photo]").forEach(input => input.addEventListener("change", async () => {
      const file = input.files[0];
      const category = categoryAt(input.dataset.categoryPhoto);
      if (!file || !category || !canEdit) return;
      input.disabled = true;
      try {
        const image = await window.AuraMenuPhoto.compress(file, photoLabels());
        if (category !== categoryAt(input.dataset.categoryPhoto)) return;
        category.imageData = image;
        changed(); render();
      } catch (error) { toast(error.message); }
      finally { input.value = ""; input.disabled = false; }
    }));
    P.querySelectorAll("[data-category-photo-remove]").forEach(button => button.onclick = () => {
      if (!canEdit) return;
      const category = categoryAt(button.dataset.categoryPhotoRemove);
      category.imageUrl = "";
      delete category.imageData;
      changed(); render();
    });
    P.querySelectorAll("[data-image-upload]").forEach(input => input.addEventListener("change", async () => {
      const file = input.files[0];
      const identity = menu, product = productFor(input.dataset.imageUpload);
      const remove = input.closest(".st-row").querySelector("[data-image-remove]");
      if (!file || !product || !canEdit) return;
      input.disabled = true;
      try {
        const image = await window.AuraMenuPhoto.compress(file, photoLabels());
        if (menu !== identity || product !== productFor(input.dataset.imageUpload)) return;
        product.imageData = image;
        product.imageSmall = "";
        remove.hidden = false;
        changed();
      } catch (error) {
        toast(error.message);
      } finally {
        input.value = "";
        input.disabled = false;
      }
    }));
    P.querySelectorAll("[data-image-remove]").forEach(button => button.onclick = () => {
      const product = productFor(button.dataset.imageRemove);
      if (!product || !canEdit) return;
      product.imageUrl = "";
      product.imageSmall = "";
      delete product.imageData;
      const url = button.closest("details").querySelector('[data-ik="imageUrl"]');
      if (url) url.value = "";
      button.hidden = true;
      changed();
    });
    function optionGroup(code) {
      const [category, index, key, optionIndex, field] = code.split(":");
      const item = categoryAt(category).items[index];
      const options = item[key] ||= [];
      return { options, optionIndex: Number(optionIndex), field, category, index };
    }
    function refreshOptionGroup(category, index) {
      changed();
      render();
      const details = P.querySelector(`[data-ik="name"][data-c="${category}"][data-i="${index}"]`)?.closest("details");
      if (details) details.open = true;
    }
    P.querySelectorAll("[data-option-field]").forEach(input => input.oninput = () => {
      const { options, optionIndex, field } = optionGroup(input.dataset.optionField);
      const option = options[optionIndex];
      if (field === "name" && typeof option.name === "object" && option.name !== null) option.name[S.lang] = input.value;
      else option[field] = input.value;
      changed();
    });
    P.querySelectorAll("[data-option-add]").forEach(button => button.onclick = () => {
      const { options, category, index } = optionGroup(button.dataset.optionAdd);
      options.push({ name: "", price: "" });
      refreshOptionGroup(category, index);
    });
    P.querySelectorAll("[data-option-remove]").forEach(button => button.onclick = () => {
      const { options, optionIndex, category, index } = optionGroup(button.dataset.optionRemove);
      options.splice(optionIndex, 1);
      refreshOptionGroup(category, index);
    });
    P.querySelectorAll("[data-av]").forEach((el) => el.addEventListener("change", () => { const v = el.dataset.av; categoryAt(el.dataset.c).items[el.dataset.i].available = v === "true" ? true : v === "false" ? false : "limited"; el.closest("details").querySelector(".st-av").className = `st-av st-av--${v === "false" ? "out" : v === "limited" ? "low" : "on"}`; changed(); }));
    P.querySelectorAll("[data-feat]").forEach((el) => el.addEventListener("change", () => { categoryAt(el.dataset.c).items[el.dataset.i].featured = el.checked; changed(); }));
    P.querySelectorAll("[data-al]").forEach((el) => el.addEventListener("change", () => { const it = categoryAt(el.dataset.c).items[el.dataset.i]; const s = new Set(it.allergens || []); el.checked ? s.add(el.dataset.al) : s.delete(el.dataset.al); it.allergens = [...s]; changed(); }));
    const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; };
    P.querySelectorAll("[data-cmove]").forEach(button => button.onclick = () => {
      const [path, direction] = button.dataset.cmove.split(":");
      move(categorySiblings(path), categoryIndex(path), Number(direction));
      changed(); render();
    });
    P.querySelectorAll("[data-imove]").forEach(button => button.onclick = () => {
      const [path, index, direction] = button.dataset.imove.split(":");
      move(categoryAt(path).items, Number(index), Number(direction));
      changed(); render();
    });
    P.querySelectorAll("[data-cdel]").forEach(button => button.onclick = () => {
      const path = button.dataset.cdel;
      if (confirm(`${t("remove")}: ${categoryAt(path).name}?`)) {
        categorySiblings(path).splice(categoryIndex(path), 1); changed(); render();
      }
    });
    P.querySelectorAll("[data-idel]").forEach(button => button.onclick = () => {
      const [path, index] = button.dataset.idel.split(":");
      categoryAt(path).items.splice(Number(index), 1); changed(); render();
    });
    P.querySelectorAll("[data-iadd]").forEach(button => button.onclick = () => {
      const path = button.dataset.iadd;
      const items = categoryAt(path).items;
      if (items.length >= 20) return;
      items.push({ id: crypto.randomUUID(), name: "", description: "", price: "", imageUrl: "", available: true, allergens: [], ingredients: "", video: "" });
      changed(); render();
      const input = P.querySelector(`[data-c="${path}"][data-i="${items.length - 1}"][data-ik="name"]`);
      if (input) { input.closest("details").open = true; input.focus(); }
    });
    const newCategory = () => ({ id: crypto.randomUUID(), name: t("cat"), emoji: "🍽️", items: [] });
    P.querySelector("[data-cadd]")?.addEventListener("click", () => {
      if (menu.categories.length >= 12) return;
      menu.categories.push(newCategory()); changed(); render();
    });
    P.querySelectorAll("[data-subcategory]").forEach(button => button.onclick = () => {
      const category = categoryAt(button.dataset.subcategory);
      (category.subcategories ||= []).push(newCategory()); changed(); render();
    });
    P.querySelectorAll("[data-category-visible]").forEach(input => input.onchange = () => {
      categoryAt(input.dataset.categoryVisible).visible = input.checked; changed();
    });
    P.querySelectorAll("[data-design-switch]").forEach(input => input.onchange = () => {
      (menu.design ||= {})[input.dataset.designSwitch] = input.checked; changed();
    });
    P.querySelectorAll("[data-design]").forEach((b) => (b.onclick = () => { menu.templateId = b.dataset.design; changed(); loadFrame(); render(); }));
    P.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => go(b.dataset.go)));
    P.querySelectorAll("[data-copy]").forEach((b) => (b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); toast(t("copied")); } catch {} }));
    P.querySelector("[data-vremove]")?.addEventListener("click", () => { menu.video = { src: "", poster: "", title: "" }; changed(); render(); });
    P.querySelector("[data-history]")?.addEventListener("click", () => loadHistory());
    P.querySelector("[data-publish]")?.addEventListener("click", async (event) => {
      if (dirty) return toast(publishing().save);
      const button = event.currentTarget;
      button.disabled = true;
      try {
        const { menu: published } = await req(`/dashboard/${encodeURIComponent(menu.id)}/publish`, { method: "POST" });
        menu = fromServer(published);
        render();
        toast(publishing().published);
      } catch {
        toast(publishing().failed);
      } finally {
        button.disabled = false;
      }
    });
  }
  async function loadHistory(before) {
    const panel = $("publicationHistory");
    const [title, preview, restore, current, empty, confirmation, restored, more] = historyCopy[S.lang] || historyCopy.en;
    const [publishLabel, previewing, system, member, admin, legacy] = historyPublish[S.lang] || historyPublish.en;
    const actor = { system, customer: member, admin, "legacy-token": legacy };
    const path = `/dashboard/${encodeURIComponent(menu.id)}/revisions`;
    const mayPublish = ["owner", "manager"].includes(role);
    try {
      const { revisions, nextBefore } = await req(path + (before ? `?before=${before}` : ""));
      if (!panel.isConnected) return;
      panel.innerHTML = revisions.length ? `<ul class="st-menus">${revisions.map((version) => `<li>
        <span><b>#${esc(version.revision)}</b> <small>${esc(new Date(version.publishedAt).toLocaleString(S.lang))} ·
          ${esc(version.actorName || actor[version.actorType] || system)}</small></span>
        <button type="button" class="am-btn am-btn--sm" data-history-preview="${esc(version.revision)}">${preview}</button>
        ${mayPublish ? `<button type="button" class="am-btn am-btn--ghost am-btn--sm" data-history-preview="${esc(version.revision)}" data-prepare-restore>${restore}</button>` : ""}
      </li>`).join("")}</ul>` : `<p>${empty}</p>`;
      panel.insertAdjacentHTML("beforeend", `<div data-history-selection></div>${nextBefore ? `<button type="button" class="am-btn am-btn--sm" data-history-more>${more}</button>` : ""}`);
      panel.querySelector("[data-history-more]")?.addEventListener("click", () => loadHistory(nextBefore));
      const selection = panel.querySelector("[data-history-selection]");
      for (const button of panel.querySelectorAll("[data-history-preview]")) {
        button.onclick = async () => {
          const version = Number(button.dataset.historyPreview);
          const expectedRevision = menu.revision;
          button.disabled = true;
          try {
            const result = await req(`${path}/${version}`);
            if (!panel.isConnected) return;
            historicalMenu = fromServer(result.menu);
            loadFrame();
            selection.innerHTML = `<p>${previewing} #${version}</p>
              <button type="button" class="am-btn am-btn--sm" data-history-current>${current}</button>
              ${mayPublish && button.hasAttribute("data-prepare-restore") ? `<button type="button" class="am-btn am-btn--brand" data-history-publish>${publishLabel}</button>` : ""}`;
            selection.querySelector("[data-history-current]").onclick = () => {
              historicalMenu = null;
              selection.replaceChildren();
              loadFrame();
            };
            const publishButton = selection.querySelector("[data-history-publish]");
            if (publishButton) publishButton.onclick = async () => {
              if (dirty || $("save").disabled) return toast(publishing().save);
              if (!confirm(confirmation)) return;
              publishButton.disabled = true;
              try {
                const response = await req(`${path}/${version}`, {
                  method: "POST", body: JSON.stringify({ expectedRevision, publish: true }),
                });
                menu = fromServer(response.menu);
                historicalMenu = null;
                loadFrame();
                render();
                loadHistory();
                toast(restored);
              } catch (error) {
                toast(error.message);
              } finally {
                publishButton.disabled = false;
              }
            };
          } catch (error) {
            toast(error.message);
          } finally {
            button.disabled = false;
          }
        };
      }
    } catch (error) {
      panel.textContent = `${title} · ${error.message}`;
    }
  }
  async function loadTeam() {
    if (DEMO) { const l = $("teamList"); if (l) l.innerHTML = `<li><span><b>demo@auramenu.space</b><small>${t("rOwner")}</small></span></li>`; return; }
    const base = `/api/auramenu/account/menus/${encodeURIComponent(menu.id)}/members`;
    const call = async (url, opt = {}) => { const r = await fetch(url, { ...opt, credentials: "same-origin", headers: { "Content-Type": "application/json" } }); const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`); return d; };
    const draw = async () => {
      const list = $("teamList"); if (!list) return;
      try {
        const d = await call(base);
        const label = { owner: t("rOwner"), manager: t("rManager"), editor: t("rEditor") };
        list.innerHTML = d.members.map((m) => `<li><span><b>${esc(m.name || m.email)}${m.you ? ` · ${t("you")}` : ""}</b><small>${esc(m.email)} · ${label[m.role] || esc(m.role)}</small></span>${m.role !== "owner" && (role === "owner" || m.you) ? `<button class="am-btn am-btn--ghost am-btn--sm" data-rm="${esc(m.id)}" data-self="${m.you ? 1 : 0}">${m.you ? t("teamLeave") : t("teamRemove")}</button>` : ""}</li>`).join("");
        list.querySelectorAll("[data-rm]").forEach((b) => (b.onclick = async () => {
          if (!confirm(`${b.textContent}?`)) return;
          try { await call(`${base}/${encodeURIComponent(b.dataset.rm)}`, { method: "DELETE" }); if (b.dataset.self === "1") { localStorage.removeItem("auraMenuLastRequest"); return location.replace(`studio.html?lang=${S.lang}`); } draw(); } catch (e) { toast(e.message); }
        }));
      } catch (e) { list.innerHTML = `<li>${esc(t("teamErr"))}</li>`; }
    };
    const form = $("teamForm");
    if (form) form.onsubmit = async (e) => {
      e.preventDefault();
      try { await call(base, { method: "POST", body: JSON.stringify({ email: $("teamEmail").value.trim(), role: $("teamRole").value }) }); $("teamEmail").value = ""; toast(t("teamAdded")); draw(); }
      catch (err) { toast(err.message); }
    };
    draw();
  }
  function drawQr() {
    window.AuraMenuStudioQr.mount($("studioQr"), {
      lang: S.lang, menuUrl: new URL(`/${encodeURIComponent(menu.slug || "")}`, publicBase),
      name: menu.slug || "auramenu", published: DEMO ||
        (Boolean(menu.slug) && menu.status === "approved" && menu.paymentStatus === "paid" && (!menu.billing || menu.billing.active)),
    });
  }
  function go(name) { if (historicalMenu) { historicalMenu = null; loadFrame(); } tab = name; render(); document.body.classList.remove("is-nav"); $("panel").scrollTop = 0; window.scrollTo({ top: 0 }); }
  function toast(m) { const el = $("toast"); el.textContent = m; el.classList.add("is-on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("is-on"), 2600); }

  async function save() {
    if (DEMO) { try { localStorage.setItem("am2-studio-demo", JSON.stringify(menu)); } catch {} dirty = false; $("save").classList.remove("is-dirty"); return toast(t("savedDemo"), window.AuraMascot?.set(document.querySelector(".st-mascot"), "celebrate", 2600)); }
    if (!canEdit) return toast(t("locked"));
    $("save").disabled = true;
    try { const d = await req(`/dashboard/${encodeURIComponent(menu.id)}`, { method: "PATCH", body: JSON.stringify({ ...toServer(menu), expectedRevision: menu.revision }) }); if (d.menu) menu = fromServer({ ...toServer(menu), ...d.menu }); dirty = false; $("save").classList.remove("is-dirty"); toast(t("saved")); window.AuraMascot?.set(document.querySelector(".st-mascot"), "celebrate", 2600); }
    catch (e) { toast(t("errSave") + e.message); } finally { $("save").disabled = false; }
  }

  function boot() {
    menu.categories = withStableIds(menu.categories || []);
    if (!byId[menu.templateId]) menu.legacyTemplate = menu.templateId;
    loadFrame(); render();
  }
  S.init(copy); S.onLang(() => { if (menu) { if (historicalMenu) { historicalMenu = null; loadFrame(); } render(); push(); } });
  document.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => go(b.dataset.tab)));
  $("save").onclick = save;
  $("burger").onclick = () => document.body.classList.toggle("is-nav");
  $("logout").onclick = async () => {
    try {
      if (!DEMO) {
        const response = await fetch("/api/auramenu/account/logout", { method: "POST", credentials: "same-origin", signal: AbortSignal.timeout(8000) });
        if (!response.ok) throw Error("Sign-out failed");
      }
      location.replace(`/signin.html?lang=${S.lang}`);
    } catch { toast(t("errLoad")); }
  };
  window.addEventListener("pageshow", event => {
    if (!DEMO && event.persisted) location.reload();
  });
  addEventListener("beforeunload", (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });
  addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "s") { e.preventDefault(); save(); } });
  load();
})();
