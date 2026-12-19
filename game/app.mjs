import { bank, topics } from "./bank.mjs";
import {
  lookup,
  shuffle,
  correct,
  summary,
  results,
  mastery,
  deck,
} from "./engine.mjs";
import { figure, fmt } from "./view.mjs";
const $ = (s) => document.querySelector(s),
  app = $("#app"),
  dialog = $("dialog");
const key = "math-isles-v1";
let state = JSON.parse(localStorage.getItem(key)) || {
  xp: 0,
  best: 0,
  stars: [],
  record: {},
  recent: topics.map(() => []),
  history: [],
  proofs: [],
  muted: false,
};
let run = state.run,
  playing = !!run,
  context;
const modes = {
  stage: "מסע הלמידה",
  quick: "אימון מהיר",
  boss: "אתגר הבוס",
  exam: "סימולציית מבחן",
  fix: "תיקון טעויות",
  goal: "מבחן השליטה",
  all: "כל השאלות",
  topic: "אימון ממוקד",
};
const levels = ["בסיס", "מתקדמים", "אתגר"];
const img = (i, cls = "") => `<img alt="" class="${cls}" src="icon${i}.webp">`;
const button = (act, label, cls = "", extra = "") =>
  `<button class="${cls}" data-act="${act}" ${extra}>${label}</button>`;
const bar = (p) => `<div class="bar"><div style="width:${p}%"></div></div>`;
const unlocked = (i) => !i || state.stars[i - 1];
const starCount = (i) =>
  state.stars.slice(i * 3, i * 3 + 3).reduce((sum, v) => sum + (v || 0), 0);
const misses = () => Object.values(state.record).filter((r) => !r.ok).length;
const ready = () =>
  Math.round(topics.reduce((total, _, i) => total + mastery(state, i), 0) / 4);
function save() {
  state.run = run;
  localStorage.setItem(key, JSON.stringify(state));
}
function tone(notes) {
  if (state.muted || !window.AudioContext) return;
  context ??= new AudioContext();
  context.resume();
  notes.forEach((frequency, i) => {
    let oscillator = context.createOscillator(),
      gain = context.createGain(),
      time = context.currentTime + i * 0.095;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.07, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.34);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(time);
    oscillator.stop(time + 0.35);
  });
}
function celebrate() {
  tone([523, 659, 784, 1046]);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < 38; i++) {
    let bit = document.createElement("i");
    bit.style.cssText =
      "left:" +
      Math.random() * 100 +
      "%;background:" +
      ["#ffdb62", "#3efbd6", "#fb759b"][i % 3] +
      ";animation-delay:" +
      Math.random() * 0.4 +
      "s";
    document.body.append(bit);
    setTimeout(() => bit.remove(), 1900);
  }
}
const speaker = () =>
  button(
    "sound",
    `<svg viewBox="0 0 24 24" width="25" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4 5 9H2v6h3l6 5Z"/><path d="${state.muted ? "M16 9l6 6m0-6-6 6" : "M15 8q4 4 0 8m3-12q8 8 0 16"}"/></svg>`,
    "round",
    'aria-label="' + (state.muted ? "הפעלת צליל" : "השתקה") + '"',
  );
function header() {
  return `<header>${button("stats", img(0, "fox") + "<div>רמה " + (1 + Math.floor(state.xp / 200)) + '<small dir="ltr">' + (state.xp % 200) + " / 200 XP</small>" + bar((state.xp % 200) / 2) + "</div>", "user")}
<div class="tools">${speaker()}${button("stats", img(1) + "<span>הישגים</span>", "pill", 'aria-label="הישגים"')}${button("goal", img(7) + "מבחן השליטה <bdi>" + state.proofs.length + "/2</bdi>", "goal")}</div></header>`;
}
function home() {
  playing = false;
  let active = state.stars.findIndex((v) => !v);
  if (active < 0) active = state.stars.length;
  active = Math.min(3, Math.floor(active / 3));
  app.innerHTML =
    header() +
    `<main class="map">
<div class="title"><h1>יהלי במבחן האיים</h1><div>✦　 מסע הלמידה　 ✦</div></div>
${run ? button("resume", "המשך המשחק • " + modes[run.mode] + " " + (run.index + 1) + "/" + run.ids.length, "primary resume") : ""}
<section class="world">
<svg class="path" viewBox="0 0 1000 350" preserveAspectRatio="none"><path d="M875 205 Q750 225 625 110 T375 195 Q250 248 125 110" /></svg>
${topics
  .map((topic, i) =>
    button(
      "island:" + i,
      `<img class="land" src="island${i}.webp" alt="">${!unlocked(3 * i) ? img(8, "lock") : ""}
<div class="tag">${topic}<div class="stars">${[0, 1, 2].map((j) => img(2, (state.stars[3 * i + j] || 0) > 0 ? "" : "empty")).join("")}</div></div>${active === i ? "<strong>" + (state.stars.length ? "להמשך" : "מתחילים") + "　◀</strong>" : ""}`,
      "island island" + i + (i === active ? " active" : ""),
    ),
  )
  .join("")}
</section>
<nav>${["quick", "boss", "exam", "fix"].map((mode, i) => button(mode, img(i + 3) + modes[mode] + (i === 3 && misses() ? " (" + misses() + ")" : ""), "mode m" + i)).join("")}</nav>
<footer>${button("all", "תרגול כל המאגר · " + bank.length + " שאלות")} ${button("stats", "מוכנות משוערת · " + ready() + "%")}</footer></main>`;
  window.scrollTo(0, 0);
}
function modal(title, body, icon = 7) {
  dialog.innerHTML =
    button("close", "×", "close", 'aria-label="סגירה"') +
    img(icon, "emblem") +
    "<h2>" +
    title +
    "</h2>" +
    body;
  dialog.showModal();
  dialog.scrollTop = 0;
}
const startButton = (mode, text = "יוצאים לדרך", arg = "") =>
  button("start:" + mode + ":" + arg, text, "primary");
function island(i) {
  let list = levels
    .map((name, j) => {
      let id = 3 * i + j,
        earned = state.stars[id] || 0;
      return button(
        "start:stage:" + id,
        name +
          "　" +
          (unlocked(id) ? "★".repeat(earned) + "☆".repeat(3 - earned) : img(8)),
        "row",
        unlocked(id) ? "" : "disabled",
      );
    })
    .join("");
  modal(
    topics[i],
    bar(mastery(state, i)) +
      "<p>" +
      mastery(state, i) +
      "% שליטה • 5 שאלות בכל שלב</p>" +
      list +
      "<p>★ " +
      starCount(i) +
      " מתוך 9 כוכבים</p><p>עונים נכון בניסיון הראשון על 3 שאלות כדי לפתוח את השלב הבא. כל תשובה נוספת מזכה בעוד כוכב.</p>" +
      startButton("topic", "אימון חופשי בנושא", i),
  );
}
function setup(mode) {
  let body = {
    quick:
      "חמש שאלות מכל האיים. רמת הקושי מתעדכנת לפי התשובות האחרונות בכל נושא.",
    boss: "שמונה שאלות אתגר, שתיים מכל אי. שש פגיעות בניסיון הראשון יכריעו את שומר האיים!",
    all: "כל 180 השאלות בסדר אקראי. אפשר לצאת למפה ולהמשיך מאותה נקודה.",
    fix: misses()
      ? "נחזור על כל השאלות שדורשות תיקון. תשובה נכונה בניסיון הראשון מוציאה שאלה מהרשימה."
      : "עדיין אין שאלות לתיקון. אפשר להתחיל באימון קצר כדי לגלות מה כדאי לחזק.",
    exam: "התשובות וההסברים ייחשפו רק בהגשה. הזמן ממשיך לרוץ גם מחוץ למשחק.",
    goal: "כדי לזכות בתעודת שליטה צריך לעבור שני סבבים שונים. בכל סבב 16 שאלות ברמה מתקדמת ובדרגת אתגר, 35 דקות וללא רמזים. צריך לפחות 85 בציון הכולל ולפחות 3 מתוך 4 בכל נושא. הזמן ממשיך לרוץ גם מחוץ למשחק.",
  }[mode];
  let extra =
    mode === "exam"
      ? '<label>מספר שאלות<select id="count"><option>8</option><option>12</option><option selected>20</option><option>32</option></select></label><label>זמן בדקות<select id="minutes"><option>15</option><option>30</option><option>45</option><option selected>90</option></select></label>'
      : "";
  let action =
    run?.mode === mode
      ? button("resume", "המשך המשחק", "primary")
      : startButton(mode);
  if (mode === "fix" && !misses()) action = startButton("quick", "לאימון מהיר");
  if (mode === "goal") {
    extra +=
      "<h3>סבבים שעברת • " +
      state.proofs.length +
      " מתוך 2</h3>" +
      state.proofs.map(reportRow).join("");
    if (state.proofs.length === 2)
      action = button("certificate", "לתעודת השליטה", "primary");
  }
  modal(
    modes[mode],
    "<p>" + body + "</p>" + extra + action,
    { quick: 3, boss: 4, exam: 5, fix: 6 }[mode],
  );
}
let pending;
function begin(mode, arg, count, minutes) {
  if (run?.mode === mode && arg === run.arg) {
    dialog.close();
    playing = true;
    question();
    return;
  }
  if (run) {
    pending = [mode, arg, count, minutes];
    modal(
      "כבר התחלת משחק",
      "<p>פתיחת משחק חדש תסיים את המשחק הקודם. התשובות שכבר נתת במבחן שטרם הוגש לא יישמרו.</p>" +
        button("resume", "להמשך המשחק הקודם", "primary") +
        button("replace", "להתחיל מחדש"),
    );
    return;
  }
  let ids = deck(state, mode, count, arg);
  run = {
    ids,
    mode,
    arg,
    index: 0,
    rows: [],
    combo: 0,
    xp: 0,
    deadline: minutes ? Date.now() + minutes * 60000 : 0,
    started: Date.now(),
  };
  dialog.close();
  playing = true;
  prepare();
}
function prepare() {
  run.options = shuffle(lookup[run.ids[run.index]].options);
  run.picks = [];
  run.failed = false;
  run.feedback = false;
  run.hint = false;
  save();
  question();
  scrollTo(0, 0);
}
const readable = (q, values) =>
  values
    .map((v, i) => (q.labels[i] ? q.labels[i] + " ← " : "") + fmt(v))
    .join("　•　") || "ללא תשובה";
const sequence = (q) => ["match", "order"].includes(q.type);
function question() {
  let { mode, ids, index, picks, options, feedback, failed, deadline, combo } =
    run;
  let q = lookup[ids[index]],
    multi = q.type === "multi",
    seq = sequence(q),
    spot = q.type === "spot";
  let ok = correct(q, picks);
  let instruction = multi
    ? "בחרו את כל התשובות הנכונות"
    : seq
      ? "גררו למקום או הקישו לפי הסדר. הקשה על בחירה מבטלת אותה."
      : "";
  let slots = seq
    ? '<div class="slots">' +
      q.answer
        .map(
          (_, i) =>
            '<div data-slot="' +
            i +
            '">' +
            (q.labels[i] || i + 1) +
            "<br>" +
            (picks[i] ? fmt(picks[i]) : "…") +
            "</div>",
        )
        .join("") +
      "</div>"
    : "";
  let choices = spot
    ? ""
    : '<div class="choices">' +
      options
        .map(
          (v, i) =>
            '<button data-index="' +
            i +
            '" draggable="' +
            seq +
            '" aria-pressed="' +
            picks.includes(v) +
            '" ' +
            (feedback ? "disabled" : "") +
            ">" +
            fmt(v) +
            "</button>",
        )
        .join("") +
      "</div>";
  let status = "";
  if (feedback)
    status =
      `<section class="feedback ${failed ? "miss" : ""}" role="status"><b>${failed ? (ok ? "תיקנת בהצלחה" : "התשובה הנכונה") : "כל הכבוד! +" + run.rows.at(-1).xp + " XP"}</b><div>${readable(q, q.answer)}</div>${fmt(q.explanation)}<small>${q.source}</small></section>` +
      button(
        "next",
        index === ids.length - 1 ? "לתוצאות" : "לשאלה הבאה",
        "primary",
      );
  else {
    if (failed || run.hint)
      status =
        '<p class="hint" role="status">' +
        (failed ? "כמעט! נסו שוב. " : "") +
        fmt(q.hint) +
        "</p>";
    status +=
      '<div class="actions">' +
      (!deadline && !run.hint && !failed ? button("hint", "רמז") : "") +
      button(
        "check",
        deadline
          ? index === ids.length - 1
            ? "הגשת המבחן"
            : "לשאלה הבאה"
          : "בדיקה",
        "primary",
        picks.length && (!seq || picks.length === q.answer.length)
          ? ""
          : "disabled",
      ) +
      "</div>";
  }
  let boss = mode === "boss";
  app.innerHTML = `<header>${button("home", "→ למפה")} <b>${modes[mode]}</b> ${speaker()}</header>
<main class="panel ${boss ? "battle" : ""}">${boss ? img(4, "emblem") + "<b>כוח השומר</b>" + bar((Math.max(0, 6 - summary(run.rows).hits) * 100) / 6) : ""}
<div class="line"><span>שאלה ${index + 1} מתוך ${ids.length}</span>${deadline ? '<bdi id="clock"></bdi>' : "<span>רצף " + combo + "　•　" + run.xp + " XP</span>"}</div>${bar(((index + Number(feedback)) * 100) / ids.length)}
<p>${topics[q.topic]}　•　${levels[q.difficulty - 1]}</p>
<h2>${fmt(q.prompt)}</h2>${figure(q.figure, spot)}${instruction ? "<p>" + instruction + "</p>" : ""}${slots + choices + status}</main>`;
  document.querySelectorAll("[data-pick]").forEach((el) => {
    el.disabled = feedback;
    el.setAttribute("aria-pressed", picks.includes(el.dataset.pick));
  });
  tick();
}
function pick(value, slot) {
  if (run.feedback) return;
  let q = lookup[run.ids[run.index]],
    list = run.picks;
  if (sequence(q) && slot != null) {
    if (list.includes(value)) list.splice(list.indexOf(value), 1);
    list.splice(slot, 0, value);
  } else if (sequence(q) || q.type === "multi") {
    if (list.includes(value)) list.splice(list.indexOf(value), 1);
    else list.push(value);
  } else run.picks = [value];
  save();
  question();
}
function record(row) {
  let q = lookup[row.id],
    recent = state.recent[q.topic];
  recent.push(row.ok);
  if (recent.length > 5) recent.shift();
  state.record[row.id] = { ok: row.ok };
  run.combo = row.ok ? run.combo + 1 : 0;
  state.best = Math.max(state.best, run.combo);
  row.xp = row.ok ? q.difficulty * 10 + Math.min(5, run.combo - 1) * 2 : 0;
  state.xp += row.xp;
  run.xp += row.xp;
}
function check() {
  if (run.deadline && Date.now() >= run.deadline) return finish();
  let id = run.ids[run.index],
    ok = correct(lookup[id], run.picks);
  if (!run.deadline && !ok && !run.failed) {
    run.first = run.picks;
    run.picks = [];
    run.failed = true;
    tone([270, 190]);
    save();
    question();
    return;
  }
  let row = {
    id,
    ok: ok && !run.failed,
    picks: run.failed ? run.first : run.picks,
  };
  run.rows.push(row);
  if (run.deadline) return next();
  record(row);
  run.feedback = true;
  if (ok) celebrate();
  else tone([225, 180]);
  save();
  question();
}
function next() {
  if (++run.index === run.ids.length) return finish();
  prepare();
}
function finish() {
  if (run.deadline) {
    while (run.rows.length < run.ids.length)
      run.rows.push({ id: run.ids[run.rows.length], ok: false, picks: [] });
    run.rows.forEach(record);
  }
  let { mode, rows, arg, xp } = run;
  let result = { mode, rows, xp, date: Date.now(), ...results(rows) };
  if (mode === "stage") {
    result.stars = Math.max(0, result.hits - 2);
    state.stars[arg] = Math.max(state.stars[arg] || 0, result.stars);
  }
  if (mode === "goal" && result.pass && state.proofs.length < 2)
    state.proofs.push(result);
  state.history.push(result);
  run = null;
  playing = false;
  save();
  dialog.close();
  showResult(result);
  if (result.grade >= 75) celebrate();
}
function tick() {
  if (!run?.deadline) return;
  let left = Math.ceil((run.deadline - Date.now()) / 1000);
  if (left <= 0) return finish();
  if ($("#clock"))
    $("#clock").textContent =
      Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
}
setInterval(tick, 500);

function reportRow(r) {
  return (
    "<article><b>" +
    new Date(r.date).toLocaleString("he-IL") +
    "　•　" +
    r.grade +
    "/100</b>" +
    r.parts
      .map(
        (p, i) =>
          "<div>" + topics[i] + "　<bdi>" + p.hits + "/" + p.n + "</bdi></div>",
      )
      .join("") +
    "</article>"
  );
}
function certificate() {
  modal(
    "תעודת שליטה במתמטיקה • יהלי",
    "<h3>כיתה ז׳ • שני סבבים בהצלחה</h3><p>32 שאלות שונות, ללא רמזים, עד 35 דקות לסבב</p>" +
      state.proofs.map(reportRow).join("") +
      "<p>הישג במשחק לפי התוצאות שנשמרו במכשיר. הציון בבית הספר עשוי להיות שונה.</p>" +
      button("share", "שיתוף התעודה", "primary") +
      button("print", "הדפסה ושמירה כקובץ"),
    1,
  );
}
async function share() {
  let text =
    dialog.querySelector("h2").textContent +
    "\nכיתה ז׳ • שני סבבים ללא רמזים\n" +
    Array.from(dialog.querySelectorAll("article"), (a) => a.innerText).join(
      "\n\n",
    );
  try {
    if (navigator.share) return await navigator.share({ text });
    await navigator.clipboard.writeText(text);
    $('[data-act="share"]').textContent = "התוצאות הועתקו";
  } catch (error) {
    if (error.name !== "AbortError") window.print();
  }
}
function history() {
  return (
    "<h3>המשחקים האחרונים</h3>" +
    state.history
      .slice(-5)
      .reverse()
      .map((r, i) =>
        button(
          "result:" + (state.history.length - i - 1),
          modes[r.mode] +
            " • " +
            new Date(r.date).toLocaleDateString("he-IL") +
            "　" +
            r.grade +
            "/100",
          "row",
        ),
      )
      .join("") +
    '<h3>ציוני הדמיות מבחן</h3><div dir="ltr">' +
    (state.history
      .filter((r) => r.mode === "exam")
      .map((r) => r.grade)
      .join(" → ") || "טרם הושלמה הדמיה") +
    "</div>"
  );
}
function progress() {
  return (
    "<h3>מוכנות משוערת • " +
    ready() +
    "%</h3>" +
    bar(ready()) +
    "<p>זהו מדד לתרגול, לא תחזית לציון. כל שאלה שנפתרה נכון בניסיון הראשון בפעם האחרונה נספרת לפי דרגת הקושי שלה, מתוך כל המאגר.</p>"
  );
}
function stats() {
  let badges = [
    ["צעד ראשון", state.history.length],
    ["רצף של חמש", state.best >= 5],
    [
      "ניצחון על השומר",
      state.history.some((r) => r.mode === "boss" && r.hits >= 6),
    ],
    ["כל האיים", state.stars[11]],
    ["שליטה במתמטיקה", state.proofs.length === 2],
  ];
  modal(
    "ההישגים שלי",
    "<h3>" +
      state.xp +
      " XP • שיא רצף " +
      state.best +
      "</h3>" +
      badges
        .map(
          ([name, earned]) =>
            '<span class="badge">' + img(earned ? 2 : 8) + name + "</span>",
        )
        .join("") +
      progress() +
      topics
        .map((name, i) =>
          button(
            "start:topic:" + i,
            name + "　" + mastery(state, i) + "%" + bar(mastery(state, i)),
            "row",
          ),
        )
        .join("") +
      button("goal", "מבחן השליטה", "primary") +
      history(),
    1,
  );
}
function showResult(r) {
  let ranked = r.parts
    .map((p, i) => ({ ...p, i }))
    .filter((p) => p.n)
    .sort((a, b) => a.grade - b.grade);
  let weak = ranked[0].i;
  let title =
    r.mode === "goal"
      ? r.pass
        ? "עברת את הסבב!"
        : "כדאי לנסות שוב"
      : r.mode === "boss"
        ? r.hits >= 6
          ? "ניצחון על השומר!"
          : "השומר עדיין עומד"
        : modes[r.mode];
  let detail = r.rows
    .map((row) => {
      let q = lookup[row.id];
      return (
        "<details><summary>" +
        (row.ok ? "✓" : "✗") +
        "　" +
        fmt(q.prompt) +
        "</summary>" +
        figure(q.figure) +
        "<p>התשובה שלך בפעם הראשונה</p>" +
        readable(q, row.picks) +
        "<p>פתרון</p>" +
        readable(q, q.answer) +
        "<p>" +
        fmt(q.explanation) +
        "</p><small>" +
        q.source +
        "</small></details>"
      );
    })
    .join("");
  app.innerHTML =
    header() +
    '<main class="panel">' +
    button("home", "→ למפה") +
    "<h2>" +
    title +
    '</h2><div class="grade">' +
    r.grade +
    "<small>מתוך 100</small></div><h3>" +
    r.hits +
    " נכונות • " +
    (r.n - r.hits) +
    " שגויות או חסרות • " +
    r.xp +
    " XP</h3>" +
    (r.mode === "stage"
      ? "<h2>" +
        ("★".repeat(r.stars) || "דרושות 3 תשובות נכונות לפתיחת השלב הבא") +
        "</h2>"
      : "") +
    ranked
      .map(
        (p) =>
          '<div class="line">' +
          topics[p.i] +
          "<bdi>" +
          p.hits +
          "/" +
          p.n +
          "</bdi></div>" +
          bar(p.grade),
      )
      .join("") +
    (ranked.length > 1 && ranked.at(-1).grade !== ranked[0].grade
      ? "<p>הכי חזק אצלך • " +
        topics[ranked.at(-1).i] +
        "<br>כדאי לחזק • " +
        topics[weak] +
        "</p>"
      : "") +
    (r.mode === "goal" || state.proofs.length === 2
      ? button("goal", "מבחן השליטה • " + state.proofs.length + "/2", "primary")
      : "") +
    (misses()
      ? button("fix", "מומלץ לתקן טעויות", "primary")
      : startButton("topic", "אימון נוסף • " + topics[weak], weak)) +
    progress() +
    "<h3>בדיקת התשובות</h3>" +
    detail +
    history() +
    "</main>";
  scrollTo(0, 0);
}
document.addEventListener("click", (event) => {
  let el = event.target.closest("button");
  if (!el || el.disabled) return;
  let focus = event.detail === 0;
  if (el.dataset.index != null || el.dataset.pick) {
    if (run.deadline && Date.now() >= run.deadline) return finish();
    let value = el.dataset.pick || run.options[el.dataset.index];
    pick(value);
    if (focus)
      document.querySelectorAll("[data-index],[data-pick]").forEach((b) => {
        if (b.dataset.pick === value || run?.options[b.dataset.index] === value)
          b.focus();
      });
    return;
  }
  let [act, a, b] = el.dataset.act.split(":");
  if (act !== "sound") tone([410]);
  switch (act) {
    case "sound":
      state.muted = !state.muted;
      save();
      el.outerHTML = speaker();
      if (!state.muted) tone([660]);
      break;
    case "close":
      dialog.close();
      break;
    case "home":
      home();
      break;
    case "resume":
      dialog.close();
      playing = true;
      question();
      break;
    case "stats":
      stats();
      break;
    case "island":
      island(+a);
      break;
    case "result":
      dialog.close();
      showResult(state.history[+a]);
      break;
    case "start":
      begin(
        a,
        Number(b),
        Number($("#count")?.value) || { boss: 8, goal: 16 }[a] || 5,
        a === "goal" ? 35 : a === "exam" ? Number($("#minutes").value) : 0,
      );
      break;
    case "replace":
      run = null;
      begin(...pending);
      break;
    case "hint":
      run.hint = true;
      save();
      question();
      break;
    case "next":
      next();
      break;
    case "check":
      check();
      break;
    case "certificate":
      certificate();
      break;
    case "print":
      window.print();
      break;
    case "share":
      share();
      break;
    default:
      setup(act);
  }
  if (focus && playing && !dialog.open)
    ($(".primary:not(:disabled)") || $("[data-index],[data-pick]"))?.focus();
});
document.addEventListener("dragstart", (e) => {
  if (e.target.dataset.index)
    e.dataTransfer.setData("text/plain", e.target.dataset.index);
});
document.addEventListener("dragover", (e) => {
  if (e.target.closest("[data-slot]")) e.preventDefault();
});
document.addEventListener("drop", (e) => {
  let slot = e.target.closest("[data-slot]"),
    index = e.dataTransfer.getData("text/plain");
  if (slot && /^\d$/.test(index) && run.options[index]) {
    e.preventDefault();
    pick(run.options[index], +slot.dataset.slot);
  }
});
if (run) question();
else home();
