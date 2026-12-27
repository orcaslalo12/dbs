import { tx, type Txt } from '../lib/i18n';
import type { Vec3 } from '../lib/types';

/** DBS, focused ultrasound or radiofrequency lesion. */
export type Tech = 'DBS' | 'FUS' | 'RF';

/**
 * One published point for a target. All points are written for the left hemisphere (negative x):
 * right-sided or pooled values are reflected and say so in `flipped`.
 */
export interface Observation {
  id: string;
  set: string;
  point: Vec3;
  kind: 'spot' | 'peak' | 'centre' | 'contacts' | 'tip' | 'tract';
  n: number | null;
  ref: string;
  /** Publication where the value was read, when it is not the original one. */
  via?: string;
  /** The MNI value was converted from AC-PC by the publication that reports it. */
  converted?: boolean;
  flipped?: boolean;
  /** Secondary points of a cohort already counted. Drawn, but left out of the dispersion. */
  secondary?: boolean;
  note?: Txt;
}
export interface ObservationSet { id: string; tech: Tech; name: Txt }
export interface Family { id: string; name: Txt; summary: Txt; sets: ObservationSet[]; items: Observation[] }

const li = (id: string, point: Vec3, n: number, name: Txt, kind: 'tip' | 'contacts' = 'tip'): Observation => ({ id, set: 'ocd-dbs', point, kind, n, ref: 'li2020', converted: true, note: name });
const viaChua = (id: string, ref: string, point: Vec3, n: number | null, note?: Txt): Observation => ({ id, set: 'tremor-dbs-conv', point, kind: 'contacts', n, ref, via: 'chua2025', converted: true, note });

export const FAMILIES: Family[] = [
  {
    id: 'tremor',
    name: tx('Temblor: Vim y área subtalámica posterior', 'Tremor: Vim and posterior subthalamic area'),
    summary: tx('Los sitios publicados forman una franja oblicua: arriba y delante en el tálamo motor, abajo y detrás en el área subtalámica posterior. La vía dentado-rubro-talámica cruza esa misma zona.',
      'The published sites form an oblique band: higher and further forward in the motor thalamus, lower and further back in the posterior subthalamic area. The dentato-rubro-thalamic tract crosses that same region.'),
    sets: [
      { id: 'tremor-fus', tech: 'FUS', name: tx('Ultrasonido, temblor esencial', 'Ultrasound, essential tremor') },
      { id: 'tremor-fus-pd', tech: 'FUS', name: tx('Ultrasonido, Parkinson con temblor', 'Ultrasound, tremor-dominant Parkinson') },
      { id: 'tremor-dbs', tech: 'DBS', name: tx('DBS, medido en MNI', 'DBS, measured in MNI') },
      { id: 'tremor-dbs-conv', tech: 'DBS', name: tx('DBS, convertido desde AC-PC', 'DBS, converted from AC-PC') },
      { id: 'tremor-rf', tech: 'RF', name: tx('Radiofrecuencia, distonía focal de la mano', 'Radiofrequency, focal hand dystonia') },
    ],
    items: [
      { id: 't-chua', set: 'tremor-fus', point: [-14.72, -14.6, 1.4], kind: 'peak', n: 351, ref: 'chua2025' },
      { id: 't-chua-c', set: 'tremor-fus', point: [-14.17, -17.42, 0.38], kind: 'centre', n: 351, ref: 'chua2025', secondary: true, note: tx('Centroide del mismo mapa. Queda a unos 3 mm del pico.', 'Centroid of the same map. It lies about 3 mm from the peak.') },
      { id: 't-krauss', set: 'tremor-fus', point: [-12.4, -17.5, -1.7], kind: 'centre', n: 54, ref: 'krauss2025' },
      { id: 't-boutet', set: 'tremor-fus', point: [-15.09, -17.06, 0.93], kind: 'spot', n: null, ref: 'boutet2018', via: 'chua2025' },
      { id: 't-federau', set: 'tremor-fus', point: [-13.78, -16.26, -2.89], kind: 'spot', n: 7, ref: 'federau2018', via: 'chua2025', converted: true },
      { id: 't-sarica', set: 'tremor-fus', point: [-14, -16, 1.75], kind: 'spot', n: 19, ref: 'sarica2025', note: tx('Primer lado tratado de una serie bilateral.', 'First treated side of a bilateral series.') },
      { id: 't-sarica-2', set: 'tremor-fus', point: [-14.25, -14.5, 1.75], kind: 'spot', n: 19, ref: 'sarica2025', secondary: true, note: tx('Segundo lado de la misma serie.', 'Second side of the same series.') },
      { id: 't-krauss-pd', set: 'tremor-fus-pd', point: [-13.4, -19.8, -3], kind: 'centre', n: 27, ref: 'krauss2025' },
      { id: 't-cheyuo', set: 'tremor-fus-pd', point: [-13.5, -15, 1.5], kind: 'peak', n: 32, ref: 'cheyuo2024' },
      { id: 't-elias', set: 'tremor-dbs', point: [-17.3, -13.9, 4.2], kind: 'spot', n: 39, ref: 'elias2021', via: 'middlebrooks2021' },
      { id: 't-middle', set: 'tremor-dbs', point: [-15.5, -15.5, 0.5], kind: 'centre', n: null, ref: 'middlebrooks2021', note: tx('Cohorte de entrenamiento.', 'Training cohort.') },
      { id: 't-middle-v', set: 'tremor-dbs', point: [-13.5, -15.5, 2], kind: 'centre', n: null, ref: 'middlebrooks2021', secondary: true, note: tx('Cohorte de validación del mismo estudio.', 'Validation cohort of the same study.') },
      { id: 't-alfatly', set: 'tremor-dbs', point: [-16, -20, -2], kind: 'spot', n: 36, ref: 'alfatly2019', via: 'middlebrooks2021', note: tx('DBS talámica. No es un punto de la zona incerta.', 'Thalamic DBS. It is not a zona incerta point.') },
      { id: 't-kubler', set: 'tremor-dbs', point: [-12, -19.5, -5.5], kind: 'spot', n: 30, ref: 'kubler2021', via: 'middlebrooks2021' },
      { id: 't-sarica-d', set: 'tremor-dbs', point: [-17, -14.5, 3.25], kind: 'spot', n: 22, ref: 'sarica2025', note: tx('Primer lado de DBS bilateral.', 'First side of bilateral DBS.') },
      { id: 't-sarica-d2', set: 'tremor-dbs', point: [-13.5, -14.5, 2.75], kind: 'spot', n: 22, ref: 'sarica2025', secondary: true, note: tx('Segundo lado de la misma serie.', 'Second side of the same series.') },
      { id: 't-peschke', set: 'tremor-dbs', point: [-15.86, -14.6, 4.04], kind: 'centre', n: 15, ref: 'peschke2026', flipped: true, secondary: true, note: tx('Mapa basado en la percepción del paciente. No alcanzó significación estadística.', 'Map based on patient feedback. It did not reach statistical significance.') },
      { id: 't-dirkx', set: 'tremor-dbs', point: [-15.2, -18.7, -1.1], kind: 'tract', n: null, ref: 'sammartino2016', via: 'dirkx2017', secondary: true, note: tx('Vim definido por tractografía, sin medir el efecto clínico.', 'Vim defined by tractography, with no clinical effect measured.') },
      { id: 't-papa-horn', set: 'tremor-dbs-conv', point: [-13.05, -18.38, -2.01], kind: 'contacts', n: 37, ref: 'papavassiliou2004', via: 'horn2017', converted: true },
      { ...viaChua('t-papa-chua', 'papavassiliou2004', [-14.5, -17.7, -2.8], 37, tx('La misma serie, convertida por otro grupo. Los dos resultados difieren 1.8 mm.', 'The same series, converted by another group. The two results differ by 1.8 mm.')), secondary: true },
      viaChua('t-hamel', 'hamel2007', [-12.9, -18.6, -4.5], null),
      viaChua('t-herzog', 'herzog2007', [-13.2, -16.8, -2.7], null),
      viaChua('t-blom', 'blomstedt2010', [-11.8, -17.9, -6.5], 21, tx('Área subtalámica posterior.', 'Posterior subthalamic area.')),
      viaChua('t-barbe11', 'barbe2011', [-11.4, -18.8, -4.4], null),
      viaChua('t-sandvik-t', 'sandvik2012', [-13.1, -12.2, 2.3], 17, tx('Grupo talámico.', 'Thalamic group.')),
      viaChua('t-sandvik-s', 'sandvik2012', [-12.3, -16.9, -4.3], 19, tx('Grupo subtalámico, con otros pacientes.', 'Subthalamic group, in other patients.')),
      viaChua('t-fyta', 'fytagoridis2016', [-12.1, -17.7, -5.2], 50, tx('Zona incerta caudal.', 'Caudal zona incerta.')),
      viaChua('t-cury', 'cury2017', [-14.7, -16.9, -0.1], null, tx('Incluye temblor de Parkinson, esencial y distónico.', 'Includes parkinsonian, essential and dystonic tremor.')),
      viaChua('t-fiechter', 'fiechter2017', [-14.5, -16.17, -1.5], null),
      viaChua('t-barbe18', 'barbe2018', [-11.2, -17.2, -5.2], null),
      viaChua('t-now-psa', 'nowacki2019psa', [-10.8, -16.7, -6.9], null, tx('Área subtalámica posterior.', 'Posterior subthalamic area.')),
      viaChua('t-now-vim', 'nowacki2019vim', [-13, -14.7, -2.9], null, tx('Vim.', 'Vim.')),
      viaChua('t-phil', 'philipson2021', [-12.3, -19.3, -7.7], 26, tx('Zona incerta caudal.', 'Caudal zona incerta.')),
      { id: 't-nishi', set: 'tremor-rf', point: [-14, -14, 1.5], kind: 'peak', n: 100, ref: 'nishitani2026', note: tx('Borde entre Vop y Vim. Es una lesión por radiofrecuencia, no DBS.', 'Border between Vop and Vim. It is a radiofrequency lesion, not DBS.') },
    ],
  },
  {
    id: 'stn',
    name: tx('Núcleo subtalámico', 'Subthalamic nucleus'),
    summary: tx('Los puntos motores de Parkinson quedan juntos en la parte dorsolateral. El de TOC es más anterior.',
      'The motor points for Parkinson’s disease sit close together in the dorsolateral part. The OCD point is further forward.'),
    sets: [
      { id: 'stn-pd', tech: 'DBS', name: tx('DBS, Parkinson', 'DBS, Parkinson') },
      { id: 'stn-fus', tech: 'FUS', name: tx('Ultrasonido, Parkinson', 'Ultrasound, Parkinson') },
      { id: 'stn-meige', tech: 'DBS', name: tx('DBS, síndrome de Meige', 'DBS, Meige syndrome') },
      { id: 'stn-ocd', tech: 'DBS', name: tx('DBS, TOC', 'DBS, OCD') },
    ],
    items: [
      { id: 's-hacker', set: 'stn-pd', point: [-11.25, -13.56, -7.44], kind: 'peak', n: 14, ref: 'hacker2023', flipped: true, note: tx('Parkinson temprano; mapa de progresión motora.', 'Early-stage disease; map of motor progression.') },
      { id: 's-akram', set: 'stn-pd', point: [-10, -13, -7], kind: 'peak', n: 20, ref: 'akram2017' },
      { id: 's-nguyen', set: 'stn-pd', point: [-12.58, -12.49, -6.29], kind: 'spot', n: null, ref: 'nguyen2019', via: 'shah2023', flipped: true },
      { id: 's-brady', set: 'stn-fus', point: [-11.4, -14, -6.9], kind: 'centre', n: 39, ref: 'rodriguez2024', note: tx('Bradicinesia.', 'Bradykinesia.') },
      { id: 's-rigid', set: 'stn-fus', point: [-13.4, -14.4, -6.7], kind: 'centre', n: 39, ref: 'rodriguez2024', secondary: true, note: tx('Rigidez, misma cohorte.', 'Rigidity, same cohort.') },
      { id: 's-tremor', set: 'stn-fus', point: [-14.2, -17.3, -6.6], kind: 'centre', n: 34, ref: 'rodriguez2024', secondary: true, note: tx('Temblor, misma cohorte.', 'Tremor, same cohort.') },
      { id: 's-zheng', set: 'stn-meige', point: [-12, -13, -6], kind: 'centre', n: 65, ref: 'zheng2026' },
      { id: 's-mallet', set: 'stn-ocd', point: [-11.3, -9.9, -7.81], kind: 'tip', n: 8, ref: 'li2020', converted: true },
    ],
  },
  {
    id: 'gpi',
    name: tx('Globo pálido interno', 'Globus pallidus internus'),
    summary: tx('En distonía generalizada los puntos quedan más altos que en la cervical. Sin coordenada MNI publicada para la palidotomía con ultrasonido, aquí solo aparece DBS.',
      'In generalized dystonia the points sit higher than in cervical dystonia. No MNI coordinate was found for focused ultrasound pallidotomy, so only DBS appears here.'),
    sets: [
      { id: 'gpi-pd', tech: 'DBS', name: tx('DBS, Parkinson', 'DBS, Parkinson') },
      { id: 'gpi-cerv', tech: 'DBS', name: tx('DBS, distonía cervical', 'DBS, cervical dystonia') },
      { id: 'gpi-gen', tech: 'DBS', name: tx('DBS, distonía generalizada', 'DBS, generalized dystonia') },
      { id: 'gpi-other', tech: 'DBS', name: tx('DBS, otras distonías', 'DBS, other dystonias') },
    ],
    items: [
      { id: 'g-nav', set: 'gpi-pd', point: [-18.4, -7.3, -7], kind: 'centre', n: 39, ref: 'navratil2025' },
      { id: 'g-perez', set: 'gpi-pd', point: [-22.9, -8.8, -2.3], kind: 'centre', n: 19, ref: 'perez2025', note: tx('Síntomas axiales. Quienes empeoraron quedaron muy cerca: −22.6, −8.2, −2.3.', 'Axial symptoms. Those who worsened were very close by: −22.6, −8.2, −2.3.') },
      { id: 'g-mahl', set: 'gpi-cerv', point: [-21.3, -8.1, -4.6], kind: 'centre', n: 28, ref: 'mahlknecht2018' },
      { id: 'g-horn-c', set: 'gpi-cerv', point: [-20.4, -12.4, -5.2], kind: 'spot', n: null, ref: 'horn2022', via: 'nonaka2026' },
      { id: 'g-reich-c', set: 'gpi-cerv', point: [-19.4, -10.1, -5.9], kind: 'spot', n: null, ref: 'reich2019', via: 'nonaka2026' },
      { id: 'g-horn-g', set: 'gpi-gen', point: [-21.1, -9.1, -0.14], kind: 'spot', n: null, ref: 'horn2022', via: 'nonaka2026' },
      { id: 'g-reich-g', set: 'gpi-gen', point: [-20.5, -7.1, -1], kind: 'spot', n: null, ref: 'reich2019', via: 'nonaka2026' },
      { id: 'g-nonaka', set: 'gpi-other', point: [-22, -9, -6], kind: 'centre', n: 26, ref: 'nonaka2026', note: tx('Distonía tardía.', 'Tardive dystonia.') },
      { id: 'g-martinez', set: 'gpi-other', point: [-24.1, -9.7, -5.4], kind: 'centre', n: 46, ref: 'martinez2026', note: tx('Mejoría más temprana.', 'Earlier improvement.') },
      { id: 'g-lumsden', set: 'gpi-other', point: [-23, -10.5, -3.5], kind: 'centre', n: 31, ref: 'lumsden2022', note: tx('Población pediátrica.', 'Paediatric population.') },
    ],
  },
  {
    id: 'ocd',
    name: tx('TOC: cápsula y estriado ventral', 'OCD: capsule and ventral striatum'),
    summary: tx('Cada punto lleva un nombre anatómico distinto, pero varios quedan a pocos milímetros entre sí. Son series muy pequeñas.',
      'Each point carries a different anatomical name, yet several lie within a few millimetres of each other. These are very small series.'),
    sets: [{ id: 'ocd-dbs', tech: 'DBS', name: tx('DBS, dianas con nombres distintos', 'DBS, targets with different names') }],
    items: [
      li('o-alic', [-13.84, 5.17, -5.04], 6, tx('Brazo anterior de la cápsula interna.', 'Anterior limb of the internal capsule.')),
      li('o-vcvs', [-7.92, 5.51, -9.01], 1, tx('Cápsula ventral / estriado ventral, un solo paciente.', 'Ventral capsule / ventral striatum, a single patient.')),
      li('o-nac', [-6.98, 3.69, -10.55], 4, tx('Núcleo accumbens.', 'Nucleus accumbens.')),
      li('o-bnst', [-6.33, 1.39, -4.87], 4, tx('Núcleo del lecho de la estría terminal.', 'Bed nucleus of the stria terminalis.')),
      li('o-itp', [-6.92, -1.84, -5.13], 5, tx('Pedúnculo talámico inferior.', 'Inferior thalamic peduncle.')),
    ],
  },
];

export const KIND: Record<Observation['kind'], Txt> = {
  spot: tx('Zona óptima', 'Sweet spot'), peak: tx('Pico del mapa', 'Map peak'), centre: tx('Centro del mapa', 'Map centre'), contacts: tx('Contactos o sitio de estimulación', 'Contacts or stimulation site'),
  tip: tx('Punta del electrodo', 'Electrode tip'), tract: tx('Tractografía', 'Tractography'),
};
