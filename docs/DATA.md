# Data, provenance and limits

## Coordinate system

MNI152, RAS, millimetres: +X is patient right, +Y anterior, +Z superior. The bundled volume has 1 mm voxels and an identity rotation, so `mm = voxel + (-98, -134, -72)`. The loader refuses a volume on any other grid. The app performs no conversion between MNI, AC-PC and Talairach.

## Imaging

| File | Source | Processing | Terms |
| --- | --- | --- | --- |
| `mni152_t1.nii.gz` | ICBM 152 nonlinear symmetric 2009a, group template, copy distributed with Nilearn | None | Copyright (C) 1993–2004 Louis Collins, McConnell Brain Imaging Centre, Montreal Neurological Institute, McGill University. See the [licence and disclaimer](https://www.mcgill.ca/bic/icbm152-152-nonlinear-atlases-version-2009) |
| `brain.glb` | Grey and white matter maps of the same template | Sum, light smoothing, marching cubes at 50%, simplification to 170,000 faces | As above |
| `subcortex.glb`, `subcortex_labels.nii.gz` | Harvard-Oxford probabilistic atlas, copy distributed with atlasreader | Probability of at least 50%, moved to the template grid by whole voxels, light smoothing for the meshes | [CC BY-SA 4.0](https://fsl.fmrib.ox.ac.uk/fsl/docs/license.html); these adapted files carry the same licence |

The Harvard-Oxford atlas was made on another MNI template version. No registration was applied, so borders are approximate. It has no STN, no thalamic nuclei and no separation of GPe and GPi.

Rebuild with `python tools/build_assets.py <nilearn data dir> <atlasreader atlas dir>`.

## Target fields

`src/data/targets.json` holds one representative point per target and disease. `coordinates.left` and `coordinates.right` hold only values the source published. The app mirrors a missing side when it draws it and labels it as mirrored. `coordinates.range` holds a published box; its centre is calculated for navigation. `status` describes United States labelling for the target and condition, not for the point. Texts are written in English; `src/data/es.json` holds the Spanish version of each one, and a test fails if any is missing.

## Variability map

`src/data/observations.ts` holds every published point found for four families: tremor (Vim and posterior subthalamic area), STN, GPi and the OCD targets of the capsule and ventral striatum.

- Points are written on the left. `flipped` marks values that were published on the right or pooled on positive x.
- `via` names the publication where a value was read when it is not the original one.
- `converted` marks MNI values that the citing publication converted from AC-PC. This atlas converts nothing.
- `secondary` marks further points of a cohort already counted. They are drawn but left out of the spread.
- The spread is the mean and the sample standard deviation per axis, calculated here with one vote per study and only with three or more. It is not a meta-analysis: it mixes map peaks, centres and contacts, and some centres share patients between studies.

The two conversions of the Papavassiliou 2004 series (Horn 2017 and Chua 2025) differ by 1.8 mm. That shows how much the conversion alone can move a point. The Tsuboi tremor points are left out, because two papers that cite them give different values. The approximate values read from figures in Akram 2018 are also left out.

## Comparison and ultrasound module

`src/data/evidence.ts` holds selected studies per disease with their figures, read in the abstract or full text in December 2026. It is not a systematic review, and it does not rank the techniques. `src/data/ultrasound.ts` summarises FDA P150038/S037 and its patient guide. `src/data/learning.ts` holds invented teaching cases whose facts come from the linked sources.

## How each value was checked (December 2026)

- Read in the article's full text or table: Hacker 2023, Akram 2017, Mahlknecht 2018 (Table 3), Dirkx 2017, Horn 2017 (Table 1), Thevathasan 2012, Li 2020 (Table 2), Warren 2022 (Table 2), Rodriguez-Rojas 2024, Krauss 2025, Navratil 2025, Chua 2025 (Table 3), Middlebrooks 2021 (Table 2), Nonaka 2026.
- Read in the published abstract only, because the full text needs a subscription: Zheng 2026, Lumsden 2022, Costa-Gertrudes 2022, Aibar-Durán 2025, Cheyuo 2024.

## Known gaps

- No verified MNI coordinate for GPe (DBS), Voa/Vop (DBS), focused ultrasound pallidotomy, and pallidothalamic tractotomy (AC-PC values only).
- The point 16, −20, −2 that circulates as zona incerta is the thalamic DBS tremor spot of Al-Fatly et al. 2019, as listed by Middlebrooks et al. 2021. It is stored under tremor, not zona incerta.
- The Vim tractography value is quoted second-hand by Dirkx et al. for the method of Sammartino et al.
- An expert should review anatomy, rationale, cases and status texts before the site is used for teaching.
