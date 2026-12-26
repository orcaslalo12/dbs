# DBS Atlas

Interactive atlas of published landmarks for deep brain stimulation (DBS) and MR-guided focused ultrasound, shown on the MNI152 brain in 3D and on axial, coronal and sagittal MRI.

**For education and research only.** Not a surgical navigation system, a patient-specific planning tool, clinical decision support or a validated way to place an electrode or a lesion.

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
VITE_TEST=1 npx vite build --outDir /tmp/atlas-test
node tests/browser.mjs /tmp/atlas-test
```

## Publish it

**GitHub Pages.** Push the project to a repository with a `main` branch. In Settings, Pages, choose *GitHub Actions* as the source. Do not use *Deploy from a branch*: it publishes the source code instead of the built site, and the page stays blank. The workflow in `.github/workflows/pages.yml` tests, builds and deploys on every push. Paths are relative, so any repository name works.

**Vercel.** Import the repository. Vercel detects Vite: build command `npm run build`, output directory `dist`.

## How it is organised

| Folder | Contents |
| --- | --- |
| `src/data` | `targets.json` (landmarks) and `references.json` (publications, regulatory pages) |
| `src/lib` | Types, coordinate conventions, NIfTI reader, database access, exports |
| `src/store` | Interface state and loading of the imaging volumes |
| `src/viewer3d` | 3D brain, cut faces, markers and camera (Three.js, React Three Fiber) |
| `src/mri` | Slice panes |
| `src/components` | Library, information panel, controls and dialogs |
| `src/assets` | Imaging files made by `tools/build_assets.py` |
| `docs/DATA.md` | Database fields, provenance, licences and known gaps |

Stack: React, TypeScript, Vite, Tailwind CSS, Three.js, React Three Fiber, Drei, Zustand.

**Why not Niivue.** The slice panes use a small NIfTI reader and a canvas renderer in this repository. The 3D cut faces sample the same volume in memory, so the slices and the 3D model cannot drift apart, and only one WebGL context is needed. If you later need arbitrary NIfTI files, oblique slices or volume rendering, Niivue can replace `src/mri/MriPane.tsx` without touching the database or the 3D view.

## Add a landmark

Add an object to `src/data/targets.json` and its publication to `src/data/references.json`, then run `npm test`. If you cannot trace an MNI value to a source, set `coordinates` to `null` and say so in `notes`. Never convert AC-PC values silently.

## Licence

The code is under the MIT licence (see `LICENSE`). The imaging files in `src/assets` are not covered by it and keep their own terms (see `docs/DATA.md`).
