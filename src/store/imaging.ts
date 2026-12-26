import { create } from 'zustand';
import t1Url from '../assets/mni152_t1.nii.gz?url';
import labelsUrl from '../assets/subcortex_labels.nii.gz?url';
import { loadVolume } from '../lib/nifti';

interface Imaging {
  t1: Uint8Array | null; labels: Uint8Array | null; error: string | null; received: number;
  load: () => Promise<void>;
}
export const T1_BYTES = 1617531;
let busy = false;
export const useImaging = create<Imaging>((set, get) => ({
  t1: null, labels: null, error: null, received: 0,
  load: async () => {
    if (busy || get().t1) return;
    busy = true;
    set({ error: null, received: 0 });
    try {
      set({ t1: await loadVolume(t1Url, (received) => set({ received })) });
      // The label volume is optional: the atlas still works without it.
      loadVolume(labelsUrl).then((labels) => set({ labels }), (e) => console.warn('Structure labels unavailable:', e));
    } catch (e) {
      set({ error: e instanceof Error ? e.message : String(e) });
    } finally { busy = false; }
  },
}));
