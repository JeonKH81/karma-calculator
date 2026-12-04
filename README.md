# KARMA Calculator

**Version 2.2.0 (2026-12-04)**

A browser-based calculator for **KARMA** (Korean Artificial intelligence–based Risk model for acute Myocardial infArction). Enter seven routinely available variables and it shows the predicted probability of death at **3 months** and at **3 years** after acute myocardial infarction.

> For research and educational reference only. Not a medical device. Does not replace clinical judgment.

<img src="docs/screenshot-mobile.png" width="300" alt="KARMA Calculator on a phone">

## What it does

| Input | Unit / values |
|---|---|
| Age | years (18–105) |
| Killip class | I, II, III, IV |
| Heart rate | bpm (20–250) |
| Hemoglobin | g/dL (3–25) |
| White blood cell count | ×10³/µL (0.5–100) |
| Left ventricular ejection fraction | % (5–90) |
| Beta-blocker at discharge | No / Yes |

Output: predicted 3-month mortality and 3-year mortality (probabilities). The calculator does not assign risk categories.

Values outside the entry limits above are not calculated; the field is flagged instead. These are plausibility limits for data entry, not the range of the development cohort.

**Privacy.** Everything is computed in your browser. Nothing is stored or sent anywhere; there is no server and no analytics. After the first visit the page also works offline and can be added to a phone's home screen.

## The model

KARMA is a boosted decision tree model (xgboost, binary logistic, 100 trees per outcome). It was developed and internally validated in the KAMIR-NIH registry (2011–2015) and externally validated in the KAMIR-V registry (2016–2020).

Area under the ROC curve, as reported in the article:

| Model | 3-month | 3-year |
|---|---|---|
| KARMA, KAMIR-NIH | 0.91 (95% CI 0.88–0.94) | 0.85 (95% CI 0.82–0.87) |
| KARMA, external validation (KAMIR-V) | 0.92 | 0.86 |
| GRACE score | 0.79 | 0.80 |
| KAMIR score | 0.84 | 0.82 |

## Citation

Kim SH, Yoo JH, Park JJ, Yoon CH, Tobin S, Campagnari C, Yagil A, … Greenberg B. Korean Artificial Intelligence–Based Risk Model for Predicting Mortality After Acute Myocardial Infarction. *J Am Heart Assoc.* 2026;15(15):e049214. [doi:10.1161/JAHA.126.049214](https://doi.org/10.1161/JAHA.126.049214)

See also `CITATION.cff`.

Copyright © 2026 Chang-Hwan Yoon, Seoul National University Bundang Hospital. Model developed by the KARMA investigators; web calculator maintained by Ki-Hyun Jeon, Seoul National University Bundang Hospital.

## Use

- **Online:** open the GitHub Pages address of this repository.
- **Locally:** `index.html` is self-contained (the model is embedded), so you can open it directly in a browser. To test the offline/home-screen features, serve the folder:

  ```
  python3 -m http.server 8000
  # then open http://localhost:8000/
  ```

## Files

| Path | Contents |
|---|---|
| `index.html` | The calculator, with both models embedded |
| `model/karma_3m.json`, `model/karma_3y.json` | The same models in xgboost JSON format (3-month, 3-year) |
| `manifest.webmanifest`, `sw.js`, `icons/` | Home-screen install and offline support |
| `assets/cathlab.jpg` | Background photograph (navy duotone), see credit below |
| `verify/` | Verification scripts and results |
| `docs/` | Screenshots |

## Verification

The calculator walks the exported trees exactly as xgboost does, including 32-bit float rounding of inputs and thresholds.

```
node verify/verify.js                 # no dependencies
python3 verify/make_reference.py      # optional: regenerate reference values (needs xgboost, numpy)
```

`verify/verify.js` checks that:

1. the example patient (78 years, Killip I, 56 bpm, Hb 11.6, WBC 10.3, LVEF 67.9%, no beta-blocker) gives 0.0710811 (3-month) and 0.1899453 (3-year), matching the output of the original R xgboost model to 6 decimals;
2. the models embedded in `index.html` are identical to `model/*.json`;
3. 500 inputs (400 random within the entry limits, 100 placed exactly on split thresholds) agree with the official xgboost library within float32 precision.

Latest run: `verify/results.txt`.

## Disclaimer

For research and educational reference only. Not a medical device. Does not replace clinical judgment. The predictions apply to patients similar to the Korean registry populations in which the model was developed and validated.

## License

License: to be determined by the model authors.

Typeface: [Pretendard](https://github.com/orioncactus/pretendard) by Kil Hyung-jin, SIL Open Font License 1.1, loaded from jsDelivr. If it cannot be loaded the page uses the system font.

---

© 2026 Chang-Hwan Yoon, MD, PhD · Seoul National University Bundang Hospital  
<sub>Model: KARMA investigators · Web calculator: Ki-Hyun Jeon, SNUBH</sub>  
<sub>Background photograph: U.S. Navy, Naval Medical Center San Diego (public domain), via Wikimedia Commons.</sub>
