// Verifies the calculator in index.html against reference values.
//   node verify/verify.js
// 1. Example patient against the published-code output (R xgboost): 0.0710811 / 0.1899453
// 2. Embedded model equals model/*.json (same trees, thresholds, leaf values, base score)
// 3. 500 inputs against the official xgboost library (verify/reference_cases.json)
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const code = html.split("//==CALC START==")[1].split("//==CALC END==")[0];
const ctx = {}; vm.createContext(ctx);
vm.runInContext(code + "\nthis.API = { karma, xgbPredict, MODELS, LIMITS };", ctx);
const { karma, MODELS } = ctx.API;
let fail = 0;
const ok = (cond, msg) => { console.log((cond ? "PASS " : "FAIL ") + msg); if (!cond) fail++; };

// 1
const ex = karma([78, 1, 56, 11.6, 10.3, 67.9, 0]);
console.log("example: 3-month =", ex.m3, " 3-year =", ex.y3);
ok(ex.m3.toFixed(6) === "0.071081" && ex.y3.toFixed(6) === "0.189945",
   "example matches R output 0.0710811 / 0.1899453 to 6 decimals");

// 2
for (const [k, file] of [["M3", "karma_3m.json"], ["Y3", "karma_3y.json"]]) {
  const L = JSON.parse(fs.readFileSync(path.join(ROOT, "model", file), "utf8")).learner;
  const trees = L.gradient_booster.model.trees, m = MODELS[k];
  const bs = Math.fround(Number(L.learner_model_param.base_score));
  let same = trees.length === m.trees.length && Math.fround(m.base_score) === bs &&
             Math.abs(m.base_margin - Math.log(m.base_score / (1 - m.base_score))) < 1e-15;
  trees.forEach((t, i) => {
    const e = m.trees[i];
    same = same && JSON.stringify(t.left_children) === JSON.stringify(e.l) &&
      JSON.stringify(t.right_children) === JSON.stringify(e.r) &&
      JSON.stringify(t.split_indices) === JSON.stringify(e.f) &&
      JSON.stringify(t.default_left.map(Number)) === JSON.stringify(e.d.map(Number)) &&
      t.split_conditions.every((c, j) => Math.fround(c) === e.c[j]);
  });
  ok(same, `embedded ${k} model identical to model/${file} (${trees.length} trees)`);
}

// 3
const refPath = path.join(__dirname, "reference_cases.json");
if (fs.existsSync(refPath)) {
  const ref = JSON.parse(fs.readFileSync(refPath, "utf8"));
  for (const g of ["random", "edge"]) {
    let mx = 0, n = 0, n4 = 0, npc = 0;
    ref[g].x.forEach((x, i) => {
      const r = karma(x);
      for (const [k, v] of [["M3", r.m3], ["Y3", r.y3]]) {
        const d = Math.abs(v - ref[g][k][i]); mx = Math.max(mx, d); n++;
        if (v.toFixed(4) !== ref[g][k][i].toFixed(4)) n4++;
        if ((v * 100).toFixed(1) !== (ref[g][k][i] * 100).toFixed(1)) npc++;
      }
    });
    // Both sides compute in 32-bit floats; differences of one float32 step (~6e-8) are expected.
    ok(mx < 1e-6, `${g}: ${ref[g].x.length} inputs x 2 models = ${n} values vs xgboost ${ref.xgboost_version}, max abs diff ${mx.toExponential(3)}` +
       ` (displayed values differing: probability 4 d.p. ${n4}, percent 1 d.p. ${npc})`);
  }
} else console.log("SKIP reference_cases.json not found (run verify/make_reference.py)");

console.log(fail ? `${fail} check(s) failed` : "all checks passed");
process.exit(fail ? 1 : 0);
