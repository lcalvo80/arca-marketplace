/* D04 · Trip Planner Studio. Itinerario y presupuesto manual; importes en céntimos enteros. */
"use strict";

const APP_ID = "trip-planner-studio";
const APP_VERSION = "1.0.0";
const { t, el, append, clear, $ } = Core;

const CATEGORIES = [
  "accommodation",
  "transport",
  "food",
  "activities",
  "other",
];
const MAX_DAYS = 31;

const STRINGS = {
  es: {
    "app.title": "Trip Planner Studio",
    "nav.label": "Secciones",
    "tab.overview": "Viaje",
    "tab.itinerary": "Itinerario",
    "tab.budget": "Presupuesto",
    "tab.settings": "Ajustes",
    "cat.accommodation": "Alojamiento",
    "cat.transport": "Transporte",
    "cat.food": "Comida",
    "cat.activities": "Actividades",
    "cat.other": "Otros",
    "trip.edit": "Datos del viaje",
    "trip.title": "Nombre del viaje",
    "trip.start": "Primer día",
    "trip.end": "Último día (incluido)",
    "trip.travelers": "Viajeros",
    "trip.budget": "Presupuesto del grupo (€)",
    "trip.moneyHint": "Euros, hasta 2 decimales, sin separador de miles.",
    "trip.saved": "Viaje guardado.",
    "trip.confirmShrink":
      "Con las nuevas fechas quedan fuera {n} actividades ({list}). Si confirmas, se eliminarán.",
    "trip.empty":
      "No hay viaje. Rellena los datos o carga el ejemplo en Ajustes.",
    "trip.noBooking":
      "Herramienta personal de planificación: no hace reservas ni consulta mapas, disponibilidad o precios reales. Todos los importes son costes manuales del grupo en EUR.",
    "k.days": "Días",
    "k.activities": "Actividades",
    "k.total": "Coste total",
    "k.remaining": "Restante",
    "k.perPerson": "Coste por persona",
    "k.budget": "Presupuesto",
    "k.byCategory": "Totales por categoría",
    "warn.over":
      "Sobrepresupuesto: el coste total supera el presupuesto en {n}.",
    "warn.overlaps":
      "{n} actividades se solapan con otra del mismo día (aviso, no bloquea).",
    "it.add": "Añadir actividad",
    "it.formNew": "Nueva actividad",
    "it.formEdit": "Editar actividad {id}",
    "it.date": "Día",
    "it.time": "Hora de inicio (HH:mm)",
    "it.duration": "Duración (min)",
    "it.title": "Actividad",
    "it.place": "Lugar (texto libre)",
    "it.category": "Categoría",
    "it.cost": "Coste total del grupo (€)",
    "it.emptyDay": "Sin actividades este día.",
    "it.overlapWith": "Se solapa con: {list}",
    "it.saved": "Actividad guardada.",
    "it.deleted": "Actividad eliminada.",
    "it.confirmDelete": "Se eliminará «{title}» ({id}).",
    "it.dayTitle": "Día {n} · {date}",
    "it.noTrip": "Define antes el viaje.",
    "it.rules":
      "Dos actividades se solapan si son el mismo día y cada una empieza antes de que acabe la otra. Las contiguas (una acaba cuando empieza la siguiente) no se solapan. Horas locales, sin zonas horarias.",
    "b.table": "Desglose por categoría",
    "b.share": "Parte del total",
    "b.formulas":
      "Coste por persona = total / viajeros. Restante = presupuesto − total. Cada actividad se suma una sola vez.",
    "col.time": "Hora",
    "col.category": "Categoría",
    "col.amount": "Importe",
    "err.title": "Escribe de 1 a 100 caracteres.",
    "err.place": "Máximo 100 caracteres.",
    "err.date": "Fecha no válida.",
    "err.range": "El último día no puede ser anterior al primero.",
    "err.maxDays": "Máximo 31 días.",
    "err.travelers": "Entero de 1 a 20.",
    "err.money": "Importe no válido: número ≥ 0 con hasta 2 decimales.",
    "err.outside": "La fecha tiene que estar dentro del viaje.",
    "err.time": "Hora no válida (HH:mm).",
    "err.duration": "Entero de 1 a 1.440 minutos.",
    "err.midnight": "La actividad no puede pasar de medianoche.",
    "err.category": "Elige una categoría.",
  },
  en: {
    "app.title": "Trip Planner Studio",
    "nav.label": "Sections",
    "tab.overview": "Trip",
    "tab.itinerary": "Itinerary",
    "tab.budget": "Budget",
    "tab.settings": "Settings",
    "cat.accommodation": "Accommodation",
    "cat.transport": "Transport",
    "cat.food": "Food",
    "cat.activities": "Activities",
    "cat.other": "Other",
    "trip.edit": "Trip details",
    "trip.title": "Trip name",
    "trip.start": "First day",
    "trip.end": "Last day (inclusive)",
    "trip.travelers": "Travellers",
    "trip.budget": "Group budget (€)",
    "trip.moneyHint": "Euros, up to 2 decimals, no thousands separator.",
    "trip.saved": "Trip saved.",
    "trip.confirmShrink":
      "With the new dates {n} activities fall outside ({list}). If you confirm, they will be deleted.",
    "trip.empty":
      "No trip yet. Fill in the details or load the sample in Settings.",
    "trip.noBooking":
      "Personal planning tool: it does not book anything or look up maps, availability or real prices. All amounts are manual group costs in EUR.",
    "k.days": "Days",
    "k.activities": "Activities",
    "k.total": "Total cost",
    "k.remaining": "Remaining",
    "k.perPerson": "Cost per person",
    "k.budget": "Budget",
    "k.byCategory": "Totals by category",
    "warn.over": "Over budget: total cost exceeds the budget by {n}.",
    "warn.overlaps":
      "{n} activities overlap another one on the same day (warning, not blocking).",
    "it.add": "Add activity",
    "it.formNew": "New activity",
    "it.formEdit": "Edit activity {id}",
    "it.date": "Day",
    "it.time": "Start time (HH:mm)",
    "it.duration": "Duration (min)",
    "it.title": "Activity",
    "it.place": "Place (free text)",
    "it.category": "Category",
    "it.cost": "Total group cost (€)",
    "it.emptyDay": "No activities on this day.",
    "it.overlapWith": "Overlaps with: {list}",
    "it.saved": "Activity saved.",
    "it.deleted": "Activity deleted.",
    "it.confirmDelete": "«{title}» ({id}) will be deleted.",
    "it.dayTitle": "Day {n} · {date}",
    "it.noTrip": "Define the trip first.",
    "it.rules":
      "Two activities overlap if they are on the same day and each starts before the other ends. Back-to-back activities do not overlap. Local times, no time zones.",
    "b.table": "Breakdown by category",
    "b.share": "Share of total",
    "b.formulas":
      "Cost per person = total / travellers. Remaining = budget − total. Each activity is counted once.",
    "col.time": "Time",
    "col.category": "Category",
    "col.amount": "Amount",
    "err.title": "Enter 1 to 100 characters.",
    "err.place": "Maximum 100 characters.",
    "err.date": "Invalid date.",
    "err.range": "The last day cannot be before the first day.",
    "err.maxDays": "Maximum 31 days.",
    "err.travelers": "Integer from 1 to 20.",
    "err.money": "Invalid amount: number ≥ 0 with up to 2 decimals.",
    "err.outside": "The date must be within the trip.",
    "err.time": "Invalid time (HH:mm).",
    "err.duration": "Integer from 1 to 1,440 minutes.",
    "err.midnight": "The activity cannot run past midnight.",
    "err.category": "Choose a category.",
  },
};

// ---------- Estado ----------
let state = sampleState();
let dirty = false;
const ui = { editActivity: null };

function sampleState() {
  return {
    trip: {
      title: "Lisboa (viaje ficticio)",
      start: "2027-04-10",
      end: "2027-04-12",
      travelers: 2,
      budgetCents: 60000,
    },
    activities: [
      {
        id: "A1",
        date: "2027-04-10",
        time: "16:00",
        duration: 60,
        title: "Alojamiento",
        place: "",
        category: "accommodation",
        costCents: 24000,
      },
      {
        id: "A2",
        date: "2027-04-10",
        time: "09:00",
        duration: 120,
        title: "Tren",
        place: "",
        category: "transport",
        costCents: 8000,
      },
      {
        id: "A3",
        date: "2027-04-11",
        time: "10:00",
        duration: 90,
        title: "Museo",
        place: "",
        category: "activities",
        costCents: 4000,
      },
      {
        id: "A4",
        date: "2027-04-11",
        time: "13:00",
        duration: 60,
        title: "Comida",
        place: "",
        category: "food",
        costCents: 6000,
      },
    ],
  };
}

function emptyState() {
  return { trip: null, activities: [] };
}

// ---------- Cálculos ----------
const toMin = (hhmm) =>
  Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const tripDays = (trip) =>
  Core.isoToDay(trip.end) - Core.isoToDay(trip.start) + 1;

function totals(s = state) {
  const total = s.activities.reduce((a, x) => a + x.costCents, 0);
  const byCat = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
  for (const x of s.activities) byCat[x.category] += x.costCents;
  const budget = s.trip ? s.trip.budgetCents : 0;
  const perPerson = s.trip ? Math.round(total / s.trip.travelers) : 0;
  return { total, byCat, remaining: budget - total, perPerson, budget };
}

function overlaps(list = state.activities) {
  const map = new Map(list.map((a) => [a.id, []]));
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      if (a.date !== b.date) continue;
      const as = toMin(a.time);
      const bs = toMin(b.time);
      if (as < bs + b.duration && bs < as + a.duration) {
        map.get(a.id).push(b.id);
        map.get(b.id).push(a.id);
      }
    }
  return map;
}

// ---------- Validación ----------
function validateTrip(v, { fromImport = false } = {}) {
  const errors = {};
  const title = String(v.title ?? "").trim();
  if (title.length < 1 || title.length > 100) errors.title = t("err.title");
  if (!Core.isIsoDate(v.start)) errors.start = t("err.date");
  if (!Core.isIsoDate(v.end)) errors.end = t("err.date");
  if (!errors.start && !errors.end) {
    const days = Core.isoToDay(v.end) - Core.isoToDay(v.start) + 1;
    if (days < 1) errors.end = t("err.range");
    else if (days > MAX_DAYS) errors.end = t("err.maxDays");
  }
  const travelers = fromImport
    ? v.travelers
    : /^\d+$/.test(String(v.travelers ?? "").trim())
      ? Number(v.travelers)
      : NaN;
  if (!Core.isInt(travelers, 1, 20)) errors.travelers = t("err.travelers");
  const budgetCents = fromImport
    ? v.budgetCents
    : Core.parseEurosToCents(v.budget);
  if (!Number.isSafeInteger(budgetCents) || budgetCents < 0)
    errors.budget = t("err.money");
  return {
    errors,
    value: { title, start: v.start, end: v.end, travelers, budgetCents },
  };
}

function validateActivity(v, trip, { fromImport = false } = {}) {
  const errors = {};
  if (!Core.isIsoDate(v.date)) errors.date = t("err.date");
  else if (!trip || v.date < trip.start || v.date > trip.end)
    errors.date = t("err.outside");
  const time = String(v.time ?? "");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) errors.time = t("err.time");
  const duration = fromImport
    ? v.duration
    : /^\d+$/.test(String(v.duration ?? "").trim())
      ? Number(v.duration)
      : NaN;
  if (!Core.isInt(duration, 1, 1440)) errors.duration = t("err.duration");
  else if (!errors.time && toMin(time) + duration > 1440)
    errors.duration = t("err.midnight");
  const title = String(v.title ?? "").trim();
  if (title.length < 1 || title.length > 100) errors.title = t("err.title");
  const place = String(v.place ?? "").trim();
  if (place.length > 100) errors.place = t("err.place");
  if (!CATEGORIES.includes(v.category)) errors.category = t("err.category");
  const costCents = fromImport ? v.costCents : Core.parseEurosToCents(v.cost);
  if (!Number.isSafeInteger(costCents) || costCents < 0)
    errors.cost = t("err.money");
  return {
    errors,
    value: {
      date: v.date,
      time,
      duration,
      title,
      place,
      category: v.category,
      costCents,
    },
  };
}

function validateState(data) {
  if (!Core.isObj(data) || !Array.isArray(data.activities))
    throw Core.dataError("activities");
  let trip = null;
  if (data.trip !== null) {
    if (!Core.isObj(data.trip)) throw Core.dataError("trip");
    const r = validateTrip(data.trip, { fromImport: true });
    const bad = Object.keys(r.errors);
    if (bad.length) throw Core.dataError(`trip.${bad[0]}`);
    trip = r.value;
  }
  if (data.activities.length > 500) throw Core.dataError("activities");
  const ids = new Set();
  const activities = data.activities.map((a, i) => {
    if (
      !Core.isObj(a) ||
      typeof a.id !== "string" ||
      !/^[A-Za-z0-9_-]{1,20}$/.test(a.id) ||
      ids.has(a.id)
    )
      throw Core.dataError(`activities[${i}].id`);
    ids.add(a.id);
    const r = validateActivity(a, trip, { fromImport: true });
    const bad = Object.keys(r.errors);
    if (bad.length) throw Core.dataError(`activities[${i}].${bad[0]}`);
    return { id: a.id, ...r.value };
  });
  return { trip, activities };
}

function nextId(list) {
  const max = list.reduce((m, x) => Math.max(m, Number(x.id.slice(1)) || 0), 0);
  return `A${max + 1}`;
}

function commit(next) {
  state = next;
  dirty = true;
  render();
}

// ---------- Acciones ----------
async function saveTrip(form) {
  const { errors, value } = validateTrip(Core.formValues(form));
  if (!Core.showErrors(form, errors)) return;
  const outside = state.activities.filter(
    (a) => a.date < value.start || a.date > value.end,
  );
  if (outside.length) {
    const ok = await Core.confirmDialog(
      t("trip.confirmShrink", {
        n: outside.length,
        list: outside
          .map((a) => `${a.title} (${Core.fmtDate(a.date)})`)
          .join(", "),
      }),
      {
        danger: true,
      },
    );
    if (!ok) {
      render(); // vuelve a mostrar los datos guardados
      return;
    }
  }
  commit({
    trip: value,
    activities: state.activities.filter((a) => !outside.includes(a)),
  });
  Core.toast(t("trip.saved"));
}

function saveActivity(form) {
  const { errors, value } = validateActivity(Core.formValues(form), state.trip);
  if (!Core.showErrors(form, errors)) return;
  const id =
    ui.editActivity === "new" ? nextId(state.activities) : ui.editActivity;
  const activities =
    ui.editActivity === "new"
      ? [...state.activities, { id, ...value }]
      : state.activities.map((a) => (a.id === id ? { id, ...value } : a));
  ui.editActivity = null;
  commit({ ...state, activities });
  Core.toast(t("it.saved"));
}

async function deleteActivity(a) {
  const ok = await Core.confirmDialog(
    t("it.confirmDelete", { title: a.title, id: a.id }),
    { danger: true, okText: t("common.delete") },
  );
  if (!ok) return;
  if (ui.editActivity === a.id) ui.editActivity = null;
  commit({
    ...state,
    activities: state.activities.filter((x) => x.id !== a.id),
  });
  Core.toast(t("it.deleted"));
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

function field(id, name, label, input, hint) {
  input.id = id;
  input.name = name;
  return el(
    "div",
    { class: "field" },
    el("label", { for: id, text: label }),
    input,
    hint ? el("div", { class: "hint", text: hint }) : null,
  );
}

function summary() {
  const k = totals();
  const ov = overlaps();
  const overlapCount = [...ov.values()].filter((l) => l.length).length;
  return [
    el(
      "div",
      { class: "kpis" },
      kpi("days", t("k.days"), state.trip ? String(tripDays(state.trip)) : "—"),
      kpi("activities", t("k.activities"), String(state.activities.length)),
      kpi("budget", t("k.budget"), Core.eurCents(k.budget)),
      kpi("total", t("k.total"), Core.eurCents(k.total)),
      kpi(
        "remaining",
        t("k.remaining"),
        Core.eurCents(k.remaining),
        k.remaining < 0 ? "bad" : "ok",
      ),
      kpi("perPerson", t("k.perPerson"), Core.eurCents(k.perPerson)),
    ),
    k.remaining < 0
      ? el("p", {
          class: "notice bad",
          role: "alert",
          id: "over-budget",
          text: t("warn.over", { n: Core.eurCents(-k.remaining) }),
        })
      : null,
    overlapCount
      ? el("p", {
          class: "notice warn",
          id: "overlap-summary",
          text: t("warn.overlaps", { n: overlapCount }),
        })
      : null,
  ];
}

function renderOverview() {
  const body = clear($("overview-body"));
  const tr = state.trip || {
    title: "",
    start: "",
    end: "",
    travelers: 1,
    budgetCents: 0,
  };
  const form = el("form", {
    id: "trip-form",
    class: "card",
    novalidate: true,
    onsubmit: (e) => (e.preventDefault(), saveTrip(form)),
  });
  append(form, [
    el("h3", { text: t("trip.edit") }),
    el(
      "div",
      { class: "form-grid" },
      field(
        "tf-title",
        "title",
        t("trip.title"),
        el("input", { value: tr.title, maxlength: 100 }),
      ),
      field(
        "tf-start",
        "start",
        t("trip.start"),
        el("input", { type: "date", value: tr.start }),
      ),
      field(
        "tf-end",
        "end",
        t("trip.end"),
        el("input", { type: "date", value: tr.end }),
      ),
      field(
        "tf-travelers",
        "travelers",
        t("trip.travelers"),
        el("input", { inputmode: "numeric", value: String(tr.travelers) }),
      ),
      field(
        "tf-budget",
        "budget",
        t("trip.budget"),
        el("input", {
          inputmode: "decimal",
          value: Core.centsToInput(tr.budgetCents),
        }),
        t("trip.moneyHint"),
      ),
    ),
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "submit",
        class: "primary",
        id: "tf-save",
        text: t("common.save"),
      }),
    ),
  ]);
  append(body, [
    el("p", { class: "notice", text: t("trip.noBooking") }),
    state.trip
      ? summary()
      : el("p", { class: "card empty", text: t("trip.empty") }),
    form,
  ]);
  if (state.trip) {
    const k = totals();
    append(
      body,
      el(
        "div",
        { class: "card" },
        el("h3", { text: t("k.byCategory") }),
        el(
          "ul",
          null,
          CATEGORIES.map((c) =>
            el("li", {
              "data-cat": c,
              text: `${t(`cat.${c}`)}: ${Core.eurCents(k.byCat[c])}`,
            }),
          ),
        ),
      ),
    );
  }
}

function activityForm() {
  const a =
    ui.editActivity !== "new"
      ? state.activities.find((x) => x.id === ui.editActivity)
      : null;
  const v = a || {
    date: state.trip.start,
    time: "09:00",
    duration: 60,
    title: "",
    place: "",
    category: "activities",
    costCents: 0,
  };
  const days = tripDays(state.trip);
  const form = el("form", {
    id: "activity-form",
    class: "card",
    novalidate: true,
    onsubmit: (e) => (e.preventDefault(), saveActivity(form)),
  });
  append(form, [
    el("h3", { text: a ? t("it.formEdit", { id: a.id }) : t("it.formNew") }),
    el(
      "div",
      { class: "form-grid" },
      field(
        "af-date",
        "date",
        t("it.date"),
        el("input", {
          type: "date",
          value: v.date,
          min: state.trip.start,
          max: state.trip.end,
        }),
        `${Core.fmtDate(state.trip.start)} – ${Core.fmtDate(state.trip.end)} (${days})`,
      ),
      field(
        "af-time",
        "time",
        t("it.time"),
        el("input", {
          value: v.time,
          inputmode: "numeric",
          placeholder: "09:00",
          maxlength: 5,
        }),
      ),
      field(
        "af-duration",
        "duration",
        t("it.duration"),
        el("input", { inputmode: "numeric", value: String(v.duration) }),
      ),
      field(
        "af-title",
        "title",
        t("it.title"),
        el("input", { value: v.title, maxlength: 100 }),
      ),
      field(
        "af-place",
        "place",
        t("it.place"),
        el("input", { value: v.place, maxlength: 100 }),
      ),
      field(
        "af-category",
        "category",
        t("it.category"),
        el(
          "select",
          null,
          CATEGORIES.map((c) =>
            el("option", {
              value: c,
              selected: c === v.category,
              text: t(`cat.${c}`),
            }),
          ),
        ),
      ),
      field(
        "af-cost",
        "cost",
        t("it.cost"),
        el("input", {
          inputmode: "decimal",
          value: Core.centsToInput(v.costCents),
        }),
        t("trip.moneyHint"),
      ),
    ),
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "submit",
        class: "primary",
        id: "af-save",
        text: t("common.save"),
      }),
      el("button", {
        type: "button",
        text: t("common.cancel"),
        onclick: () => ((ui.editActivity = null), renderItinerary()),
      }),
    ),
  ]);
  return form;
}

function renderItinerary() {
  const body = clear($("itinerary-body"));
  if (!state.trip) {
    append(body, el("div", { class: "card empty", text: t("it.noTrip") }));
    return;
  }
  const ov = overlaps();
  append(body, [
    summary(),
    el(
      "div",
      { class: "toolbar" },
      el("button", {
        type: "button",
        class: "primary",
        id: "btn-add-activity",
        text: t("it.add"),
        onclick: () => (
          (ui.editActivity = "new"),
          renderItinerary(),
          $("af-date").focus()
        ),
      }),
    ),
    ui.editActivity ? activityForm() : null,
    el("p", { class: "muted", text: t("it.rules") }),
  ]);
  const start = Core.isoToDay(state.trip.start);
  for (let d = 0; d < tripDays(state.trip); d++) {
    const iso = Core.dayToIso(start + d);
    const list = state.activities
      .filter((a) => a.date === iso)
      .sort(
        (a, b) => toMin(a.time) - toMin(b.time) || a.id.localeCompare(b.id),
      );
    append(
      body,
      el(
        "div",
        { class: "card", "data-day": iso },
        el("h3", {
          text: t("it.dayTitle", {
            n: d + 1,
            date: Core.fmtDate(iso, {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            }),
          }),
        }),
        list.length
          ? el(
              "ul",
              { class: "stack", style: "list-style:none;padding:0;margin:0" },
              list.map((a) => {
                const ends = toMin(a.time) + a.duration;
                const endTxt = `${String(Math.floor(ends / 60)).padStart(2, "0")}:${String(ends % 60).padStart(2, "0")}`;
                const clashes = ov.get(a.id);
                return el(
                  "li",
                  {
                    "data-id": a.id,
                    style:
                      "border:1px solid var(--border);border-radius:8px;padding:8px 10px",
                  },
                  el(
                    "div",
                    {
                      style:
                        "display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;justify-content:space-between",
                    },
                    el("strong", { text: `${a.time}–${endTxt} · ${a.title}` }),
                    el("span", {
                      class: "badge",
                      text: t(`cat.${a.category}`),
                    }),
                    el("span", {
                      class: "num",
                      text: Core.eurCents(a.costCents),
                    }),
                  ),
                  a.place ? el("div", { class: "muted", text: a.place }) : null,
                  clashes.length
                    ? el("div", {
                        class: "badge warn",
                        "data-overlap": a.id,
                        text: t("it.overlapWith", {
                          list: clashes
                            .map(
                              (id) =>
                                state.activities.find((x) => x.id === id).title,
                            )
                            .join(", "),
                        }),
                      })
                    : null,
                  el(
                    "div",
                    { class: "row-actions", style: "margin-top:6px" },
                    el("button", {
                      type: "button",
                      class: "small",
                      "aria-label": `${t("common.edit")} ${a.title}`,
                      text: t("common.edit"),
                      onclick: () => (
                        (ui.editActivity = a.id),
                        renderItinerary(),
                        $("af-date").focus()
                      ),
                    }),
                    el("button", {
                      type: "button",
                      class: "small danger",
                      "aria-label": `${t("common.delete")} ${a.title}`,
                      text: t("common.delete"),
                      onclick: () => deleteActivity(a),
                    }),
                  ),
                );
              }),
            )
          : el("p", { class: "muted", text: t("it.emptyDay") }),
      ),
    );
  }
}

function renderBudget() {
  const body = clear($("budget-body"));
  if (!state.trip) {
    append(body, el("div", { class: "card empty", text: t("it.noTrip") }));
    return;
  }
  const k = totals();
  const max = Math.max(1, ...Object.values(k.byCat));
  append(body, [
    summary(),
    el(
      "div",
      { class: "card", style: "margin-top:16px" },
      el("h3", { text: t("b.table") }),
      el(
        "div",
        { class: "bars", "aria-hidden": "true" },
        CATEGORIES.map((c) =>
          el(
            "div",
            { class: "bar-row" },
            el("span", { text: t(`cat.${c}`) }),
            el(
              "div",
              { class: "bar-track" },
              el("div", {
                class: "bar-fill",
                style: `width:${(k.byCat[c] / max) * 100}%`,
              }),
            ),
            el("span", { text: Core.eurCents(k.byCat[c]) }),
          ),
        ),
      ),
      el(
        "div",
        { class: "table-wrap", style: "margin-top:12px" },
        el(
          "table",
          { id: "budget-table" },
          el(
            "thead",
            null,
            el(
              "tr",
              null,
              el("th", { scope: "col", text: t("col.category") }),
              el("th", { scope: "col", class: "num", text: t("col.amount") }),
              el("th", { scope: "col", class: "num", text: t("b.share") }),
            ),
          ),
          el(
            "tbody",
            null,
            CATEGORIES.map((c) =>
              el(
                "tr",
                { "data-cat": c },
                el("th", { scope: "row", text: t(`cat.${c}`) }),
                el("td", { class: "num", text: Core.eurCents(k.byCat[c]) }),
                el("td", {
                  class: "num",
                  text: k.total
                    ? Core.pct((k.byCat[c] / k.total) * 100, 1)
                    : "—",
                }),
              ),
            ),
            el(
              "tr",
              null,
              el("th", { scope: "row", text: t("k.total") }),
              el("td", { class: "num", text: Core.eurCents(k.total) }),
              el("td", {
                class: "num",
                text: k.total ? Core.pct(100, 1) : "—",
              }),
            ),
          ),
        ),
      ),
    ),
    el("p", { class: "muted", text: t("b.formulas") }),
  ]);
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
    ui.editActivity = null;
    render();
  },
  loadSample: () => {
    state = sampleState();
    dirty = false;
    ui.editActivity = null;
    render();
  },
  reset: () => {
    state = emptyState();
    dirty = false;
    ui.editActivity = null;
    render();
  },
};

function render() {
  renderOverview();
  renderItinerary();
  renderBudget();
  Core.settingsBlock($("settings-body"), settingsApp);
}

Core.init({ strings: STRINGS, render });
Core.setupTabs();
