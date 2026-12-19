import { bank, topics } from "./bank.mjs";
export const lookup = Object.fromEntries(bank.map((q) => [q.id, q]));
export function shuffle(array) {
  let copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function correct(q, picks) {
  return (
    picks.length === q.answer.length &&
    q.answer.every((a, i) =>
      q.type === "multi" ? picks.includes(a) : picks[i] === a,
    )
  );
}
export function summary(rows) {
  const hits = rows.filter((r) => r.ok).length;
  return {
    hits,
    n: rows.length,
    grade: rows.length ? Math.round((100 * hits) / rows.length) : 0,
  };
}
export function results(rows) {
  let total = summary(rows),
    parts = topics.map((_, i) =>
      summary(rows.filter((r) => lookup[r.id].topic === i)),
    );
  return {
    ...total,
    parts,
    pass:
      total.n === 16 &&
      total.grade >= 85 &&
      parts.every((p) => p.n === 4 && p.hits >= 3),
  };
}
export function mastery(state, topic) {
  let pool = bank.filter((q) => q.topic === topic);
  return Math.round(
    (100 *
      pool.reduce(
        (sum, q) => sum + (state.record[q.id]?.ok ? q.difficulty : 0),
        0,
      )) /
      pool.reduce((sum, q) => sum + q.difficulty, 0),
  );
}
export function target(state, t) {
  let recent = state.recent[t];
  return recent.length < 3
    ? 1
    : recent.filter(Boolean).length >= 4
      ? 3
      : recent.slice(-3).filter(Boolean).length >= 2
        ? 2
        : 1;
}
export function deck(state, mode, count, stage) {
  let filter = (q) => true;
  if (mode === "stage")
    filter = (q) =>
      q.topic === Math.floor(stage / 3) && q.difficulty === (stage % 3) + 1;
  if (mode === "topic") filter = (q) => q.topic === stage;
  if (mode === "boss") filter = (q) => q.difficulty === 3;
  if (mode === "fix") filter = (q) => state.record[q.id]?.ok === false;
  if (mode === "goal")
    filter = (q) =>
      !state.proofs.some((r) =>
        r.rows.some((row) => lookup[row.id].family === q.family),
      );
  let pool = shuffle(bank.filter(filter));
  if (mode === "all" || mode === "fix") return pool.map((q) => q.id);
  const order = shuffle([0, 1, 2, 3]);
  let chosen = [];
  for (let j = 0; j < count; j++) {
    let t =
      mode === "stage"
        ? Math.floor(stage / 3)
        : mode === "topic"
          ? stage
          : order[j % 4];
    let difficulty =
      mode === "goal"
        ? [2, 3, 2, 3][Math.floor(j / 4)]
        : mode === "exam"
          ? 1 + ((Math.floor(j / 4) + t) % 3)
          : target(state, t);
    const weight = (q) => {
      let record = state.record[q.id];
      return (
        (mode === "stage" || mode === "boss"
          ? 0
          : Math.abs(q.difficulty - difficulty) * 4) +
        (record?.ok ? 2 : record ? 0 : 1)
      );
    };
    let pick = pool
      .filter((q) => q.topic === t)
      .sort((a, b) => weight(a) - weight(b))[0];
    if (pick) {
      chosen.push(pick.id);
      pool = pool.filter(
        (q) => q !== pick && (mode !== "goal" || q.family !== pick.family),
      );
    }
  }
  return ["goal", "exam"].includes(mode) ? shuffle(chosen) : chosen;
}
