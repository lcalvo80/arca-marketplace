/* Base común de los artefactos demo de Glivik. Se incrusta en cada artifact.html.
 * Sin red, sin eval, sin almacenamiento del navegador: todo el estado vive en memoria.
 * Todo texto variable se pinta con textContent, nunca como HTML. */
"use strict";

const Core = (() => {
  let lang = "es";
  let dict = { es: {}, en: {} };
  let onRender = () => {};
  const listeners = [];

  /** Traduce una clave; {nombre} se sustituye por vars.nombre. */
  function t(key, vars) {
    const raw = (dict[lang] && dict[lang][key]) ?? dict.es[key] ?? key;
    if (!vars) return raw;
    return raw.replace(/\{(\w+)\}/g, (m, k) =>
      Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m,
    );
  }

  function getLang() {
    return lang;
  }

  function locale() {
    return lang === "es" ? "es-ES" : "en-GB";
  }

  /** Aplica las traducciones a los elementos estáticos marcados con data-i18n*. */
  function applyStatic(root = document) {
    root.querySelectorAll("[data-i18n]").forEach((node) => {
      node.textContent = t(node.getAttribute("data-i18n"));
    });
    root.querySelectorAll("[data-i18n-aria]").forEach((node) => {
      node.setAttribute("aria-label", t(node.getAttribute("data-i18n-aria")));
    });
    root.querySelectorAll("[data-i18n-placeholder]").forEach((node) => {
      node.setAttribute(
        "placeholder",
        t(node.getAttribute("data-i18n-placeholder")),
      );
    });
    root.querySelectorAll("[data-i18n-title]").forEach((node) => {
      node.setAttribute("title", t(node.getAttribute("data-i18n-title")));
    });
  }

  function setLang(next) {
    if (next !== "es" && next !== "en") return;
    lang = next;
    document.documentElement.lang = next;
    const select = document.getElementById("lang-select");
    if (select) select.value = next;
    applyStatic();
    document.title = t("app.title");
    onRender();
    listeners.forEach((fn) => fn(next));
  }

  /** Crea un elemento. Los hijos de tipo texto se añaden como nodos de texto. */
  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [key, value] of Object.entries(attrs)) {
        if (value === undefined || value === null || value === false) continue;
        if (key === "class") node.className = value;
        else if (key === "text") node.textContent = value;
        else if (key.startsWith("on") && typeof value === "function")
          node.addEventListener(key.slice(2), value);
        else if (key === "value") node.value = value;
        else if (key === "checked") node.checked = !!value;
        else if (key === "dataset") Object.assign(node.dataset, value);
        else node.setAttribute(key, value === true ? "" : String(value));
      }
    }
    append(node, ...children);
    // Las tablas con scroll propio tienen que poder recorrerse con el teclado.
    if (node.classList.contains("table-wrap") && !node.hasAttribute("tabindex"))
      node.setAttribute("tabindex", "0");
    return node;
  }

  function append(node, ...children) {
    for (const child of children.flat(Infinity)) {
      if (child === null || child === undefined || child === false) continue;
      node.append(
        child instanceof Node ? child : document.createTextNode(String(child)),
      );
    }
    return node;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
    return node;
  }

  function $(id) {
    return document.getElementById(id);
  }

  // ---------- Formatos ----------
  function nf(options) {
    try {
      return new Intl.NumberFormat(locale(), {
        useGrouping: "always",
        ...options,
      });
    } catch {
      return new Intl.NumberFormat(locale(), options);
    }
  }

  /** Importe en céntimos enteros → «1.234,56 €». */
  function eurCents(cents, { sign = false } = {}) {
    const text = nf({ style: "currency", currency: "EUR" }).format(cents / 100);
    return sign && cents > 0 ? `+${text}` : text;
  }

  /** Importe en euros (puede tener decimales) → moneda con 2 decimales. */
  function eur(value, { sign = false } = {}) {
    const text = nf({
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
    return sign && value > 0 ? `+${text}` : text;
  }

  function num(value, digits = 2) {
    return nf({
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  }

  function int(value) {
    return nf({ maximumFractionDigits: 0 }).format(value);
  }

  function pct(value, digits = 1) {
    return `${num(value, digits)} %`;
  }

  /**
   * Convierte texto de importe en euros a céntimos enteros.
   * Admite «1234», «1234,5», «1234.56». Sin separador de miles. Devuelve null si no es válido.
   */
  function parseEurosToCents(text) {
    const s = String(text ?? "")
      .trim()
      .replace(/\s|€/g, "");
    if (!/^\d+([.,]\d{1,2})?$/.test(s)) return null;
    const [whole, frac = ""] = s.replace(",", ".").split(".");
    const cents = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
    return Number.isSafeInteger(cents) ? cents : null;
  }

  function centsToInput(cents) {
    const whole = Math.floor(cents / 100);
    const frac = cents % 100;
    return frac === 0
      ? String(whole)
      : `${whole},${String(frac).padStart(2, "0")}`;
  }

  /** Número decimal desde texto (coma o punto). null si no es finito. */
  function parseNumber(text) {
    const s = String(text ?? "")
      .trim()
      .replace(",", ".");
    if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  // ---------- Fechas ISO (sin zonas horarias) ----------
  function isIsoDate(s) {
    if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const [y, m, d] = s.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return (
      dt.getUTCFullYear() === y &&
      dt.getUTCMonth() === m - 1 &&
      dt.getUTCDate() === d
    );
  }

  function isoToDay(s) {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d) / 86400000;
  }

  function dayToIso(day) {
    return new Date(day * 86400000).toISOString().slice(0, 10);
  }

  function fmtDate(
    iso,
    opts = { day: "2-digit", month: "2-digit", year: "numeric" },
  ) {
    if (!isIsoDate(iso)) return iso;
    return new Intl.DateTimeFormat(locale(), {
      timeZone: "UTC",
      ...opts,
    }).format(new Date(isoToDay(iso) * 86400000));
  }

  // ---------- Navegación por secciones ----------
  let currentTab = null;
  let beforeTabChange = async () => true;

  function setupTabs(onChange) {
    const nav = document.querySelector("nav.tabs");
    const buttons = Array.from(nav.querySelectorAll("button[data-tab]"));
    buttons.forEach((btn, i) => {
      btn.addEventListener("click", () => showTab(btn.dataset.tab));
      btn.addEventListener("keydown", (e) => {
        let j = null;
        if (e.key === "ArrowRight") j = (i + 1) % buttons.length;
        if (e.key === "ArrowLeft")
          j = (i - 1 + buttons.length) % buttons.length;
        if (e.key === "Home") j = 0;
        if (e.key === "End") j = buttons.length - 1;
        if (j !== null) {
          e.preventDefault();
          buttons[j].focus();
        }
      });
    });
    async function showTab(name, { force = false } = {}) {
      if (!force && currentTab && name !== currentTab) {
        const ok = await beforeTabChange(currentTab, name);
        if (!ok) return false;
      }
      currentTab = name;
      buttons.forEach((b) => {
        if (b.dataset.tab === name) b.setAttribute("aria-current", "page");
        else b.removeAttribute("aria-current");
      });
      document.querySelectorAll("section.panel").forEach((p) => {
        p.hidden = p.id !== `panel-${name}`;
      });
      if (onChange) onChange(name);
      return true;
    }
    Core.showTab = showTab;
    showTab(buttons[0].dataset.tab, { force: true });
  }

  function setBeforeTabChange(fn) {
    beforeTabChange = fn;
  }

  function tab() {
    return currentTab;
  }

  // ---------- Diálogo de confirmación accesible ----------
  function confirmDialog(message, { okText, cancelText, danger = false } = {}) {
    return new Promise((resolve) => {
      const dialog = $("confirm-dialog");
      $("confirm-message").textContent = message;
      const ok = $("confirm-ok");
      const cancel = $("confirm-cancel");
      ok.textContent = okText || t("common.confirm");
      cancel.textContent = cancelText || t("common.cancel");
      ok.className = danger ? "danger" : "primary";
      const previous = document.activeElement;
      const done = (value) => {
        ok.removeEventListener("click", onOk);
        cancel.removeEventListener("click", onCancel);
        dialog.removeEventListener("cancel", onEsc);
        dialog.close();
        if (previous && typeof previous.focus === "function") previous.focus();
        resolve(value);
      };
      const onOk = () => done(true);
      const onCancel = () => done(false);
      const onEsc = (e) => {
        e.preventDefault();
        done(false);
      };
      ok.addEventListener("click", onOk);
      cancel.addEventListener("click", onCancel);
      dialog.addEventListener("cancel", onEsc);
      dialog.showModal();
      cancel.focus();
    });
  }

  let toastTimer = null;
  function toast(message) {
    const node = $("toast");
    node.textContent = message;
    node.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      node.hidden = true;
    }, 3500);
  }

  // ---------- Formularios ----------
  /** Muestra errores junto a cada campo. errors = { nombreCampo: "mensaje" }. */
  function showErrors(form, errors) {
    form.querySelectorAll(".error[data-for]").forEach((n) => n.remove());
    form.querySelectorAll("[aria-invalid]").forEach((n) => {
      n.removeAttribute("aria-invalid");
      n.removeAttribute("aria-describedby");
    });
    let first = null;
    for (const [name, message] of Object.entries(errors)) {
      const input = form.querySelector(`[name="${name}"]`);
      const id = `${form.id || "f"}-${name}-err`;
      const msg = el("div", {
        class: "error",
        id,
        role: "alert",
        "data-for": name,
        text: message,
      });
      if (input) {
        input.setAttribute("aria-invalid", "true");
        input.setAttribute("aria-describedby", id);
        const field = input.closest(".field") || input.parentElement;
        field.append(msg);
        if (!first) first = input;
      } else {
        form.prepend(msg);
      }
    }
    if (first) first.focus();
    return Object.keys(errors).length === 0;
  }

  function formValues(form) {
    const out = {};
    for (const node of form.elements) {
      if (!node.name) continue;
      if (node.type === "radio") {
        if (node.checked) out[node.name] = node.value;
      } else if (node.type === "checkbox") out[node.name] = node.checked;
      else out[node.name] = node.value;
    }
    return out;
  }

  // ---------- Exportar / importar JSON ----------
  /**
   * Intenta descargar un archivo. Dentro de algunos entornos (como la vista de
   * artefactos de Claude) la descarga puede estar bloqueada: por eso el texto
   * también se muestra en un cuadro para copiarlo.
   */
  function download(filename, text, mime = "application/json") {
    try {
      const blob = new Blob([text], { type: `${mime};charset=utf-8` });
      const url = URL.createObjectURL(blob);
      const a = el("a", { href: url, download: filename });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    } catch {
      return false;
    }
  }

  function exportEnvelope(appId, version, data) {
    return JSON.stringify(
      { schemaVersion: 1, app: appId, appVersion: version, data },
      null,
      2,
    );
  }

  /** Lee el sobre JSON y comprueba versión y producto. Lanza Error con mensaje traducido. */
  function parseEnvelope(text, appId) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error(t("io.err.json"));
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      throw new Error(t("io.err.shape"));
    if (parsed.schemaVersion !== 1)
      throw new Error(t("io.err.version", { v: String(parsed.schemaVersion) }));
    if (parsed.app !== appId) throw new Error(t("io.err.app"));
    if (!parsed.data || typeof parsed.data !== "object")
      throw new Error(t("io.err.shape"));
    return parsed.data;
  }

  function readFileText(file, maxBytes) {
    return new Promise((resolve, reject) => {
      if (maxBytes && file.size > maxBytes) {
        reject(new Error(t("io.err.size")));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error(t("io.err.read")));
      reader.readAsText(file, "utf-8");
    });
  }

  /**
   * Monta el bloque estándar de Ajustes: idioma, ejemplo, exportar, importar y reiniciar.
   * app = { id, version, exportData(), importData(data) (lanza si no es válido),
   *         loadSample(), reset(), isDirty() }
   */
  function settingsBlock(container, app) {
    clear(container);
    const out = el("textarea", {
      id: "export-text",
      readonly: true,
      "aria-label": t("io.exportText"),
      rows: 8,
    });
    const status = el("div", { role: "status", "aria-live": "polite" });
    const inText = el("textarea", {
      id: "import-text",
      "aria-label": t("io.importText"),
      placeholder: t("io.importPlaceholder"),
      rows: 6,
    });
    const file = el("input", {
      type: "file",
      id: "import-file",
      accept: "application/json,.json",
    });
    const importErr = el("div", {
      class: "error",
      id: "import-error",
      role: "alert",
    });

    async function doImport(text) {
      importErr.textContent = "";
      try {
        const data = parseEnvelope(text, app.id);
        app.importData(data, { dryRun: true });
        if (app.isDirty()) {
          const ok = await confirmDialog(t("io.confirmReplace"), {
            danger: true,
          });
          if (!ok) return;
        }
        app.importData(data, { dryRun: false });
        toast(t("io.imported"));
        status.textContent = t("io.imported");
      } catch (err) {
        importErr.textContent = `${t("io.importFailed")} ${err.message}`;
      }
    }

    append(container, [
      el(
        "div",
        { class: "card" },
        el("h3", { text: t("settings.language") }),
        el("p", { class: "muted", text: t("settings.languageHint") }),
        el(
          "div",
          { class: "toolbar" },
          el("button", {
            type: "button",
            onclick: () => setLang("es"),
            "aria-pressed": String(lang === "es"),
            text: "Español",
          }),
          el("button", {
            type: "button",
            onclick: () => setLang("en"),
            "aria-pressed": String(lang === "en"),
            text: "English",
          }),
        ),
      ),
      el(
        "div",
        { class: "card" },
        el("h3", { text: t("settings.data") }),
        el("p", { class: "muted", text: t("settings.persistence") }),
        el(
          "div",
          { class: "toolbar" },
          el("button", {
            type: "button",
            id: "btn-sample",
            class: "primary",
            text: t("settings.loadSample"),
            onclick: async () => {
              if (app.isDirty()) {
                const ok = await confirmDialog(t("settings.confirmSample"), {
                  danger: true,
                });
                if (!ok) return;
              }
              app.loadSample();
              toast(t("settings.sampleLoaded"));
            },
          }),
          el("button", {
            type: "button",
            id: "btn-reset",
            class: "danger",
            text: t("settings.reset"),
            onclick: async () => {
              const ok = await confirmDialog(t("settings.confirmReset"), {
                danger: true,
              });
              if (!ok) return;
              app.reset();
              toast(t("settings.resetDone"));
            },
          }),
        ),
      ),
      el(
        "div",
        { class: "card" },
        el("h3", { text: t("io.export") }),
        el("p", { class: "muted", text: t("io.exportHint") }),
        el(
          "div",
          { class: "toolbar" },
          el("button", {
            type: "button",
            id: "btn-export",
            text: t("io.exportBtn"),
            onclick: () => {
              const text = exportEnvelope(
                app.id,
                app.version,
                app.exportData(),
              );
              out.value = text;
              download(`${app.id}.json`, text);
              status.textContent = t("io.exported");
            },
          }),
          el("button", {
            type: "button",
            text: t("io.selectText"),
            onclick: () => {
              out.focus();
              out.select();
            },
          }),
        ),
        el("div", { class: "field" }, out),
        status,
      ),
      el(
        "div",
        { class: "card" },
        el("h3", { text: t("io.import") }),
        el("p", { class: "muted", text: t("io.importHint") }),
        el(
          "div",
          { class: "field" },
          el("label", { for: "import-file", text: t("io.importFile") }),
          file,
        ),
        el(
          "div",
          { class: "field" },
          el("label", { for: "import-text", text: t("io.importText") }),
          inText,
        ),
        el(
          "div",
          { class: "toolbar" },
          el("button", {
            type: "button",
            id: "btn-import",
            class: "primary",
            text: t("io.importBtn"),
            onclick: async () => {
              if (file.files && file.files[0]) {
                try {
                  const text = await readFileText(
                    file.files[0],
                    2 * 1024 * 1024,
                  );
                  await doImport(text);
                } catch (err) {
                  importErr.textContent = `${t("io.importFailed")} ${err.message}`;
                }
                file.value = "";
              } else if (inText.value.trim()) {
                await doImport(inText.value);
              } else {
                importErr.textContent = t("io.err.nothing");
              }
            },
          }),
        ),
        importErr,
      ),
    ]);
  }

  const COMMON = {
    es: {
      "common.confirm": "Confirmar",
      "common.cancel": "Cancelar",
      "common.save": "Guardar",
      "common.edit": "Editar",
      "common.delete": "Eliminar",
      "common.add": "Añadir",
      "common.close": "Cerrar",
      "common.new": "Nuevo",
      "common.actions": "Acciones",
      "common.required": "Campo obligatorio.",
      "common.demo": "Demo",
      "common.language": "Idioma",
      "common.skip": "Saltar al contenido",
      "common.footer":
        "Demo con datos sintéticos. Funciona sin conexión; el estado vive en memoria y se pierde al cerrar.",
      "settings.language": "Idioma",
      "settings.languageHint":
        "Cambiar el idioma no modifica los datos ni los cálculos.",
      "settings.data": "Datos de ejemplo y reinicio",
      "settings.persistence":
        "Los datos se guardan solo en memoria durante esta sesión. No hay almacenamiento permanente garantizado: exporta un JSON si quieres conservarlos.",
      "settings.loadSample": "Cargar ejemplo",
      "settings.confirmSample":
        "Hay cambios sin exportar. ¿Sustituirlos por los datos de ejemplo?",
      "settings.sampleLoaded": "Datos de ejemplo cargados.",
      "settings.reset": "Reiniciar (vaciar)",
      "settings.confirmReset":
        "Se borrarán todos los datos de esta sesión. ¿Continuar?",
      "settings.resetDone": "Datos borrados.",
      "io.export": "Exportar JSON",
      "io.exportHint":
        "Descarga un archivo con schemaVersion 1. Si tu entorno bloquea descargas, copia el texto del cuadro.",
      "io.exportBtn": "Exportar",
      "io.exportText": "JSON exportado",
      "io.exported": "JSON generado.",
      "io.selectText": "Seleccionar texto",
      "io.import": "Importar JSON",
      "io.importHint":
        "Se valida antes de sustituir los datos. Si hay errores, los datos actuales no cambian.",
      "io.importFile": "Archivo JSON",
      "io.importText": "O pega el JSON aquí",
      "io.importPlaceholder": '{ "schemaVersion": 1, … }',
      "io.importBtn": "Validar e importar",
      "io.imported": "Datos importados.",
      "io.importFailed": "No se ha importado.",
      "io.confirmReplace":
        "La importación sustituirá los datos actuales. ¿Continuar?",
      "io.err.json": "El texto no es un JSON válido.",
      "io.err.shape": "La estructura no es la esperada.",
      "io.err.version":
        "Versión de esquema desconocida ({v}); solo se admite 1.",
      "io.err.app": "El archivo es de otra herramienta.",
      "io.err.size": "El archivo es demasiado grande.",
      "io.err.read": "No se ha podido leer el archivo.",
      "io.err.nothing": "Elige un archivo o pega un JSON.",
      "io.err.data": "Datos no válidos: {detail}",
    },
    en: {
      "common.confirm": "Confirm",
      "common.cancel": "Cancel",
      "common.save": "Save",
      "common.edit": "Edit",
      "common.delete": "Delete",
      "common.add": "Add",
      "common.close": "Close",
      "common.new": "New",
      "common.actions": "Actions",
      "common.required": "Required field.",
      "common.demo": "Demo",
      "common.language": "Language",
      "common.skip": "Skip to content",
      "common.footer":
        "Demo with synthetic data. Works offline; state lives in memory and is lost when you close it.",
      "settings.language": "Language",
      "settings.languageHint":
        "Changing the language does not change data or calculations.",
      "settings.data": "Sample data and reset",
      "settings.persistence":
        "Data is kept in memory for this session only. Permanent storage is not guaranteed: export a JSON file to keep it.",
      "settings.loadSample": "Load sample",
      "settings.confirmSample":
        "You have unexported changes. Replace them with the sample data?",
      "settings.sampleLoaded": "Sample data loaded.",
      "settings.reset": "Reset (clear)",
      "settings.confirmReset":
        "All data in this session will be deleted. Continue?",
      "settings.resetDone": "Data cleared.",
      "io.export": "Export JSON",
      "io.exportHint":
        "Downloads a file with schemaVersion 1. If your environment blocks downloads, copy the text from the box.",
      "io.exportBtn": "Export",
      "io.exportText": "Exported JSON",
      "io.exported": "JSON generated.",
      "io.selectText": "Select text",
      "io.import": "Import JSON",
      "io.importHint":
        "It is validated before replacing data. If there are errors, current data stays unchanged.",
      "io.importFile": "JSON file",
      "io.importText": "Or paste the JSON here",
      "io.importPlaceholder": '{ "schemaVersion": 1, … }',
      "io.importBtn": "Validate and import",
      "io.imported": "Data imported.",
      "io.importFailed": "Not imported.",
      "io.confirmReplace": "Importing will replace the current data. Continue?",
      "io.err.json": "The text is not valid JSON.",
      "io.err.shape": "The structure is not the expected one.",
      "io.err.version": "Unknown schema version ({v}); only 1 is supported.",
      "io.err.app": "The file belongs to another tool.",
      "io.err.size": "The file is too large.",
      "io.err.read": "The file could not be read.",
      "io.err.nothing": "Choose a file or paste JSON.",
      "io.err.data": "Invalid data: {detail}",
    },
  };

  /** Arranque común: diccionarios, selector de idioma y primera pintura. */
  function init({ strings, render }) {
    dict = {
      es: { ...COMMON.es, ...strings.es },
      en: { ...COMMON.en, ...strings.en },
    };
    onRender = render;
    const select = $("lang-select");
    if (select) select.addEventListener("change", () => setLang(select.value));
    setLang("es");
  }

  function onLangChange(fn) {
    listeners.push(fn);
  }

  /** Error de validación de datos importados. */
  function dataError(detail) {
    return new Error(t("io.err.data", { detail }));
  }

  const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  const isInt = (v, min, max) =>
    Number.isInteger(v) && v >= min && (max === undefined || v <= max);
  const isStr = (v, min = 0, max = 1000) =>
    typeof v === "string" && v.trim().length >= min && v.length <= max;

  return {
    t,
    getLang,
    locale,
    setLang,
    applyStatic,
    el,
    append,
    clear,
    $,
    eurCents,
    eur,
    num,
    int,
    pct,
    parseEurosToCents,
    centsToInput,
    parseNumber,
    isIsoDate,
    isoToDay,
    dayToIso,
    fmtDate,
    setupTabs,
    setBeforeTabChange,
    tab,
    confirmDialog,
    toast,
    showErrors,
    formValues,
    download,
    exportEnvelope,
    parseEnvelope,
    readFileText,
    settingsBlock,
    init,
    onLangChange,
    dataError,
    isObj,
    isInt,
    isStr,
    showTab: null,
  };
})();
