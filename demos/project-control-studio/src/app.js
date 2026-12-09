/* D01 · Project Control Studio. Proyectos, riesgos y presupuesto en céntimos enteros. */
"use strict";

const APP_ID = "project-control-studio";
const APP_VERSION = "1.0.0";
const { t, el, append, clear, $ } = Core;

const STATUSES = ["planned", "active", "completed"];
const RISK_THRESHOLD = 15;

const STRINGS = {
  es: {
    "app.title": "Project Control Studio",
    "nav.label": "Secciones",
    "tab.overview": "Resumen",
    "tab.projects": "Proyectos",
    "tab.risks": "Riesgos",
    "tab.settings": "Ajustes",
    "overview.globalNote":
      "Indicadores globales de todos los proyectos: no dependen de la búsqueda ni de los filtros.",
    "kpi.total": "Proyectos (global)",
    "kpi.active": "Activos",
    "kpi.atRisk": "En riesgo",
    "kpi.avg": "Avance medio",
    "kpi.budget": "Presupuesto total",
    "kpi.spent": "Gasto total",
    "kpi.deviation": "Desviación (gasto − presupuesto)",
    "overview.byStatus": "Proyectos por estado",
    "overview.byStatusTable": "Tabla: proyectos por estado",
    "overview.atRiskList": "Proyectos en riesgo",
    "overview.noneAtRisk": "Ningún proyecto en riesgo.",
    "overview.formulas":
      "Fórmulas: en riesgo = proyecto activo con un riesgo abierto de puntuación ≥ 15 o con gasto mayor que el presupuesto. Avance medio = media simple del avance de todos los proyectos. Desviación = gasto total − presupuesto total.",
    "overview.empty":
      "No hay proyectos. Carga el ejemplo o crea uno en Proyectos.",
    "status.planned": "Planificado",
    "status.active": "Activo",
    "status.completed": "Completado",
    "risk.open": "Abierto",
    "risk.closed": "Cerrado",
    "projects.search": "Buscar por nombre",
    "projects.filter": "Filtrar por estado",
    "projects.all": "Todos",
    "projects.new": "Nuevo proyecto",
    "projects.showing":
      "Mostrando {n} de {total} proyectos. Los indicadores del Resumen siguen siendo globales.",
    "projects.empty": "No hay proyectos que coincidan.",
    "projects.formNew": "Nuevo proyecto",
    "projects.formEdit": "Editar proyecto {id}",
    "col.id": "ID",
    "col.name": "Nombre",
    "col.owner": "Responsable",
    "col.status": "Estado",
    "col.progress": "Avance",
    "col.budget": "Presupuesto",
    "col.spent": "Gasto",
    "col.deviation": "Desviación",
    "col.dates": "Fechas",
    "col.risk": "Riesgo",
    "col.project": "Proyecto",
    "col.description": "Descripción",
    "col.probability": "Probabilidad",
    "col.impact": "Impacto",
    "col.score": "Puntuación",
    "col.count": "Número",
    "field.name": "Nombre",
    "field.owner": "Responsable (alias)",
    "field.ownerHint": "Usa un alias, no datos personales.",
    "field.status": "Estado",
    "field.progress": "Avance (%)",
    "field.progressHint": "Entero de 0 a 100. Completado = 100; activo = 0–99.",
    "field.budget": "Presupuesto (€)",
    "field.spent": "Gasto (€)",
    "field.moneyHint": "Euros, hasta 2 decimales, sin separador de miles.",
    "field.start": "Inicio",
    "field.end": "Fin",
    "field.project": "Proyecto",
    "field.description": "Descripción",
    "field.probability": "Probabilidad (1–5)",
    "field.impact": "Impacto (1–5)",
    "field.riskStatus": "Estado del riesgo",
    "err.name": "Escribe un nombre de 1 a 80 caracteres.",
    "err.owner": "Escribe un alias de 1 a 40 caracteres.",
    "err.progress": "Avance: entero de 0 a 100.",
    "err.progressCompleted": "Un proyecto completado tiene que estar al 100 %.",
    "err.progressActive": "Un proyecto activo admite de 0 a 99 %.",
    "err.money": "Importe no válido: número ≥ 0 con hasta 2 decimales.",
    "err.date": "Fecha no válida.",
    "err.endBefore": "La fecha de fin no puede ser anterior al inicio.",
    "err.project": "Elige un proyecto.",
    "err.description": "Escribe una descripción de 1 a 200 caracteres.",
    "err.scale": "Entero de 1 a 5.",
    "atRisk.yes": "En riesgo",
    "atRisk.no": "OK",
    "risks.new": "Nuevo riesgo",
    "risks.formNew": "Nuevo riesgo",
    "risks.formEdit": "Editar riesgo {id}",
    "risks.empty": "No hay riesgos registrados.",
    "risks.needProject": "Crea antes un proyecto para registrar riesgos.",
    "risks.close": "Cerrar riesgo",
    "risks.reopen": "Reabrir",
    "risks.scoreNote":
      "Puntuación = probabilidad × impacto. A partir de 15 marca el proyecto activo como en riesgo.",
    "confirm.deleteProject": "Se eliminará «{name}» ({id}).",
    "confirm.deleteProjectRisks":
      "También se eliminarán sus {n} riesgos asociados: {ids}.",
    "confirm.deleteRisk": "Se eliminará el riesgo {id}.",
    "toast.saved": "Guardado.",
    "toast.deleted": "Eliminado.",
    "toast.riskClosed": "Riesgo cerrado; indicadores recalculados.",
    "toast.riskReopened": "Riesgo reabierto.",
  },
  en: {
    "app.title": "Project Control Studio",
    "nav.label": "Sections",
    "tab.overview": "Overview",
    "tab.projects": "Projects",
    "tab.risks": "Risks",
    "tab.settings": "Settings",
    "overview.globalNote":
      "Global indicators for all projects: they do not depend on search or filters.",
    "kpi.total": "Projects (global)",
    "kpi.active": "Active",
    "kpi.atRisk": "At risk",
    "kpi.avg": "Average progress",
    "kpi.budget": "Total budget",
    "kpi.spent": "Total spend",
    "kpi.deviation": "Deviation (spend − budget)",
    "overview.byStatus": "Projects by status",
    "overview.byStatusTable": "Table: projects by status",
    "overview.atRiskList": "Projects at risk",
    "overview.noneAtRisk": "No project at risk.",
    "overview.formulas":
      "Formulas: at risk = active project with an open risk scoring ≥ 15 or with spend above budget. Average progress = simple mean of all projects. Deviation = total spend − total budget.",
    "overview.empty":
      "No projects yet. Load the sample or create one in Projects.",
    "status.planned": "Planned",
    "status.active": "Active",
    "status.completed": "Completed",
    "risk.open": "Open",
    "risk.closed": "Closed",
    "projects.search": "Search by name",
    "projects.filter": "Filter by status",
    "projects.all": "All",
    "projects.new": "New project",
    "projects.showing":
      "Showing {n} of {total} projects. Overview indicators remain global.",
    "projects.empty": "No matching projects.",
    "projects.formNew": "New project",
    "projects.formEdit": "Edit project {id}",
    "col.id": "ID",
    "col.name": "Name",
    "col.owner": "Owner",
    "col.status": "Status",
    "col.progress": "Progress",
    "col.budget": "Budget",
    "col.spent": "Spend",
    "col.deviation": "Deviation",
    "col.dates": "Dates",
    "col.risk": "Risk",
    "col.project": "Project",
    "col.description": "Description",
    "col.probability": "Probability",
    "col.impact": "Impact",
    "col.score": "Score",
    "col.count": "Count",
    "field.name": "Name",
    "field.owner": "Owner (alias)",
    "field.ownerHint": "Use an alias, not personal data.",
    "field.status": "Status",
    "field.progress": "Progress (%)",
    "field.progressHint": "Integer 0 to 100. Completed = 100; active = 0–99.",
    "field.budget": "Budget (€)",
    "field.spent": "Spend (€)",
    "field.moneyHint": "Euros, up to 2 decimals, no thousands separator.",
    "field.start": "Start",
    "field.end": "End",
    "field.project": "Project",
    "field.description": "Description",
    "field.probability": "Probability (1–5)",
    "field.impact": "Impact (1–5)",
    "field.riskStatus": "Risk status",
    "err.name": "Enter a name of 1 to 80 characters.",
    "err.owner": "Enter an alias of 1 to 40 characters.",
    "err.progress": "Progress: integer from 0 to 100.",
    "err.progressCompleted": "A completed project must be at 100%.",
    "err.progressActive": "An active project allows 0 to 99%.",
    "err.money": "Invalid amount: number ≥ 0 with up to 2 decimals.",
    "err.date": "Invalid date.",
    "err.endBefore": "End date cannot be before start date.",
    "err.project": "Choose a project.",
    "err.description": "Enter a description of 1 to 200 characters.",
    "err.scale": "Integer from 1 to 5.",
    "atRisk.yes": "At risk",
    "atRisk.no": "OK",
    "risks.new": "New risk",
    "risks.formNew": "New risk",
    "risks.formEdit": "Edit risk {id}",
    "risks.empty": "No risks recorded.",
    "risks.needProject": "Create a project first to record risks.",
    "risks.close": "Close risk",
    "risks.reopen": "Reopen",
    "risks.scoreNote":
      "Score = probability × impact. 15 or more flags the active project as at risk.",
    "confirm.deleteProject": "«{name}» ({id}) will be deleted.",
    "confirm.deleteProjectRisks":
      "Its {n} linked risks will also be deleted: {ids}.",
    "confirm.deleteRisk": "Risk {id} will be deleted.",
    "toast.saved": "Saved.",
    "toast.deleted": "Deleted.",
    "toast.riskClosed": "Risk closed; indicators recalculated.",
    "toast.riskReopened": "Risk reopened.",
  },
};

// ---------- Estado ----------
let state = emptyState();
let dirty = false;
const ui = { search: "", filter: "all", editProject: null, editRisk: null };

function emptyState() {
  return { projects: [], risks: [] };
}

function sampleState() {
  const dates = { start: "2027-01-01", end: "2027-03-31" };
  return {
    projects: [
      {
        id: "P1",
        name: "Atlas",
        owner: "A",
        status: "active",
        progress: 60,
        budgetCents: 1000000,
        spentCents: 800000,
        ...dates,
      },
      {
        id: "P2",
        name: "Nova",
        owner: "B",
        status: "active",
        progress: 40,
        budgetCents: 500000,
        spentCents: 600000,
        ...dates,
      },
      {
        id: "P3",
        name: "Iris",
        owner: "C",
        status: "completed",
        progress: 100,
        budgetCents: 200000,
        spentCents: 180000,
        ...dates,
      },
    ],
    risks: [
      {
        id: "R1",
        projectId: "P1",
        description: "Dependencia de un proveedor externo",
        probability: 4,
        impact: 4,
        status: "open",
      },
    ],
  };
}

function nextId(prefix, list) {
  const max = list.reduce((m, x) => {
    const n = Number(String(x.id).slice(prefix.length));
    return Number.isInteger(n) && n > m ? n : m;
  }, 0);
  return `${prefix}${max + 1}`;
}

// ---------- Cálculos ----------
const score = (r) => r.probability * r.impact;

function isAtRisk(p, risks = state.risks) {
  if (p.status !== "active") return false;
  const highOpen = risks.some(
    (r) =>
      r.projectId === p.id && r.status === "open" && score(r) >= RISK_THRESHOLD,
  );
  return highOpen || p.spentCents > p.budgetCents;
}

function kpis(s = state) {
  const total = s.projects.length;
  const active = s.projects.filter((p) => p.status === "active").length;
  const atRisk = s.projects.filter((p) => isAtRisk(p, s.risks)).length;
  const avg = total
    ? s.projects.reduce((a, p) => a + p.progress, 0) / total
    : null;
  const budget = s.projects.reduce((a, p) => a + p.budgetCents, 0);
  const spent = s.projects.reduce((a, p) => a + p.spentCents, 0);
  return {
    total,
    active,
    atRisk,
    avg,
    budget,
    spent,
    deviation: spent - budget,
  };
}

// ---------- Validación ----------
function validateProject(v, { forImport = false } = {}) {
  const errors = {};
  const out = {};
  const name = String(v.name ?? "").trim();
  if (name.length < 1 || name.length > 80) errors.name = t("err.name");
  out.name = name;
  const owner = String(v.owner ?? "").trim();
  if (owner.length < 1 || owner.length > 40) errors.owner = t("err.owner");
  out.owner = owner;
  out.status = STATUSES.includes(v.status)
    ? v.status
    : ((errors.status = t("common.required")), null);
  const progress =
    typeof v.progress === "number"
      ? v.progress
      : /^\d+$/.test(String(v.progress ?? "").trim())
        ? Number(String(v.progress).trim())
        : NaN;
  if (!Number.isInteger(progress) || progress < 0 || progress > 100)
    errors.progress = t("err.progress");
  else if (out.status === "completed" && progress !== 100)
    errors.progress = t("err.progressCompleted");
  else if (out.status === "active" && progress > 99)
    errors.progress = t("err.progressActive");
  out.progress = progress;
  for (const [field, key] of [
    ["budget", "budgetCents"],
    ["spent", "spentCents"],
  ]) {
    const cents = forImport ? v[key] : Core.parseEurosToCents(v[field]);
    if (!Number.isSafeInteger(cents) || cents < 0)
      errors[field] = t("err.money");
    out[key] = cents;
  }
  if (!Core.isIsoDate(v.start)) errors.start = t("err.date");
  if (!Core.isIsoDate(v.end)) errors.end = t("err.date");
  if (!errors.start && !errors.end && v.end < v.start)
    errors.end = t("err.endBefore");
  out.start = v.start;
  out.end = v.end;
  return { errors, value: out };
}

function validateRisk(v, projects = state.projects) {
  const errors = {};
  const out = {};
  if (!projects.some((p) => p.id === v.projectId))
    errors.projectId = t("err.project");
  out.projectId = v.projectId;
  const description = String(v.description ?? "").trim();
  if (description.length < 1 || description.length > 200)
    errors.description = t("err.description");
  out.description = description;
  for (const key of ["probability", "impact"]) {
    const n =
      typeof v[key] === "number"
        ? v[key]
        : /^\d$/.test(String(v[key] ?? "").trim())
          ? Number(v[key])
          : NaN;
    if (!Number.isInteger(n) || n < 1 || n > 5) errors[key] = t("err.scale");
    out[key] = n;
  }
  out.status =
    v.status === "closed"
      ? "closed"
      : v.status === "open"
        ? "open"
        : ((errors.status = t("common.required")), null);
  return { errors, value: out };
}

/** Valida un estado completo (importación). Lanza si algo no cuadra. */
function validateState(data) {
  if (
    !Core.isObj(data) ||
    !Array.isArray(data.projects) ||
    !Array.isArray(data.risks)
  )
    throw Core.dataError("projects/risks");
  if (data.projects.length > 500 || data.risks.length > 2000)
    throw Core.dataError("límite");
  const ids = new Set();
  const projects = data.projects.map((p, i) => {
    if (
      !Core.isObj(p) ||
      typeof p.id !== "string" ||
      !/^[A-Za-z0-9_-]{1,20}$/.test(p.id) ||
      ids.has(p.id)
    )
      throw Core.dataError(`projects[${i}].id`);
    ids.add(p.id);
    const { errors, value } = validateProject(p, { forImport: true });
    const bad = Object.keys(errors);
    if (bad.length) throw Core.dataError(`projects[${i}].${bad[0]}`);
    return { id: p.id, ...value };
  });
  const riskIds = new Set();
  const risks = data.risks.map((r, i) => {
    if (
      !Core.isObj(r) ||
      typeof r.id !== "string" ||
      !/^[A-Za-z0-9_-]{1,20}$/.test(r.id) ||
      riskIds.has(r.id)
    )
      throw Core.dataError(`risks[${i}].id`);
    riskIds.add(r.id);
    const { errors, value } = validateRisk(r, projects);
    const bad = Object.keys(errors);
    if (bad.length) throw Core.dataError(`risks[${i}].${bad[0]}`);
    return { id: r.id, ...value };
  });
  return { projects, risks };
}

// ---------- Acciones ----------
function commit(next) {
  state = next;
  dirty = true;
  render();
}

function saveProject(form) {
  const v = Core.formValues(form);
  const { errors, value } = validateProject(v);
  if (!Core.showErrors(form, errors)) return; // estado intacto
  const id =
    ui.editProject === "new" ? nextId("P", state.projects) : ui.editProject;
  const projects =
    ui.editProject === "new"
      ? [...state.projects, { id, ...value }]
      : state.projects.map((p) => (p.id === id ? { id, ...value } : p));
  ui.editProject = null;
  commit({ ...state, projects });
  Core.toast(t("toast.saved"));
}

async function deleteProject(p) {
  const linked = state.risks.filter((r) => r.projectId === p.id);
  let msg = t("confirm.deleteProject", { name: p.name, id: p.id });
  if (linked.length)
    msg += ` ${t("confirm.deleteProjectRisks", { n: linked.length, ids: linked.map((r) => r.id).join(", ") })}`;
  const ok = await Core.confirmDialog(msg, {
    danger: true,
    okText: t("common.delete"),
  });
  if (!ok) return;
  if (ui.editProject === p.id) ui.editProject = null;
  commit({
    projects: state.projects.filter((x) => x.id !== p.id),
    risks: state.risks.filter((r) => r.projectId !== p.id),
  });
  Core.toast(t("toast.deleted"));
}

function saveRisk(form) {
  const v = Core.formValues(form);
  const { errors, value } = validateRisk(v);
  if (!Core.showErrors(form, errors)) return;
  const id = ui.editRisk === "new" ? nextId("R", state.risks) : ui.editRisk;
  const risks =
    ui.editRisk === "new"
      ? [...state.risks, { id, ...value }]
      : state.risks.map((r) => (r.id === id ? { id, ...value } : r));
  ui.editRisk = null;
  commit({ ...state, risks });
  Core.toast(t("toast.saved"));
}

function toggleRisk(r) {
  const status = r.status === "open" ? "closed" : "open";
  commit({
    ...state,
    risks: state.risks.map((x) => (x.id === r.id ? { ...x, status } : x)),
  });
  Core.toast(
    t(status === "closed" ? "toast.riskClosed" : "toast.riskReopened"),
  );
}

async function deleteRisk(r) {
  const ok = await Core.confirmDialog(t("confirm.deleteRisk", { id: r.id }), {
    danger: true,
    okText: t("common.delete"),
  });
  if (!ok) return;
  commit({ ...state, risks: state.risks.filter((x) => x.id !== r.id) });
  Core.toast(t("toast.deleted"));
}

// ---------- Pintado ----------
function statusBadge(s) {
  return el("span", {
    class: `badge ${s === "completed" ? "ok" : s === "active" ? "" : "warn"}`,
    text: t(`status.${s}`),
  });
}

function kpiCard(id, label, value, kind) {
  return el(
    "div",
    { class: `kpi ${kind || ""}`, "data-kpi": id },
    el("div", { class: "label", text: label }),
    el("div", { class: "value", text: value }),
  );
}

function renderOverview() {
  const body = clear($("overview-body"));
  const k = kpis();
  append(body, [
    el(
      "div",
      { class: "kpis", role: "list" },
      [
        kpiCard("total", t("kpi.total"), Core.int(k.total)),
        kpiCard("active", t("kpi.active"), Core.int(k.active)),
        kpiCard(
          "atRisk",
          t("kpi.atRisk"),
          Core.int(k.atRisk),
          k.atRisk ? "bad" : "ok",
        ),
        kpiCard("avg", t("kpi.avg"), k.avg === null ? "—" : Core.pct(k.avg, 1)),
        kpiCard("budget", t("kpi.budget"), Core.eurCents(k.budget)),
        kpiCard("spent", t("kpi.spent"), Core.eurCents(k.spent)),
        kpiCard(
          "deviation",
          t("kpi.deviation"),
          Core.eurCents(k.deviation, { sign: true }),
          k.deviation > 0 ? "bad" : "ok",
        ),
      ].map((n) => (n.setAttribute("role", "listitem"), n)),
    ),
  ]);
  if (!k.total) {
    append(
      body,
      el(
        "div",
        { class: "card empty" },
        el("p", { text: t("overview.empty") }),
        el("button", {
          type: "button",
          class: "primary",
          text: t("settings.loadSample"),
          onclick: () => loadSample(),
        }),
      ),
    );
    return;
  }
  const counts = STATUSES.map((s) => [
    s,
    state.projects.filter((p) => p.status === s).length,
  ]);
  const max = Math.max(1, ...counts.map((c) => c[1]));
  const atRisk = state.projects.filter((p) => isAtRisk(p));
  append(body, [
    el(
      "div",
      {
        class: "grid",
        style:
          "grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); margin-top: 16px",
      },
      el(
        "div",
        { class: "card" },
        el("h3", { text: t("overview.byStatus") }),
        el(
          "div",
          { class: "bars", "aria-hidden": "true" },
          counts.map(([s, n]) =>
            el(
              "div",
              { class: "bar-row" },
              el("span", { text: t(`status.${s}`) }),
              el(
                "div",
                { class: "bar-track" },
                el("div", {
                  class: "bar-fill",
                  style: `width:${(n / max) * 100}%`,
                }),
              ),
              el("strong", { text: String(n) }),
            ),
          ),
        ),
        el(
          "div",
          { class: "table-wrap", style: "margin-top:12px" },
          el(
            "table",
            null,
            el("caption", {
              class: "sr-only",
              text: t("overview.byStatusTable"),
            }),
            el(
              "thead",
              null,
              el(
                "tr",
                null,
                el("th", { scope: "col", text: t("col.status") }),
                el("th", { scope: "col", class: "num", text: t("col.count") }),
              ),
            ),
            el(
              "tbody",
              null,
              counts.map(([s, n]) =>
                el(
                  "tr",
                  null,
                  el("td", { text: t(`status.${s}`) }),
                  el("td", { class: "num", text: String(n) }),
                ),
              ),
            ),
          ),
        ),
      ),
      el(
        "div",
        { class: "card" },
        el("h3", { text: t("overview.atRiskList") }),
        atRisk.length
          ? el(
              "ul",
              { id: "at-risk-list" },
              atRisk.map((p) => el("li", { text: `${p.id} · ${p.name}` })),
            )
          : el("p", { class: "muted", text: t("overview.noneAtRisk") }),
      ),
    ),
    el("p", { class: "muted", text: t("overview.formulas") }),
  ]);
}

function projectForm() {
  const editing =
    ui.editProject !== "new"
      ? state.projects.find((p) => p.id === ui.editProject)
      : null;
  const v = editing || {
    name: "",
    owner: "",
    status: "planned",
    progress: 0,
    budgetCents: 0,
    spentCents: 0,
    start: "",
    end: "",
  };
  const form = el("form", {
    id: "project-form",
    class: "card",
    novalidate: true,
    onsubmit: (e) => (e.preventDefault(), saveProject(form)),
  });
  const field = (name, label, input, hint) =>
    el(
      "div",
      { class: "field" },
      el("label", { for: `pf-${name}`, text: label }),
      input,
      hint ? el("div", { class: "hint", text: hint }) : null,
    );
  append(form, [
    el("h3", {
      text: editing
        ? t("projects.formEdit", { id: editing.id })
        : t("projects.formNew"),
    }),
    el(
      "div",
      { class: "form-grid" },
      field(
        "name",
        t("field.name"),
        el("input", {
          id: "pf-name",
          name: "name",
          value: v.name,
          maxlength: 80,
          required: true,
        }),
      ),
      field(
        "owner",
        t("field.owner"),
        el("input", {
          id: "pf-owner",
          name: "owner",
          value: v.owner,
          maxlength: 40,
          required: true,
        }),
        t("field.ownerHint"),
      ),
      field(
        "status",
        t("field.status"),
        el(
          "select",
          { id: "pf-status", name: "status" },
          STATUSES.map((s) =>
            el("option", {
              value: s,
              selected: s === v.status,
              text: t(`status.${s}`),
            }),
          ),
        ),
      ),
      field(
        "progress",
        t("field.progress"),
        el("input", {
          id: "pf-progress",
          name: "progress",
          inputmode: "numeric",
          value: String(v.progress),
        }),
        t("field.progressHint"),
      ),
      field(
        "budget",
        t("field.budget"),
        el("input", {
          id: "pf-budget",
          name: "budget",
          inputmode: "decimal",
          value: Core.centsToInput(v.budgetCents),
        }),
        t("field.moneyHint"),
      ),
      field(
        "spent",
        t("field.spent"),
        el("input", {
          id: "pf-spent",
          name: "spent",
          inputmode: "decimal",
          value: Core.centsToInput(v.spentCents),
        }),
        t("field.moneyHint"),
      ),
      field(
        "start",
        t("field.start"),
        el("input", {
          id: "pf-start",
          name: "start",
          type: "date",
          value: v.start,
        }),
      ),
      field(
        "end",
        t("field.end"),
        el("input", { id: "pf-end", name: "end", type: "date", value: v.end }),
      ),
    ),
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "submit",
        class: "primary",
        id: "pf-save",
        text: t("common.save"),
      }),
      el("button", {
        type: "button",
        text: t("common.cancel"),
        onclick: () => ((ui.editProject = null), renderProjects()),
      }),
    ),
  ]);
  return form;
}

function renderProjectTable(container) {
  clear(container);
  const q = ui.search.trim().toLowerCase();
  const rows = state.projects.filter(
    (p) =>
      (ui.filter === "all" || p.status === ui.filter) &&
      (!q || p.name.toLowerCase().includes(q)),
  );
  append(
    container,
    el("p", {
      class: "muted",
      id: "projects-count",
      role: "status",
      text: t("projects.showing", {
        n: rows.length,
        total: state.projects.length,
      }),
    }),
  );
  if (!rows.length) {
    append(
      container,
      el("div", { class: "card empty", text: t("projects.empty") }),
    );
    return;
  }
  const head = [
    "col.id",
    "col.name",
    "col.owner",
    "col.status",
    "col.progress",
    "col.budget",
    "col.spent",
    "col.deviation",
    "col.dates",
    "col.risk",
    "common.actions",
  ];
  append(
    container,
    el(
      "div",
      { class: "table-wrap" },
      el(
        "table",
        { id: "projects-table" },
        el(
          "thead",
          null,
          el(
            "tr",
            null,
            head.map((k, i) =>
              el("th", {
                scope: "col",
                class: i >= 5 && i <= 7 ? "num" : null,
                text: t(k),
              }),
            ),
          ),
        ),
        el(
          "tbody",
          null,
          rows.map((p) => {
            const risky = isAtRisk(p);
            return el(
              "tr",
              { "data-id": p.id },
              el("td", { text: p.id }),
              el("th", { scope: "row", text: p.name }),
              el("td", { text: p.owner }),
              el("td", null, statusBadge(p.status)),
              el(
                "td",
                null,
                el(
                  "div",
                  {
                    class: "bar-track",
                    style: "min-width:80px",
                    role: "img",
                    "aria-label": `${p.progress} %`,
                  },
                  el("div", {
                    class: "bar-fill",
                    style: `width:${p.progress}%`,
                  }),
                ),
                el("span", { class: "muted", text: `${p.progress} %` }),
              ),
              el("td", { class: "num", text: Core.eurCents(p.budgetCents) }),
              el("td", { class: "num", text: Core.eurCents(p.spentCents) }),
              el("td", {
                class: "num",
                text: Core.eurCents(p.spentCents - p.budgetCents, {
                  sign: true,
                }),
              }),
              el("td", {
                text: `${Core.fmtDate(p.start)} → ${Core.fmtDate(p.end)}`,
              }),
              el(
                "td",
                null,
                el("span", {
                  class: `badge ${risky ? "bad" : "ok"}`,
                  text: t(risky ? "atRisk.yes" : "atRisk.no"),
                }),
              ),
              el(
                "td",
                null,
                el(
                  "div",
                  { class: "row-actions" },
                  el("button", {
                    type: "button",
                    class: "small",
                    "aria-label": `${t("common.edit")} ${p.name}`,
                    text: t("common.edit"),
                    onclick: () => ((ui.editProject = p.id), renderProjects()),
                  }),
                  el("button", {
                    type: "button",
                    class: "small danger",
                    "aria-label": `${t("common.delete")} ${p.name}`,
                    text: t("common.delete"),
                    onclick: () => deleteProject(p),
                  }),
                ),
              ),
            );
          }),
        ),
      ),
    ),
  );
}

function renderProjects() {
  const body = clear($("projects-body"));
  const tableBox = el("div", { id: "projects-table-box" });
  append(body, [
    el(
      "div",
      { class: "toolbar" },
      el(
        "div",
        { class: "field", style: "margin:0;flex:1 1 200px" },
        el("label", { for: "project-search", text: t("projects.search") }),
        el("input", {
          id: "project-search",
          type: "search",
          value: ui.search,
          oninput: (e) => (
            (ui.search = e.target.value),
            renderProjectTable(tableBox)
          ),
        }),
      ),
      el(
        "div",
        { class: "field", style: "margin:0;flex:0 1 200px" },
        el("label", { for: "project-filter", text: t("projects.filter") }),
        el(
          "select",
          {
            id: "project-filter",
            onchange: (e) => (
              (ui.filter = e.target.value),
              renderProjectTable(tableBox)
            ),
          },
          el("option", {
            value: "all",
            selected: ui.filter === "all",
            text: t("projects.all"),
          }),
          STATUSES.map((s) =>
            el("option", {
              value: s,
              selected: ui.filter === s,
              text: t(`status.${s}`),
            }),
          ),
        ),
      ),
      el("button", {
        type: "button",
        class: "primary",
        id: "btn-new-project",
        text: t("projects.new"),
        onclick: () => (
          (ui.editProject = "new"),
          renderProjects(),
          $("pf-name").focus()
        ),
      }),
    ),
    ui.editProject ? projectForm() : null,
    tableBox,
  ]);
  renderProjectTable(tableBox);
}

function riskForm() {
  const editing =
    ui.editRisk !== "new"
      ? state.risks.find((r) => r.id === ui.editRisk)
      : null;
  const v = editing || {
    projectId: state.projects[0]?.id ?? "",
    description: "",
    probability: 3,
    impact: 3,
    status: "open",
  };
  const form = el("form", {
    id: "risk-form",
    class: "card",
    novalidate: true,
    onsubmit: (e) => (e.preventDefault(), saveRisk(form)),
  });
  const field = (name, label, input) =>
    el(
      "div",
      { class: "field" },
      el("label", { for: `rf-${name}`, text: label }),
      input,
    );
  const scale = (name, val) =>
    el(
      "select",
      { id: `rf-${name}`, name },
      [1, 2, 3, 4, 5].map((n) =>
        el("option", {
          value: String(n),
          selected: n === val,
          text: String(n),
        }),
      ),
    );
  append(form, [
    el("h3", {
      text: editing
        ? t("risks.formEdit", { id: editing.id })
        : t("risks.formNew"),
    }),
    el(
      "div",
      { class: "form-grid" },
      field(
        "projectId",
        t("field.project"),
        el(
          "select",
          { id: "rf-projectId", name: "projectId" },
          state.projects.map((p) =>
            el("option", {
              value: p.id,
              selected: p.id === v.projectId,
              text: `${p.id} · ${p.name}`,
            }),
          ),
        ),
      ),
      field(
        "description",
        t("field.description"),
        el("input", {
          id: "rf-description",
          name: "description",
          value: v.description,
          maxlength: 200,
        }),
      ),
      field(
        "probability",
        t("field.probability"),
        scale("probability", v.probability),
      ),
      field("impact", t("field.impact"), scale("impact", v.impact)),
      field(
        "status",
        t("field.riskStatus"),
        el(
          "select",
          { id: "rf-status", name: "status" },
          ["open", "closed"].map((s) =>
            el("option", {
              value: s,
              selected: s === v.status,
              text: t(`risk.${s}`),
            }),
          ),
        ),
      ),
    ),
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "submit",
        class: "primary",
        id: "rf-save",
        text: t("common.save"),
      }),
      el("button", {
        type: "button",
        text: t("common.cancel"),
        onclick: () => ((ui.editRisk = null), renderRisks()),
      }),
    ),
  ]);
  return form;
}

function renderRisks() {
  const body = clear($("risks-body"));
  const nameOf = (id) => state.projects.find((p) => p.id === id)?.name ?? id;
  append(body, [
    el("p", { class: "muted", text: t("risks.scoreNote") }),
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "button",
        class: "primary",
        id: "btn-new-risk",
        disabled: !state.projects.length,
        text: t("risks.new"),
        onclick: () => (
          (ui.editRisk = "new"),
          renderRisks(),
          $("rf-description").focus()
        ),
      }),
    ),
    !state.projects.length
      ? el("p", { class: "notice", text: t("risks.needProject") })
      : null,
    ui.editRisk && state.projects.length ? riskForm() : null,
  ]);
  if (!state.risks.length) {
    append(body, el("div", { class: "card empty", text: t("risks.empty") }));
    return;
  }
  const head = [
    "col.id",
    "col.project",
    "col.description",
    "col.probability",
    "col.impact",
    "col.score",
    "col.status",
    "common.actions",
  ];
  append(
    body,
    el(
      "div",
      { class: "table-wrap" },
      el(
        "table",
        { id: "risks-table" },
        el(
          "thead",
          null,
          el(
            "tr",
            null,
            head.map((k, i) =>
              el("th", {
                scope: "col",
                class: i >= 3 && i <= 5 ? "num" : null,
                text: t(k),
              }),
            ),
          ),
        ),
        el(
          "tbody",
          null,
          state.risks.map((r) =>
            el(
              "tr",
              { "data-id": r.id },
              el("th", { scope: "row", text: r.id }),
              el("td", { text: `${r.projectId} · ${nameOf(r.projectId)}` }),
              el("td", { text: r.description }),
              el("td", { class: "num", text: String(r.probability) }),
              el("td", { class: "num", text: String(r.impact) }),
              el(
                "td",
                { class: "num" },
                el("span", {
                  class: `badge ${score(r) >= RISK_THRESHOLD ? "bad" : ""}`,
                  text: String(score(r)),
                }),
              ),
              el(
                "td",
                null,
                el("span", {
                  class: `badge ${r.status === "open" ? "warn" : "ok"}`,
                  text: t(`risk.${r.status}`),
                }),
              ),
              el(
                "td",
                null,
                el(
                  "div",
                  { class: "row-actions" },
                  el("button", {
                    type: "button",
                    class: "small",
                    "data-action": "toggle",
                    text: t(
                      r.status === "open" ? "risks.close" : "risks.reopen",
                    ),
                    "aria-label": `${t(r.status === "open" ? "risks.close" : "risks.reopen")} ${r.id}`,
                    onclick: () => toggleRisk(r),
                  }),
                  el("button", {
                    type: "button",
                    class: "small",
                    text: t("common.edit"),
                    "aria-label": `${t("common.edit")} ${r.id}`,
                    onclick: () => ((ui.editRisk = r.id), renderRisks()),
                  }),
                  el("button", {
                    type: "button",
                    class: "small danger",
                    text: t("common.delete"),
                    "aria-label": `${t("common.delete")} ${r.id}`,
                    onclick: () => deleteRisk(r),
                  }),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

const settingsApp = {
  id: APP_ID,
  version: APP_VERSION,
  isDirty: () => dirty,
  exportData: () => {
    dirty = false;
    return JSON.parse(JSON.stringify(state));
  },
  importData: (data, { dryRun }) => {
    const next = validateState(data);
    if (dryRun) return;
    state = next;
    dirty = false;
    ui.editProject = ui.editRisk = null;
    render();
  },
  loadSample: () => loadSample(),
  reset: () => {
    state = emptyState();
    dirty = false;
    ui.editProject = ui.editRisk = null;
    render();
  },
};

function loadSample() {
  state = sampleState();
  dirty = false;
  ui.editProject = ui.editRisk = null;
  ui.search = "";
  ui.filter = "all";
  render();
}

function render() {
  renderOverview();
  renderProjects();
  renderRisks();
  Core.settingsBlock($("settings-body"), settingsApp);
}

state = sampleState();
Core.init({ strings: STRINGS, render });
Core.setupTabs();
