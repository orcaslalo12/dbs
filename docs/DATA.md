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

## Landmark fields

`coordinates.left` and `coordinates.right` hold only values the source published. The app mirrors a missing side when it draws it and labels it as mirrored. `coordinates.range` holds a published box; its centre is calculated for navigation. `measurement.type` separates electrode tips, active contacts, outcome maps, lesion maps and tractography estimates. `status` describes United States labelling for the target and condition, not for the point.

## How each value was checked (December 2026)

- Read in the article's full text or table: Hacker 2023, Akram 2017, Mahlknecht 2018 (Table 3), Dirkx 2017, Horn 2017 (Table 1), Thevathasan 2012, Li 2020 (Table 2), Warren 2022 (Table 2), Rodriguez-Rojas 2024, Krauss 2025.
- Read in the published abstract only: Zheng 2026, Lumsden 2022, Costa-Gertrudes 2022, Aibar-Durán 2025, Cheyuo 2024.

## Known gaps

- No verified MNI coordinate for: GPi in Parkinson's disease (DBS), GPe, Voa/Vop, posterior subthalamic area and zona incerta, focused ultrasound pallidotomy, and pallidothalamic tractotomy (AC-PC values only).
- The reference website gives 16, −20, −2 for the zona incerta region. That value was not found in the text of Al-Fatly et al. 2019 that could be read, so it is not used.
- The Vim tractography value is quoted second-hand by Dirkx et al. for the method of Sammartino et al.
- An expert should review anatomy, rationale and status texts before the site is used for teaching.
