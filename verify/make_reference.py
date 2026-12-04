"""Create reference predictions with the official xgboost library.

Reads model/karma_3m.json and model/karma_3y.json, scores 400 random inputs
inside the calculator's entry limits plus 100 inputs that sit exactly on split
thresholds, and writes verify/reference_cases.json.

    pip install xgboost numpy
    python3 verify/make_reference.py
"""
import json, random
from pathlib import Path
import numpy as np
import xgboost as xgb

ROOT = Path(__file__).resolve().parent.parent
MODELS = {"M3": ROOT / "model/karma_3m.json", "Y3": ROOT / "model/karma_3y.json"}
rng = random.Random(20261204)

boosters = {k: xgb.Booster(model_file=str(p)) for k, p in MODELS.items()}

# [Age, Killip, HR, Hb, WBC, LVEF, BB], within the calculator's entry limits
rand = [[rng.randint(18, 105), rng.randint(1, 4), rng.randint(20, 250),
         round(rng.uniform(3, 25), 1), round(rng.uniform(0.5, 100), 1),
         round(rng.uniform(5, 90), 1), rng.randint(0, 1)] for _ in range(400)]

thr = {}
for p in MODELS.values():
    for t in json.loads(p.read_text())["learner"]["gradient_booster"]["model"]["trees"]:
        for l, f, c in zip(t["left_children"], t["split_indices"], t["split_conditions"]):
            if l != -1:
                thr.setdefault(f, set()).add(c)
edge = []
for _ in range(100):
    row = list(rand[rng.randrange(len(rand))])
    for f in rng.sample(sorted(thr), 3):
        row[f] = rng.choice(sorted(thr[f]))
    edge.append(row)

example = [78, 1, 56, 11.6, 10.3, 67.9, 0]

def pred(rows):
    d = xgb.DMatrix(np.array(rows, dtype=float))
    return {k: [float(v) for v in b.predict(d)] for k, b in boosters.items()}

out = {"xgboost_version": xgb.__version__,
       "example": {"x": example, **pred([example])},
       "random": {"x": rand, **pred(rand)},
       "edge": {"x": edge, **pred(edge)}}
(ROOT / "verify/reference_cases.json").write_text(json.dumps(out))
print("xgboost", xgb.__version__, "example 3m", out["example"]["M3"][0], "3y", out["example"]["Y3"][0])
