(() => {
  const labels = {
    en: ["French dish text", "French name", "French description"],
    tr: ["Fransızca ürün metni", "Fransızca ad", "Fransızca açıklama"],
    ar: ["نص الطبق بالفرنسية", "الاسم بالفرنسية", "الوصف بالفرنسية"],
  };

  function fields(item, lang, escape, categoryIndex, itemIndex) {
    const [title, name, description] = labels[lang] || labels.en;
    const path = categoryIndex === undefined ? "" : ` data-fr-category="${categoryIndex}" data-fr-item="${itemIndex}"`;
    const value = key => escape(item.translations?.[key]?.fr || "");
    return `<details class="am-dish-translations"><summary>${title}</summary>
      <label class="am-field"><span>${name}</span><input data-fr-field="name"${path} lang="fr" dir="ltr" maxlength="100" value="${value("name")}"></label>
      <label class="am-field"><span>${description}</span><textarea data-fr-field="description"${path} lang="fr" dir="ltr" maxlength="300">${value("description")}</textarea></label>
    </details>`;
  }

  function change(item, field, value) {
    const translations = { ...item.translations };
    const localized = { ...translations[field] };
    const trimmed = value.trim();
    if (trimmed) localized.fr = trimmed;
    else delete localized.fr;
    if (Object.keys(localized).length) translations[field] = localized;
    else delete translations[field];
    if (Object.keys(translations).length) item.translations = translations;
    else delete item.translations;
  }

  window.AuraMenuDishTranslations = { fields, change };
})();
