import assert from "node:assert/strict";
import { bank, topics } from "./game/bank.mjs";
import {
  lookup,
  correct,
  results,
  deck,
  target,
  mastery,
} from "./game/engine.mjs";
import { fmt, figure } from "./game/view.mjs";
assert.equal(Object.keys(lookup).length, bank.length);
assert.ok(bank.length >= 150 && bank.length <= 250);
const state = { record: {}, recent: topics.map(() => []), proofs: [] };
for (let q of bank) {
  assert.ok(q.prompt && q.explanation && q.source && q.hint);
  assert.equal(q.options.length, new Set(q.options).size);
  assert.ok(q.answer.every((v) => q.options.includes(v)));
  assert.ok(correct(q, q.answer));
  assert.ok(!correct(q, []));
  for (let v of q.options)
    assert.equal(correct(q, [v]), q.answer.length === 1 && v === q.answer[0]);
  assert.doesNotMatch(
    [
      fmt(q.prompt),
      figure(q.figure),
      ...q.options.map(fmt),
      fmt(q.explanation),
    ].join(" "),
    /undefined|NaN|#[^a-f0-9]/i,
    q.id,
  );
  if (q.type === "match") assert.equal(q.labels.length, q.answer.length);
  if (q.type === "order" || q.type === "match")
    assert.ok(!correct(q, q.answer.toReversed()));
  if (q.type === "multi") assert.ok(correct(q, q.answer.toReversed()));
}
for (let i = 0; i < 12; i++) {
  let ids = deck(state, "stage", 5, i);
  assert.equal(new Set(ids).size, 5);
  assert.ok(
    ids.every(
      (id) =>
        lookup[id].topic === Math.floor(i / 3) &&
        lookup[id].difficulty === (i % 3) + 1,
    ),
  );
}
assert.equal(target(state, 0), 1);
state.recent[0] = [true, true, false];
assert.equal(target(state, 0), 2);
state.recent[0] = [true, true, true, true];
assert.equal(target(state, 0), 3);
assert.equal(mastery(state, 0), 0);
for (let q of bank) state.record[q.id] = { ok: true };
topics.forEach((_, i) => assert.equal(mastery(state, i), 100));
assert.equal(deck(state, "fix").length, 0);
assert.equal(new Set(deck(state, "all")).size, bank.length);
assert.notDeepEqual(deck(state, "all"), deck(state, "all"));
for (let iteration = 0; iteration < 100; iteration++) {
  state.proofs = [];
  let families = new Set();
  for (let round = 0; round < 2; round++) {
    let rows = deck(state, "goal", 16).map((id) => ({ id, ok: true }));
    assert.equal(rows.length, 16);
    for (let row of rows) families.add(lookup[row.id].family);
    for (let i = 0; i < 4; i++)
      assert.deepEqual(
        rows
          .map((r) => lookup[r.id])
          .filter((q) => q.topic === i)
          .map((q) => q.difficulty)
          .sort(),
        [2, 2, 3, 3],
      );
    assert.ok(results(rows).pass);
    let missed = rows.map((r) => ({ ...r }));
    missed[0].ok = false;
    missed.find(
      (r, i) => i && lookup[r.id].topic === lookup[missed[0].id].topic,
    ).ok = false;
    assert.equal(results(missed).grade, 88);
    assert.equal(results(missed).pass, false);
    state.proofs.push({ rows });
  }
  assert.equal(families.size, 32);
}
console.log(
  bank.length,
  "questions checked, all stages and mastery rules passed",
);
