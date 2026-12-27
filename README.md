# StereoLens

Two functional neurosurgery techniques on the same brain: deep brain stimulation (DBS) and MR-guided focused ultrasound. An interactive atlas in Spanish and English, built on the MNI152 MRI.

**Live site:** https://orcaslalo12.github.io/dbs/

**For education and research only.** Not a surgical navigation system, a patient-specific planning tool, clinical decision support or a validated way to place an electrode or a lesion.

| Section | What it does |
| --- | --- |
| Explore | Targets by brain region and technique, in 3D and on three MRI planes, each with its source |
| DBS or ultrasound | Choose a disease and read both techniques side by side: targets, evidence and adverse effects |
| Variability | Every published point found for a target, and how far apart they are |
| How ultrasound works | Skull density ratio, checks before treatment, procedure steps, US approvals |
| Practise | Locate targets on the MRI with distance feedback, and work through teaching cases |

## Run it

Needs Node.js 22 or later.

```bash
npm install
npm run dev            # development server
npm test               # database, coordinate and imaging checks
npm run build          # website in dist/
npm run preview        # look at the built website
npm run build:single   # one self-contained HTML file in dist-single/
```

Browser check (needs Chrome; set `CHROME` to its path if it is not `/usr/bin/google-chrome`):

```bash
VITE_TEST=1 npx vite build --outDir /tmp/stereolens-test
node tests/browser.mjs /tmp/stereolens-test
```

## Publish it

**GitHub Pages.** Push the project to a repository with a `main` branch. In Settings, Pages, choose *GitHub Actions* as the source. Do not use *Deploy from a branch*: it publishes the source code instead of the built site, and the page stays blank. The workflow in `.github/workflows/pages.yml` tests, builds and deploys on every push. Paths are relative, so any repository name works.

**Vercel.** Import the repository. Vercel detects Vite: build command `npm run build`, output directory `dist`.

## How it is organised

| Folder | Contents |
| --- | --- |
| `src/data` | Targets, references, variability points, evidence, ultrasound module, exercises and the Spanish dictionary |
| `src/lib` | Coordinates and cuts, spread, NIfTI reader, language, exports, and the scene both viewers draw |
| `src/store` | Interface state and loading of the imaging volumes |
| `src/viewer3d` | 3D brain, cut faces, markers and camera (Three.js, React Three Fiber) |
| `src/mri` | Slice panes |
| `src/panels` | One file per section |
| `src/components` | Imaging stage, dialogs and shared parts |
| `src/assets` | Imaging files made by `tools/build_assets.py` |
| `docs/DATA.md` | Database fields, provenance, licences and known gaps |

Stack: React, TypeScript, Vite, Tailwind CSS, Three.js, React Three Fiber, Drei, Zustand.

**Why not Niivue.** The slice panes use a small NIfTI reader and a canvas renderer in this repository. The 3D cut faces sample the same volume in memory, so the slices and the 3D model cannot drift apart, and only one WebGL context is needed. If you later need arbitrary NIfTI files, oblique slices or volume rendering, Niivue can replace `src/mri/MriPane.tsx` without touching the database or the 3D view.

## Add a target

Add an object to `src/data/targets.json` and its publication to `src/data/references.json`, then run `npm test`. If you cannot trace an MNI value to a source, set `coordinates` to `null` and say so in `notes`. Never convert AC-PC values silently. Add the Spanish version of each new text to `src/data/es.json`.

## Licence

The code is under the MIT licence (see `LICENSE`). The imaging files in `src/assets` are not covered by it and keep their own terms (see `docs/DATA.md`).
