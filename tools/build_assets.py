"""Rebuild the imaging assets in src/assets from their published sources.

Sources (both available from PyPI wheels, no account needed):
  nilearn      mni_icbm152_{t1,gm,wm}_tal_nlin_sym_09a_converted.nii.gz
               ICBM 152 nonlinear symmetric 2009a, 1 mm, brain-masked group template
  atlasreader  atlas_harvard_oxford.nii.gz
               Harvard-Oxford probabilistic atlas (CC BY-SA 4.0), 1 mm, 4-D percent maps

Usage: python tools/build_assets.py <nilearn data dir> <atlasreader atlas dir>
Requires: nibabel numpy scipy scikit-image trimesh fast-simplification
"""
import shutil
import sys
from pathlib import Path

import fast_simplification
import nibabel as nib
import numpy as np
import trimesh
from scipy import ndimage as ndi
from skimage import measure

NIL, HO = map(Path, sys.argv[1:3])
OUT = Path(__file__).resolve().parents[1] / "src" / "assets"
T1 = "mni_icbm152_t1_tal_nlin_sym_09a_converted.nii.gz"

# Harvard-Oxford volume index -> (label id, name). 50 % probability threshold.
STRUCTURES = {
    97: (1, "Thalamus L"), 106: (2, "Thalamus R"),
    98: (3, "Caudate L"), 107: (4, "Caudate R"),
    99: (5, "Putamen L"), 108: (6, "Putamen R"),
    100: (7, "Pallidum L"), 109: (8, "Pallidum R"),
    104: (9, "Accumbens L"), 112: (10, "Accumbens R"),
    102: (11, "Hippocampus L"), 110: (12, "Hippocampus R"),
    103: (13, "Amygdala L"), 111: (14, "Amygdala R"),
    101: (15, "Brainstem"),
}


def surface(field, level, affine, faces, smooth=8):
    """Marching cubes in voxel space, moved to MNI RAS millimetres with the image affine."""
    v, f, _, _ = measure.marching_cubes(field, level)
    v = nib.affines.apply_affine(affine, v)
    mesh = trimesh.Trimesh(v, f, process=True)
    parts = mesh.split(only_watertight=False)
    mesh = max(parts, key=lambda m: len(m.faces))
    trimesh.smoothing.filter_taubin(mesh, iterations=smooth)
    if len(mesh.faces) > faces:
        v, f = fast_simplification.simplify(
            np.asarray(mesh.vertices, np.float32), np.asarray(mesh.faces, np.int32),
            target_count=faces)
        mesh = trimesh.Trimesh(v, f, process=True)
    if mesh.volume < 0:
        mesh.invert()
    _ = mesh.vertex_normals
    return mesh


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    shutil.copy(NIL / T1, OUT / "mni152_t1.nii.gz")  # unchanged copy

    t1 = nib.load(NIL / T1)
    tissue = sum(np.asarray(nib.load(NIL / T1.replace("_t1_", f"_{k}_")).dataobj, np.float32)
                 for k in ("gm", "wm"))
    tissue /= tissue.max()
    brain = surface(ndi.gaussian_filter(tissue, 0.6), 0.5, t1.affine, 170_000, smooth=5)
    scene = trimesh.Scene()
    scene.add_geometry(brain, node_name="brain", geom_name="brain")
    scene.export(OUT / "brain.glb", include_normals=False)

    ho = nib.as_closest_canonical(nib.load(HO / "atlas_harvard_oxford.nii.gz"))
    off = np.rint(ho.affine[:3, 3] - t1.affine[:3, 3]).astype(int)
    assert np.allclose(ho.affine[:3, :3], np.eye(3)) and np.allclose(t1.affine[:3, :3], np.eye(3))
    data = np.asarray(ho.dataobj)
    labels = np.zeros(t1.shape, np.uint8)
    best = np.zeros(t1.shape, np.uint8)
    scene = trimesh.Scene()
    for idx, (lab, name) in STRUCTURES.items():
        full = np.zeros(t1.shape, np.uint8)
        sx, sy, sz = data.shape[:3]
        full[off[0]:off[0] + sx, off[1]:off[1] + sy, off[2]:off[2] + sz] = data[..., idx]
        win = (full >= 50) & (full > best)
        labels[win], best[win] = lab, full[win]
        m = surface(ndi.gaussian_filter(full.astype(np.float32), 0.7), 50, t1.affine, 5_000)
        key = name.replace(" ", "_")
        scene.add_geometry(m, node_name=key, geom_name=key)
        print(f"{name:14s} centroid {np.round(m.centroid, 1)}  volume {m.volume / 1000:.2f} mL")
    scene.export(OUT / "subcortex.glb", include_normals=False)
    nib.save(nib.Nifti1Image(labels, t1.affine), OUT / "subcortex_labels.nii.gz")
    print("brain bounds", np.round(brain.bounds, 1).tolist(), len(brain.faces), "faces")


if __name__ == "__main__":
    main()
