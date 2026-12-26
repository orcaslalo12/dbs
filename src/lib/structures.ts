/** Labels written by tools/build_assets.py (Harvard-Oxford, probability of at least 50 %). */
export const STRUCTURES: { key: string; name: string; labels: number[]; color: string }[] = [
  { key: 'Thalamus', name: 'Thalamus', labels: [1, 2], color: '#7f9fd6' },
  { key: 'Pallidum', name: 'Pallidum (GPe and GPi)', labels: [7, 8], color: '#c9d46a' },
  { key: 'Putamen', name: 'Putamen', labels: [5, 6], color: '#6fae8a' },
  { key: 'Caudate', name: 'Caudate', labels: [3, 4], color: '#5fb0c4' },
  { key: 'Accumbens', name: 'Accumbens', labels: [9, 10], color: '#e08b6d' },
  { key: 'Hippocampus', name: 'Hippocampus', labels: [11, 12], color: '#b98a5e' },
  { key: 'Amygdala', name: 'Amygdala', labels: [13, 14], color: '#c9758f' },
  { key: 'Brainstem', name: 'Brainstem', labels: [15], color: '#9aa4b2' },
];
export function labelName(l: number): string | null {
  const s = STRUCTURES.find((x) => x.labels.includes(l));
  if (!s) return null;
  return s.labels.length === 1 ? s.name : `${l % 2 ? 'Left' : 'Right'} ${s.name[0].toLowerCase()}${s.name.slice(1)}`;
}
