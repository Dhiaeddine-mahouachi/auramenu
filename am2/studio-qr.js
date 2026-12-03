(() => {
  const labels = {
    tr: ["Ön plan", "Arka plan", "Masa numarası (isteğe bağlı)", "Restoran logosu (isteğe bağlı)", "PNG indir", "SVG indir", "QR oluşturmak için menüyü yayınlayın.", "Koyu bir ön plan ve açık bir arka plan seçin.", "Masa numarası 1–9999 olmalıdır.", "4 MB altında bir PNG, JPEG veya WebP seçin."],
    en: ["Foreground", "Background", "Table number (optional)", "Restaurant logo (optional)", "Download PNG", "Download SVG", "Publish the menu to generate a QR code.", "Choose a darker foreground and a lighter background.", "Enter a table number from 1 to 9999.", "Choose a PNG, JPEG or WebP under 4 MB."],
    ar: ["لون الرمز", "لون الخلفية", "رقم الطاولة (اختياري)", "شعار المطعم (اختياري)", "تنزيل PNG", "تنزيل SVG", "انشر القائمة لإنشاء رمز QR.", "اختر لوناً داكناً للرمز ولوناً فاتحاً للخلفية.", "أدخل رقم طاولة من 1 إلى 9999.", "اختر صورة PNG أو JPEG أو WebP أقل من 4 ميغابايت."],
  };
  const luminance = hex => {
    const rgb = hex.match(/\w\w/g).map(channel => parseInt(channel, 16) / 255)
      .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };

  function makeSvg(url, foreground, background, logo) {
    const qr = window.qrcode(0, "H");
    qr.addData(url);
    qr.make();
    const count = qr.getModuleCount();
    const size = count + 8;
    const paths = [];
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.isDark(row, col)) paths.push(`M${col + 4} ${row + 4}h1v1h-1z`);
      }
    }
    const logoSize = Math.max(3, Math.floor(count * 0.1));
    const offset = (size - logoSize) / 2;
    const mark = logo ? `<rect x="${offset - .5}" y="${offset - .5}" width="${logoSize + 1}" height="${logoSize + 1}" fill="${background}"/><image x="${offset}" y="${offset}" width="${logoSize}" height="${logoSize}" href="${logo}"/>` : "";
    // QR Code quiet zone is four modules on each side. Raster exports use
    // integer module widths, and the SVG retains the original vector grid.
    return {
      size, qr, foreground, background, logo, logoSize, offset,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size * 24}" height="${size * 24}"><path fill="${background}" d="M0 0h${size}v${size}H0z"/><path fill="${foreground}" shape-rendering="crispEdges" d="${paths.join("")}"/>${mark}</svg>`,
    };
  }

  async function logoImage(file) {
    if (!file) return "";
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 4 * 1024 * 1024) throw new Error();
    const bitmap = await createImageBitmap(file);
    try {
      const canvas = document.createElement("canvas");
      const scale = 120 / Math.max(bitmap.width, bitmap.height);
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/png");
    } finally {
      bitmap.close();
    }
  }

  function download(blob, name) {
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function mount(root, { lang, menuUrl, name, published }) {
    const [foreground, background, table, logo, png, svg, unavailable, contrastError, tableError, logoError] = labels[lang] || labels.en;
    if (!published) {
      root.textContent = unavailable;
      return;
    }
    root.innerHTML = `<div class="st-grid"><label class="am-field">${foreground}<input name="foreground" type="color" value="#24191e"></label>
      <label class="am-field">${background}<input name="background" type="color" value="#ffffff"></label>
      <label class="am-field">${table}<input name="table" inputmode="numeric" maxlength="4"></label>
      <label class="am-field">${logo}<input name="logo" type="file" accept="image/png,image/jpeg,image/webp"></label></div>
      <p data-qr-message role="status"></p><div id="qrBox" role="img" aria-label="QR"></div><p data-qr-url dir="ltr"></p>
      <div class="st-row"><button type="button" class="am-btn am-btn--brand" data-png>${png}</button>
      <button type="button" class="am-btn am-btn--ghost" data-svg>${svg}</button></div>`;
    const field = name => root.querySelector(`[name="${name}"]`);
    const status = root.querySelector("[data-qr-message]");
    const preview = root.querySelector("#qrBox");
    const buttons = root.querySelectorAll("button");
    let logoData = "", logoState = "", logoRequest = 0, output, fileName;
    function draw() {
      const selectedTable = field("table").value.trim().replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 1632));
      const fg = field("foreground").value, bg = field("background").value;
      const contrast = (luminance(bg) + 0.05) / (luminance(fg) + 0.05);
      const error = (contrast < 7 ? contrastError : "") ||
        (selectedTable && !/^[1-9][0-9]{0,3}$/.test(selectedTable) ? tableError : "");
      status.textContent = error || logoState;
      const url = new URL(menuUrl);
      url.searchParams.set("src", "qr");
      if (selectedTable && !error) url.searchParams.set("t", selectedTable);
      root.querySelector("[data-qr-url]").textContent = error ? "" : url.href;
      buttons.forEach(button => { button.disabled = Boolean(error); });
      output = error ? null : makeSvg(url.href, fg, bg, logoData);
      fileName = `${name}${selectedTable ? "-table-" + selectedTable : ""}-qr`;
      preview.innerHTML = output?.svg || "";
    }
    for (const name of ["foreground", "background", "table"]) field(name).addEventListener("input", draw);
    field("logo").onchange = async event => {
      const request = ++logoRequest;
      try {
        const next = await logoImage(event.target.files[0]);
        if (request !== logoRequest) return;
        logoData = next;
        logoState = "";
      } catch {
        if (request !== logoRequest) return;
        logoData = "";
        logoState = logoError;
      }
      draw();
    };
    const svgBlob = value => new Blob([value.svg], { type: "image/svg+xml" });
    root.querySelector("[data-svg]").onclick = () => {
      if (output) download(svgBlob(output), fileName + ".svg");
    };
    root.querySelector("[data-png]").onclick = async () => {
      if (!output) return;
      const current = output, filename = fileName;
      const scale = Math.max(24, Math.ceil(1200 / current.size));
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = current.size * scale;
      const ctx = canvas.getContext("2d");
      ctx.scale(scale, scale);
      ctx.fillStyle = current.background;
      ctx.fillRect(0, 0, current.size, current.size);
      ctx.fillStyle = current.foreground;
      const count = current.qr.getModuleCount();
      for (let row = 0; row < count; row++) {
        for (let col = 0; col < count; col++) {
          if (current.qr.isDark(row, col)) ctx.fillRect(col + 4, row + 4, 1, 1);
        }
      }
      if (current.logo) {
        const image = new Image();
        image.src = current.logo;
        await image.decode();
        const { offset, logoSize } = current;
        const imageScale = logoSize / Math.max(image.width, image.height);
        const width = image.width * imageScale, height = image.height * imageScale;
        ctx.fillStyle = current.background;
        ctx.fillRect(offset - .5, offset - .5, logoSize + 1, logoSize + 1);
        ctx.drawImage(image, offset + (logoSize - width) / 2, offset + (logoSize - height) / 2, width, height);
      }
      canvas.toBlob(blob => { if (blob) download(blob, filename + ".png"); });
    };
    draw();
  }

  window.AuraMenuStudioQr = { mount };
})();
