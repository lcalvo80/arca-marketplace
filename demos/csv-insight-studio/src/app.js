/* D03 · CSV Insight Studio. Calidad y exploración de CSV sin salir del navegador. */
"use strict";

const APP_ID = "csv-insight-studio";
const APP_VERSION = "1.0.0";
const { t, el, append, clear, $ } = Core;

const MAX_BYTES = 1024 * 1024;
const MAX_ROWS = 5000;
const MAX_COLS = 50;
const PAGE = 25;
const SAMPLE_CSV =
  'id,team,amount\n1,A,10\n2,B,20\n2,B,20\n3,A,\n4,"C, East",30\n';
const FORMULA_CSV =
  'id,note,amount\n1,=1+1,10\n2,"Dijo ""hola""",20\n3,<script>alert(1)<\/script>,30\n';
const DANGEROUS_START = /^[=+\-@\t\r]/;
const NUMERIC = /^[+-]?(\d+(\.\d+)?|\.\d+)$/;

const STRINGS = {
  es: {
    "app.title": "CSV Insight Studio",
    "nav.label": "Secciones",
    "tab.import": "Importar",
    "tab.quality": "Calidad",
    "tab.explore": "Explorar",
    "tab.export": "Exportar y ajustes",
    "imp.privacy":
      "El archivo se analiza dentro de esta página: no se envía a ningún servidor. Usa solo datos sintéticos o que puedas tratar.",
    "imp.file": "Archivo CSV (máx. 1 MB)",
    "imp.paste": "O pega el texto CSV",
    "imp.delimiter": "Delimitador",
    "imp.comma": "Coma ( , )",
    "imp.semicolon": "Punto y coma ( ; )",
    "imp.preview": "Vista previa",
    "imp.sample": "Pegar ejemplo",
    "imp.formulaSample": "Pegar ejemplo con fórmulas",
    "imp.limits":
      "Límites: 1 MB, 5.000 filas de datos y 50 columnas. UTF-8 (BOM opcional), saltos CRLF o LF, campos entre comillas dobles.",
    "imp.previewTitle": "Vista previa: {rows} filas de datos, {cols} columnas",
    "imp.previewNote":
      "Se muestran las 10 primeras filas. Nada cambia hasta que confirmes.",
    "imp.confirm": "Confirmar importación",
    "imp.cancel": "Descartar vista previa",
    "imp.done": "Dataset importado: {rows} filas.",
    "imp.current": "Dataset actual: {name} · {rows} filas · {cols} columnas.",
    "imp.none": "No hay dataset cargado.",
    "imp.keep": "El dataset anterior se mantiene sin cambios.",
    "err.empty": "No hay texto que analizar.",
    "err.size": "El CSV supera 1 MB.",
    "err.rows": "Hay más de 5.000 filas de datos.",
    "err.cols": "Hay más de 50 columnas.",
    "err.unclosed":
      "Comillas sin cerrar en la fila que empieza en la línea {line}.",
    "err.afterQuote":
      "Carácter inesperado después de unas comillas de cierre (línea {line}).",
    "err.strayQuote": "Comilla dentro de un campo sin comillas (línea {line}).",
    "err.headerEmpty": "La cabecera {n} está vacía.",
    "err.headerDup": "Cabecera repetida: «{name}».",
    "err.rowLength":
      "La fila de datos {row} (línea {line}) tiene {got} campos; se esperaban {want}.",
    "err.noData": "El CSV no tiene cabecera.",
    "q.rows": "Filas de datos",
    "q.cols": "Columnas",
    "q.empty": "Celdas vacías",
    "q.dups": "Filas duplicadas",
    "q.perColumn": "Detalle por columna",
    "q.column": "Columna",
    "q.empties": "Vacías",
    "q.type": "Tipo",
    "q.distinct": "Valores distintos",
    "q.numeric": "Numérica",
    "q.text": "Texto",
    "q.alerts": "Alertas",
    "q.alertEmpty": "{n} celdas vacías. No se rellenan automáticamente.",
    "q.alertDup":
      "{n} filas duplicadas exactas (se cuentan las repeticiones después de la primera). Filas: {rows}.",
    "q.alertFormula":
      "{n} celdas empiezan por =, +, -, @ o un carácter de control: se neutralizarán al exportar a CSV.",
    "q.noAlerts": "Sin alertas.",
    "q.rules":
      "Vacía = el texto sin espacios está vacío. Duplicada = todas las celdas iguales a una fila anterior. Numérica = todas las celdas no vacías son decimales con punto (sin separador de miles) y hay al menos una.",
    "x.column": "Columna numérica",
    "x.noNumeric": "No hay columnas numéricas.",
    "x.mean": "Media",
    "x.min": "Mínimo",
    "x.max": "Máximo",
    "x.count": "Valores (sin vacías)",
    "x.statsNote":
      "Estadísticas calculadas sobre el dataset completo; la media excluye las vacías. El filtro solo cambia la vista.",
    "x.filter": "Filtrar filas por texto",
    "x.showing":
      "Mostrando {from}–{to} de {n} filas filtradas ({total} en total).",
    "x.prev": "Anterior",
    "x.next": "Siguiente",
    "x.row": "Fila",
    "x.noRows": "Ninguna fila coincide con el filtro.",
    "e.report": "Reporte de calidad (JSON)",
    "e.reportHint":
      "Archivo separado de la sesión: solo métricas, sin el contenido de las celdas.",
    "e.reportBtn": "Generar reporte",
    "e.clean": "CSV limpio",
    "e.cleanHint":
      "Conserva la primera aparición de cada fila duplicada y no rellena vacías. Las celdas que empiezan por =, +, -, @ o caracteres de control se neutralizan con un apóstrofo para que una hoja de cálculo no las ejecute.",
    "e.cleanBtn": "Generar y descargar CSV limpio",
    "e.cleanDone":
      "CSV limpio: {rows} filas de datos ({removed} duplicadas quitadas).",
    "e.neutralized":
      "Aviso: se han neutralizado {n} celdas con apóstrofo inicial (posibles fórmulas).",
    "e.noneNeutralized": "No ha hecho falta neutralizar ninguna celda.",
    "e.output": "Resultado (puedes copiarlo si la descarga está bloqueada)",
    "e.noData": "Importa un CSV primero.",
  },
  en: {
    "app.title": "CSV Insight Studio",
    "nav.label": "Sections",
    "tab.import": "Import",
    "tab.quality": "Quality",
    "tab.explore": "Explore",
    "tab.export": "Export & settings",
    "imp.privacy":
      "The file is analysed inside this page: it is not sent to any server. Use only synthetic data or data you may process.",
    "imp.file": "CSV file (max 1 MB)",
    "imp.paste": "Or paste CSV text",
    "imp.delimiter": "Delimiter",
    "imp.comma": "Comma ( , )",
    "imp.semicolon": "Semicolon ( ; )",
    "imp.preview": "Preview",
    "imp.sample": "Paste sample",
    "imp.formulaSample": "Paste sample with formulas",
    "imp.limits":
      "Limits: 1 MB, 5,000 data rows and 50 columns. UTF-8 (optional BOM), CRLF or LF line breaks, double-quoted fields.",
    "imp.previewTitle": "Preview: {rows} data rows, {cols} columns",
    "imp.previewNote":
      "First 10 rows shown. Nothing changes until you confirm.",
    "imp.confirm": "Confirm import",
    "imp.cancel": "Discard preview",
    "imp.done": "Dataset imported: {rows} rows.",
    "imp.current": "Current dataset: {name} · {rows} rows · {cols} columns.",
    "imp.none": "No dataset loaded.",
    "imp.keep": "The previous dataset is unchanged.",
    "err.empty": "There is no text to analyse.",
    "err.size": "The CSV exceeds 1 MB.",
    "err.rows": "There are more than 5,000 data rows.",
    "err.cols": "There are more than 50 columns.",
    "err.unclosed": "Unclosed quotes in the row starting at line {line}.",
    "err.afterQuote":
      "Unexpected character after closing quotes (line {line}).",
    "err.strayQuote": "Quote inside an unquoted field (line {line}).",
    "err.headerEmpty": "Header {n} is empty.",
    "err.headerDup": "Duplicate header: «{name}».",
    "err.rowLength":
      "Data row {row} (line {line}) has {got} fields; {want} expected.",
    "err.noData": "The CSV has no header.",
    "q.rows": "Data rows",
    "q.cols": "Columns",
    "q.empty": "Empty cells",
    "q.dups": "Duplicate rows",
    "q.perColumn": "Per-column detail",
    "q.column": "Column",
    "q.empties": "Empty",
    "q.type": "Type",
    "q.distinct": "Distinct values",
    "q.numeric": "Numeric",
    "q.text": "Text",
    "q.alerts": "Alerts",
    "q.alertEmpty": "{n} empty cells. They are not filled automatically.",
    "q.alertDup":
      "{n} exact duplicate rows (repeats after the first are counted). Rows: {rows}.",
    "q.alertFormula":
      "{n} cells start with =, +, -, @ or a control character: they will be neutralised on CSV export.",
    "q.noAlerts": "No alerts.",
    "q.rules":
      "Empty = text without spaces is empty. Duplicate = every cell equals an earlier row. Numeric = every non-empty cell is a dot decimal (no thousands separator) and there is at least one.",
    "x.column": "Numeric column",
    "x.noNumeric": "No numeric columns.",
    "x.mean": "Mean",
    "x.min": "Minimum",
    "x.max": "Maximum",
    "x.count": "Values (non-empty)",
    "x.statsNote":
      "Statistics use the full dataset; the mean excludes empty cells. The filter only changes the view.",
    "x.filter": "Filter rows by text",
    "x.showing": "Showing {from}–{to} of {n} filtered rows ({total} in total).",
    "x.prev": "Previous",
    "x.next": "Next",
    "x.row": "Row",
    "x.noRows": "No row matches the filter.",
    "e.report": "Quality report (JSON)",
    "e.reportHint":
      "Separate from the session file: metrics only, without cell contents.",
    "e.reportBtn": "Generate report",
    "e.clean": "Clean CSV",
    "e.cleanHint":
      "Keeps the first occurrence of each duplicate row and does not fill empty cells. Cells starting with =, +, -, @ or control characters are neutralised with a leading apostrophe so a spreadsheet does not run them.",
    "e.cleanBtn": "Generate and download clean CSV",
    "e.cleanDone":
      "Clean CSV: {rows} data rows ({removed} duplicates removed).",
    "e.neutralized":
      "Warning: {n} cells were neutralised with a leading apostrophe (possible formulas).",
    "e.noneNeutralized": "No cell needed neutralising.",
    "e.output": "Result (copy it if the download is blocked)",
    "e.noData": "Import a CSV first.",
  },
};

// ---------- Parser CSV (máquina de estados) ----------
class CsvError extends Error {}

/** Devuelve { headers, rows, lines } o lanza CsvError con un mensaje traducido. */
function parseCsv(input, delimiter) {
  if (new TextEncoder().encode(input).length > MAX_BYTES)
    throw new CsvError(t("err.size"));
  let text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  if (!text.trim()) throw new CsvError(t("err.empty"));
  const records = [];
  const startLines = [];
  let record = [];
  let field = "";
  let state = "start"; // start | unquoted | quoted | afterQuote
  let line = 1;
  let recordLine = 1;
  const endField = () => {
    record.push(field);
    field = "";
    if (record.length > MAX_COLS) throw new CsvError(t("err.cols"));
  };
  const endRecord = () => {
    endField();
    records.push(record);
    startLines.push(recordLine);
    if (records.length - 1 > MAX_ROWS) throw new CsvError(t("err.rows"));
    record = [];
    state = "start";
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const isNewline = c === "\n" || c === "\r";
    if (state === "quoted") {
      if (c === '"') state = "afterQuote";
      else {
        field += c;
        if (c === "\n" || (c === "\r" && text[i + 1] !== "\n")) line++;
      }
      continue;
    }
    if (state === "afterQuote") {
      if (c === '"') {
        field += '"';
        state = "quoted";
        continue;
      }
      if (c !== delimiter && !isNewline)
        throw new CsvError(t("err.afterQuote", { line }));
    }
    if (c === delimiter) {
      endField();
      state = "start";
    } else if (isNewline) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      endRecord();
      line++;
      recordLine = line;
    } else if (c === '"') {
      if (state !== "start") throw new CsvError(t("err.strayQuote", { line }));
      state = "quoted";
    } else {
      field += c;
      state = "unquoted";
    }
  }
  if (state === "quoted")
    throw new CsvError(t("err.unclosed", { line: recordLine }));
  // Último registro sin salto final.
  if (field !== "" || record.length || state === "afterQuote") endRecord();
  // Quita líneas en blanco del final.
  while (
    records.length &&
    records[records.length - 1].length === 1 &&
    records[records.length - 1][0] === ""
  ) {
    records.pop();
    startLines.pop();
  }
  if (!records.length) throw new CsvError(t("err.noData"));
  const headers = records[0].map((h) => h.trim());
  headers.forEach((h, i) => {
    if (!h) throw new CsvError(t("err.headerEmpty", { n: i + 1 }));
  });
  const seen = new Set();
  for (const h of headers) {
    if (seen.has(h)) throw new CsvError(t("err.headerDup", { name: h }));
    seen.add(h);
  }
  const rows = records.slice(1);
  if (rows.length > MAX_ROWS) throw new CsvError(t("err.rows"));
  rows.forEach((r, i) => {
    if (r.length !== headers.length)
      throw new CsvError(
        t("err.rowLength", {
          row: i + 1,
          line: startLines[i + 1],
          got: r.length,
          want: headers.length,
        }),
      );
  });
  return { headers, rows };
}

// ---------- Métricas ----------
const isEmpty = (v) => v.trim() === "";
const isNumeric = (v) =>
  NUMERIC.test(v.trim()) && Number.isFinite(Number(v.trim()));

function analyse(ds) {
  const { headers, rows } = ds;
  let empty = 0;
  const seen = new Map();
  const dupRows = [];
  let dangerous = 0;
  rows.forEach((r, i) => {
    for (const v of r) {
      if (isEmpty(v)) empty++;
      if (DANGEROUS_START.test(v)) dangerous++;
    }
    const key = JSON.stringify(r);
    if (seen.has(key)) dupRows.push(i + 1);
    else seen.set(key, i + 1);
  });
  const columns = headers.map((name, c) => {
    const values = rows.map((r) => r[c]);
    const nonEmpty = values.filter((v) => !isEmpty(v));
    const numeric = nonEmpty.length > 0 && nonEmpty.every(isNumeric);
    const col = {
      name,
      empties: values.length - nonEmpty.length,
      numeric,
      distinct: new Set(values).size,
    };
    if (numeric) {
      const nums = nonEmpty.map((v) => Number(v.trim()));
      col.count = nums.length;
      col.mean = nums.reduce((a, b) => a + b, 0) / nums.length;
      col.min = Math.min(...nums);
      col.max = Math.max(...nums);
    }
    return col;
  });
  return {
    rows: rows.length,
    cols: headers.length,
    empty,
    duplicates: dupRows.length,
    duplicateRows: dupRows,
    dangerous,
    columns,
  };
}

// ---------- Exportación CSV ----------
function neutralize(v) {
  return DANGEROUS_START.test(v)
    ? { value: `'${v}`, changed: true }
    : { value: v, changed: false };
}

function escapeCsv(v, delimiter) {
  return v.includes(delimiter) || /["\r\n]/.test(v)
    ? `"${v.replace(/"/g, '""')}"`
    : v;
}

function cleanCsv(ds) {
  const seen = new Set();
  const kept = [];
  for (const r of ds.rows) {
    const key = JSON.stringify(r);
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push(r);
  }
  let changed = 0;
  const line = (cells) =>
    cells
      .map((v) => {
        const n = neutralize(v);
        if (n.changed) changed++;
        return escapeCsv(n.value, ds.delimiter);
      })
      .join(ds.delimiter);
  const headerLine = line(ds.headers);
  const body = kept.map(line);
  return {
    text: `${[headerLine, ...body].join("\r\n")}\r\n`,
    rows: kept.length,
    removed: ds.rows.length - kept.length,
    changed,
  };
}

// ---------- Estado ----------
let dataset = null; // { name, delimiter, headers, rows }
let dirty = false;
let preview = null; // { name, delimiter, headers, rows }
const ui = {
  column: null,
  filter: "",
  page: 0,
  importError: "",
  cleanResult: null,
  reportText: "",
};

function sampleDataset() {
  const parsed = parseCsv(SAMPLE_CSV, ",");
  return { name: "fixture.csv", delimiter: ",", ...parsed };
}

function setDataset(ds, isDirty) {
  dataset = ds;
  dirty = isDirty;
  preview = null;
  ui.column = null;
  ui.filter = "";
  ui.page = 0;
  ui.cleanResult = null;
  ui.reportText = "";
  render();
}

function validateSession(data) {
  if (!Core.isObj(data)) throw Core.dataError("data");
  if (data.dataset === null) return null;
  const d = data.dataset;
  if (!Core.isObj(d)) throw Core.dataError("dataset");
  if (d.delimiter !== "," && d.delimiter !== ";")
    throw Core.dataError("delimiter");
  if (!Core.isStr(d.name, 0, 200)) throw Core.dataError("name");
  if (
    !Array.isArray(d.headers) ||
    !d.headers.length ||
    d.headers.length > MAX_COLS
  )
    throw Core.dataError("headers");
  const seen = new Set();
  for (const h of d.headers) {
    if (typeof h !== "string" || !h.trim() || seen.has(h.trim()))
      throw Core.dataError("headers");
    seen.add(h.trim());
  }
  if (!Array.isArray(d.rows) || d.rows.length > MAX_ROWS)
    throw Core.dataError("rows");
  d.rows.forEach((r, i) => {
    if (
      !Array.isArray(r) ||
      r.length !== d.headers.length ||
      r.some((v) => typeof v !== "string")
    )
      throw Core.dataError(`rows[${i}]`);
  });
  if (new TextEncoder().encode(JSON.stringify(d.rows)).length > 2 * MAX_BYTES)
    throw Core.dataError("size");
  return {
    name: d.name,
    delimiter: d.delimiter,
    headers: d.headers.map((h) => h.trim()),
    rows: d.rows.map((r) => [...r]),
  };
}

// ---------- Pintado ----------
function kpi(id, label, value, kind) {
  return el(
    "div",
    { class: `kpi ${kind || ""}`, "data-kpi": id },
    el("div", { class: "label", text: label }),
    el("div", { class: "value", text: value }),
  );
}

function dataTable(id, headers, rows, rowNumbers) {
  return el(
    "div",
    { class: "table-wrap" },
    el(
      "table",
      { id },
      el(
        "thead",
        null,
        el(
          "tr",
          null,
          el("th", { scope: "col", class: "num", text: t("x.row") }),
          headers.map((h) => el("th", { scope: "col", text: h })),
        ),
      ),
      el(
        "tbody",
        null,
        rows.map((r, i) =>
          el(
            "tr",
            null,
            el("th", {
              scope: "row",
              class: "num",
              text: String(rowNumbers[i]),
            }),
            r.map((v) => el("td", { text: v })),
          ),
        ),
      ),
    ),
  );
}

function renderImport() {
  const body = clear($("import-body"));
  const textArea = el("textarea", {
    id: "csv-text",
    rows: 8,
    spellcheck: "false",
  });
  const fileInput = el("input", {
    id: "csv-file",
    type: "file",
    accept: ".csv,text/csv,text/plain",
  });
  const delim = el(
    "select",
    { id: "csv-delimiter" },
    el("option", { value: ",", text: t("imp.comma") }),
    el("option", { value: ";", text: t("imp.semicolon") }),
  );
  const errorBox = el("div", {
    class: "error",
    id: "csv-error",
    role: "alert",
  });

  async function doPreview() {
    ui.importError = "";
    errorBox.textContent = "";
    try {
      let text = textArea.value;
      let name = "pegado.csv";
      if (fileInput.files && fileInput.files[0]) {
        const f = fileInput.files[0];
        if (f.size > MAX_BYTES) throw new CsvError(t("err.size"));
        text = await Core.readFileText(f, MAX_BYTES);
        name = f.name.slice(0, 200);
      }
      const parsed = parseCsv(text, delim.value);
      preview = { name, delimiter: delim.value, ...parsed };
      renderImport();
    } catch (err) {
      preview = null;
      errorBox.textContent = `${err.message} ${t("imp.keep")}`;
    }
  }

  append(body, [
    el("p", { class: "notice", text: t("imp.privacy") }),
    el("p", {
      class: "muted",
      id: "dataset-status",
      role: "status",
      text: dataset
        ? t("imp.current", {
            name: dataset.name,
            rows: dataset.rows.length,
            cols: dataset.headers.length,
          })
        : t("imp.none"),
    }),
    el(
      "div",
      { class: "card" },
      el(
        "div",
        { class: "form-grid" },
        el(
          "div",
          { class: "field" },
          el("label", { for: "csv-file", text: t("imp.file") }),
          fileInput,
        ),
        el(
          "div",
          { class: "field" },
          el("label", { for: "csv-delimiter", text: t("imp.delimiter") }),
          delim,
        ),
      ),
      el(
        "div",
        { class: "field" },
        el("label", { for: "csv-text", text: t("imp.paste") }),
        textArea,
        el("div", { class: "hint", text: t("imp.limits") }),
      ),
      el(
        "div",
        { class: "toolbar" },
        el("button", {
          type: "button",
          class: "primary",
          id: "btn-preview",
          text: t("imp.preview"),
          onclick: doPreview,
        }),
        el("button", {
          type: "button",
          id: "btn-paste-sample",
          text: t("imp.sample"),
          onclick: () => ((textArea.value = SAMPLE_CSV), (delim.value = ",")),
        }),
        el("button", {
          type: "button",
          id: "btn-paste-formula",
          text: t("imp.formulaSample"),
          onclick: () => ((textArea.value = FORMULA_CSV), (delim.value = ",")),
        }),
      ),
      errorBox,
    ),
  ]);
  if (preview) {
    const n = Math.min(10, preview.rows.length);
    append(
      body,
      el(
        "div",
        { class: "card", id: "preview-card" },
        el("h3", {
          text: t("imp.previewTitle", {
            rows: preview.rows.length,
            cols: preview.headers.length,
          }),
        }),
        el("p", { class: "muted", text: t("imp.previewNote") }),
        dataTable(
          "preview-table",
          preview.headers,
          preview.rows.slice(0, n),
          Array.from({ length: n }, (_, i) => i + 1),
        ),
        el(
          "div",
          { class: "toolbar", style: "margin-top:12px" },
          el("button", {
            type: "button",
            class: "primary",
            id: "btn-confirm-import",
            text: t("imp.confirm"),
            onclick: () => {
              const ds = preview;
              setDataset(ds, true);
              Core.toast(t("imp.done", { rows: ds.rows.length }));
            },
          }),
          el("button", {
            type: "button",
            text: t("imp.cancel"),
            onclick: () => ((preview = null), renderImport()),
          }),
        ),
      ),
    );
  }
}

function renderQuality() {
  const body = clear($("quality-body"));
  if (!dataset) {
    append(body, el("div", { class: "card empty", text: t("imp.none") }));
    return;
  }
  const a = analyse(dataset);
  const alerts = [];
  if (a.empty)
    alerts.push(el("li", { text: t("q.alertEmpty", { n: a.empty }) }));
  if (a.duplicates)
    alerts.push(
      el("li", {
        text: t("q.alertDup", {
          n: a.duplicates,
          rows: a.duplicateRows.join(", "),
        }),
      }),
    );
  if (a.dangerous)
    alerts.push(el("li", { text: t("q.alertFormula", { n: a.dangerous }) }));
  append(body, [
    el(
      "div",
      { class: "kpis" },
      kpi("rows", t("q.rows"), Core.int(a.rows)),
      kpi("cols", t("q.cols"), Core.int(a.cols)),
      kpi("empty", t("q.empty"), Core.int(a.empty), a.empty ? "bad" : "ok"),
      kpi(
        "dups",
        t("q.dups"),
        Core.int(a.duplicates),
        a.duplicates ? "bad" : "ok",
      ),
    ),
    el(
      "div",
      { class: "card", style: "margin-top:16px" },
      el("h3", { text: t("q.alerts") }),
      alerts.length
        ? el("ul", { id: "quality-alerts" }, alerts)
        : el("p", { class: "muted", text: t("q.noAlerts") }),
    ),
    el("h3", { text: t("q.perColumn") }),
    el(
      "div",
      { class: "table-wrap" },
      el(
        "table",
        { id: "columns-table" },
        el(
          "thead",
          null,
          el(
            "tr",
            null,
            ["q.column", "q.type", "q.empties", "q.distinct"].map((k, i) =>
              el("th", {
                scope: "col",
                class: i >= 2 ? "num" : null,
                text: t(k),
              }),
            ),
          ),
        ),
        el(
          "tbody",
          null,
          a.columns.map((c) =>
            el(
              "tr",
              null,
              el("th", { scope: "row", text: c.name }),
              el(
                "td",
                null,
                el("span", {
                  class: `badge ${c.numeric ? "ok" : ""}`,
                  text: t(c.numeric ? "q.numeric" : "q.text"),
                }),
              ),
              el("td", { class: "num", text: String(c.empties) }),
              el("td", { class: "num", text: String(c.distinct) }),
            ),
          ),
        ),
      ),
    ),
    el("p", { class: "muted", text: t("q.rules") }),
  ]);
}

function renderExplore() {
  const body = clear($("explore-body"));
  if (!dataset) {
    append(body, el("div", { class: "card empty", text: t("imp.none") }));
    return;
  }
  const a = analyse(dataset);
  const numericCols = a.columns.filter((c) => c.numeric);
  if (!numericCols.some((c) => c.name === ui.column))
    ui.column =
      numericCols.find((c) => c.name !== "id")?.name ??
      numericCols[0]?.name ??
      null;
  const col = numericCols.find((c) => c.name === ui.column);
  const tableBox = el("div", { id: "explore-table-box" });
  append(body, [
    el(
      "div",
      { class: "card" },
      numericCols.length
        ? el(
            "div",
            { class: "field", style: "max-width:320px" },
            el("label", { for: "numeric-column", text: t("x.column") }),
            el(
              "select",
              {
                id: "numeric-column",
                onchange: (e) => (
                  (ui.column = e.target.value),
                  renderExplore()
                ),
              },
              numericCols.map((c) =>
                el("option", {
                  value: c.name,
                  selected: c.name === ui.column,
                  text: c.name,
                }),
              ),
            ),
          )
        : el("p", { class: "muted", text: t("x.noNumeric") }),
      col
        ? el(
            "div",
            { class: "kpis" },
            kpi("mean", t("x.mean"), Core.num(col.mean, 2)),
            kpi("min", t("x.min"), Core.num(col.min, 2)),
            kpi("max", t("x.max"), Core.num(col.max, 2)),
            kpi("count", t("x.count"), Core.int(col.count)),
          )
        : null,
      el("p", { class: "muted", text: t("x.statsNote") }),
    ),
    el(
      "div",
      { class: "field", style: "max-width:420px" },
      el("label", { for: "row-filter", text: t("x.filter") }),
      el("input", {
        id: "row-filter",
        type: "search",
        value: ui.filter,
        oninput: (e) => (
          (ui.filter = e.target.value),
          (ui.page = 0),
          renderRows(tableBox)
        ),
      }),
    ),
    tableBox,
  ]);
  renderRows(tableBox);
}

function renderRows(box) {
  clear(box);
  const q = ui.filter.trim().toLowerCase();
  const indexed = dataset.rows
    .map((r, i) => [r, i + 1])
    .filter(([r]) => !q || r.some((v) => v.toLowerCase().includes(q)));
  if (!indexed.length) {
    append(box, el("div", { class: "card empty", text: t("x.noRows") }));
    return;
  }
  const pages = Math.ceil(indexed.length / PAGE);
  ui.page = Math.min(ui.page, pages - 1);
  const slice = indexed.slice(ui.page * PAGE, ui.page * PAGE + PAGE);
  append(box, [
    el("p", {
      class: "muted",
      id: "rows-status",
      role: "status",
      text: t("x.showing", {
        from: ui.page * PAGE + 1,
        to: ui.page * PAGE + slice.length,
        n: indexed.length,
        total: dataset.rows.length,
      }),
    }),
    dataTable(
      "rows-table",
      dataset.headers,
      slice.map((x) => x[0]),
      slice.map((x) => x[1]),
    ),
    el(
      "div",
      { class: "toolbar", style: "margin-top:8px" },
      el("button", {
        type: "button",
        id: "page-prev",
        disabled: ui.page === 0,
        text: t("x.prev"),
        onclick: () => (ui.page--, renderRows(box)),
      }),
      el("button", {
        type: "button",
        id: "page-next",
        disabled: ui.page >= pages - 1,
        text: t("x.next"),
        onclick: () => (ui.page++, renderRows(box)),
      }),
    ),
  ]);
}

function renderExport() {
  const body = clear($("export-body"));
  if (!dataset) {
    append(body, el("div", { class: "card empty", text: t("e.noData") }));
    return;
  }
  const reportOut = el("textarea", {
    id: "report-text",
    readonly: true,
    rows: 6,
    "aria-label": t("e.output"),
    value: ui.reportText,
  });
  const cleanOut = el("textarea", {
    id: "clean-text",
    readonly: true,
    rows: 6,
    "aria-label": t("e.output"),
    value: ui.cleanResult ? ui.cleanResult.text : "",
  });
  const cleanStatus = el("div", { id: "clean-status", role: "status" });
  if (ui.cleanResult) {
    append(cleanStatus, [
      el("p", {
        class: "notice ok",
        text: t("e.cleanDone", {
          rows: ui.cleanResult.rows,
          removed: ui.cleanResult.removed,
        }),
      }),
      el("p", {
        class: `notice ${ui.cleanResult.changed ? "warn" : ""}`,
        id: "neutralized-notice",
        text: ui.cleanResult.changed
          ? t("e.neutralized", { n: ui.cleanResult.changed })
          : t("e.noneNeutralized"),
      }),
    ]);
  }
  append(body, [
    el(
      "div",
      { class: "card" },
      el("h3", { text: t("e.clean") }),
      el("p", { class: "muted", text: t("e.cleanHint") }),
      el("button", {
        type: "button",
        class: "primary",
        id: "btn-clean",
        text: t("e.cleanBtn"),
        onclick: () => {
          ui.cleanResult = cleanCsv(dataset);
          Core.download(
            dataset.name.replace(/\.csv$/i, "") + "-limpio.csv",
            ui.cleanResult.text,
            "text/csv",
          );
          renderExport();
        },
      }),
      cleanStatus,
      el(
        "div",
        { class: "field", style: "margin-top:8px" },
        el("label", { for: "clean-text", text: t("e.output") }),
        cleanOut,
      ),
    ),
    el(
      "div",
      { class: "card" },
      el("h3", { text: t("e.report") }),
      el("p", { class: "muted", text: t("e.reportHint") }),
      el("button", {
        type: "button",
        id: "btn-report",
        text: t("e.reportBtn"),
        onclick: () => {
          const a = analyse(dataset);
          ui.reportText = JSON.stringify(
            {
              schemaVersion: 1,
              app: APP_ID,
              kind: "quality-report",
              source: dataset.name,
              delimiter: dataset.delimiter,
              metrics: a,
            },
            null,
            2,
          );
          Core.download(`${APP_ID}-reporte.json`, ui.reportText);
          renderExport();
        },
      }),
      el(
        "div",
        { class: "field", style: "margin-top:8px" },
        el("label", { for: "report-text", text: t("e.output") }),
        reportOut,
      ),
    ),
  ]);
}

const settingsApp = {
  id: APP_ID,
  version: APP_VERSION,
  isDirty: () => dirty,
  exportData: () => {
    dirty = false;
    return { dataset: dataset ? JSON.parse(JSON.stringify(dataset)) : null };
  },
  importData: (data, { dryRun }) => {
    const next = validateSession(data);
    if (dryRun) return;
    setDataset(next, false);
  },
  loadSample: () => setDataset(sampleDataset(), false),
  reset: () => setDataset(null, false),
};

function render() {
  renderImport();
  renderQuality();
  renderExplore();
  renderExport();
  Core.settingsBlock($("settings-body"), settingsApp);
}

dataset = sampleDataset();
Core.init({ strings: STRINGS, render });
Core.setupTabs();
