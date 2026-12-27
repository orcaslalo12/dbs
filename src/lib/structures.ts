import { tx, type Lang, type Txt } from './i18n';

/** Labels written by tools/build_assets.py (Harvard-Oxford, probability of at least 50 %). */
export const STRUCTURES: { key: string; name: Txt; labels: number[]; color: string }[] = [
  { key: 'Thalamus', name: tx('Tálamo', 'Thalamus'), labels: [1, 2], color: '#7f9fd6' },
  { key: 'Pallidum', name: tx('Pálido (GPe y GPi)', 'Pallidum (GPe and GPi)'), labels: [7, 8], color: '#c9d46a' },
  { key: 'Putamen', name: tx('Putamen', 'Putamen'), labels: [5, 6], color: '#6fae8a' },
  { key: 'Caudate', name: tx('Caudado', 'Caudate'), labels: [3, 4], color: '#5fb0c4' },
  { key: 'Accumbens', name: tx('Accumbens', 'Accumbens'), labels: [9, 10], color: '#e08b6d' },
  { key: 'Hippocampus', name: tx('Hipocampo', 'Hippocampus'), labels: [11, 12], color: '#b98a5e' },
  { key: 'Amygdala', name: tx('Amígdala', 'Amygdala'), labels: [13, 14], color: '#c9758f' },
  { key: 'Brainstem', name: tx('Tronco encefálico', 'Brainstem'), labels: [15], color: '#9aa4b2' },
];
export function labelName(l: number, lang: Lang): string | null {
  const s = STRUCTURES.find((x) => x.labels.includes(l));
  if (!s) return null;
  if (s.labels.length === 1) return s.name[lang];
  return `${s.name[lang]}, ${lang === 'es' ? 'lado ' + (l % 2 ? 'izquierdo' : 'derecho') : l % 2 ? 'left side' : 'right side'}`;
}
