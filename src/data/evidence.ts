import { tx, type Txt } from '../lib/i18n';

export type Design = 'rct' | 'trial' | 'cohort' | 'pilot';
export const DESIGN: Record<Design, Txt> = {
  rct: tx('Ensayo aleatorizado', 'Randomized trial'), trial: tx('Ensayo abierto', 'Open-label trial'),
  cohort: tx('Cohorte', 'Cohort'), pilot: tx('Fase 1 o piloto', 'Phase 1 or pilot'),
};
export interface Evidence { ref: string; design: Design; n: number; target: string; result: Txt; harms: Txt }
export interface Disease {
  id: string;
  /** Value of `group` in targets.json. */
  group: string;
  short: Txt;
  DBS: Evidence[];
  FUS: Evidence[];
  headToHead?: Evidence;
  reading: Txt;
}

/** Figures come from the abstract or full text of each publication (read December 2026). */
export const DISEASES: Disease[] = [
  {
    id: 'pd', group: "Parkinson's disease", short: tx('Parkinson', 'Parkinson'),
    DBS: [
      { ref: 'follett2010', design: 'rct', n: 299, target: 'GPi / STN',
        result: tx('GPi y STN mejoraron la función motora por igual (P = 0.50). El grupo STN redujo más la medicación dopaminérgica.', 'GPi and STN improved motor function equally (P = 0.50). The STN group reduced dopaminergic medication more.'),
        harms: tx('Eventos graves en 51% (GPi) y 56% (STN). La depresión empeoró con STN.', 'Serious events in 51% (GPi) and 56% (STN). Depression worsened with STN.') },
      { ref: 'schuepbach2013', design: 'rct', n: 251, target: 'STN',
        result: tx('En complicaciones motoras tempranas, la calidad de vida (PDQ-39) mejoró 8.0 puntos más que con solo tratamiento médico (P = 0.002).', 'In early motor complications, quality of life (PDQ-39) improved 8.0 points more than with medical therapy alone (P = 0.002).'),
        harms: tx('Eventos graves en 54.8% con DBS y 44.1% con tratamiento médico; 17.7% ligados a la cirugía o al dispositivo.', 'Serious events in 54.8% with DBS and 44.1% with medical therapy; 17.7% related to surgery or the device.') },
    ],
    FUS: [
      { ref: 'krishna2023gpi', design: 'rct', n: 94, target: 'GPi',
        result: tx('Respuesta a 3 meses en 69% frente a 32% con procedimiento simulado. De 39 respondedores, 30 mantuvieron la respuesta a 12 meses.', 'Response at 3 months in 69% versus 32% with sham. Of 39 responders, 30 kept the response at 12 months.'),
        harms: tx('Disartria, alteración de la marcha, pérdida del gusto, alteración visual y debilidad facial.', 'Dysarthria, gait disturbance, loss of taste, visual disturbance and facial weakness.') },
      { ref: 'martinezf2020', design: 'rct', n: 40, target: 'STN',
        result: tx('En Parkinson muy asimétrico, la escala motora del lado tratado bajó de 19.9 a 9.9, frente a 18.7 a 17.1 con simulado (diferencia 8.1).', 'In markedly asymmetric disease, the motor score of the treated side fell from 19.9 to 9.9, versus 18.7 to 17.1 with sham (difference 8.1).'),
        harms: tx('Discinesia, debilidad y trastornos del habla y la marcha. Seis pacientes tenían déficits a 12 meses.', 'Dyskinesia, weakness, and speech and gait disturbance. Six patients had deficits at 12 months.') },
      { ref: 'bond2017', design: 'rct', n: 27, target: 'Vim',
        result: tx('En Parkinson con predominio de temblor, mejoría mediana de 62% frente a 22% con simulado (P = 0.04).', 'In tremor-dominant disease, median improvement of 62% versus 22% with sham (P = 0.04).'),
        harms: tx('Dos hemiparesias leves; parestesia orofacial en 20%.', 'Two cases of mild hemiparesis; orofacial paresthesia in 20%.') },
      { ref: 'ikezawa2025', design: 'pilot', n: 9, target: 'PTT',
        result: tx('La escala motora sin medicación bajó de 54.4 a 26.6.', 'The off-medication motor score fell from 54.4 to 26.6.'),
        harms: tx('Un caso de congelamiento de la marcha permanente.', 'One case of permanent freezing of gait.') },
    ],
    reading: tx('Los ensayos de DBS son casi siempre bilaterales, comparan con medicación o entre dianas y miden la enfermedad completa. Los de ultrasonido son en su mayoría unilaterales, comparan con simulado y miden el lado tratado. Sus porcentajes no se pueden restar entre sí.',
      'DBS trials are almost always bilateral, compare with medication or between targets, and measure the whole disease. Ultrasound trials are mostly unilateral, compare with sham and measure the treated side. Their percentages cannot be subtracted from each other.'),
  },
  {
    id: 'et', group: 'Essential tremor', short: tx('Temblor esencial', 'Essential tremor'),
    DBS: [
      { ref: 'schuurman2000', design: 'rct', n: 68, target: 'Vim',
        result: tx('Frente a talamotomía por radiofrecuencia, la función mejoró 4.4 puntos más con DBS. Solo 13 de los 68 pacientes tenían temblor esencial.', 'Compared with radiofrequency thalamotomy, function improved 4.4 points more with DBS. Only 13 of the 68 patients had essential tremor.'),
        harms: tx('Menos efectos adversos que la talamotomía, pero una muerte perioperatoria por hemorragia en el grupo DBS.', 'Fewer adverse effects than thalamotomy, but one perioperative death from haemorrhage in the DBS group.') },
      { ref: 'wharen2017', design: 'trial', n: 127, target: 'Vim',
        result: tx('El temblor de la extremidad tratada mejoró 1.25 puntos en promedio en los 76 pacientes del análisis principal.', 'Tremor in the treated limb improved by 1.25 points on average in the 76 patients of the primary analysis.'),
        harms: tx('Tres infecciones, tres hemorragias intracraneales y tres retiros del dispositivo.', 'Three infections, three intracranial haemorrhages and three device explants.') },
    ],
    FUS: [
      { ref: 'elias2016', design: 'rct', n: 76, target: 'Vim',
        result: tx('El temblor de la mano pasó de 18.1 a 9.6 a 3 meses, frente a 16.0 a 15.8 con simulado (diferencia 8.3).', 'Hand tremor went from 18.1 to 9.6 at 3 months, versus 16.0 to 15.8 with sham (difference 8.3).'),
        harms: tx('Alteración de la marcha en 36% y parestesias en 38%. A 12 meses persistían en 9% y 14%.', 'Gait disturbance in 36% and paresthesia in 38%. At 12 months they persisted in 9% and 14%.') },
      { ref: 'cosgrove2023', design: 'cohort', n: 40, target: 'Vim',
        result: tx('Seguimiento a 5 años de 40 participantes: el temblor postural seguía 73.1% por debajo del inicial.', 'Five-year follow-up of 40 participants: postural tremor remained 73.1% below baseline.'),
        harms: tx('Sin complicaciones progresivas ni tardías.', 'No progressive or delayed complications.') },
      { ref: 'kaplitt2024', design: 'trial', n: 51, target: 'Vim',
        result: tx('Segundo lado escalonado: el temblor bajó de 17.4 a 6.4 a 3 meses (66%).', 'Staged second side: tremor fell from 17.4 to 6.4 at 3 months (66%).'),
        harms: tx('A 12 meses persistían ataxia (6), entumecimiento (8) y disartria (7).', 'At 12 months ataxia (6), numbness (8) and dysarthria (7) persisted.') },
    ],
    headToHead: { ref: 'sarica2025', design: 'cohort', n: 41, target: 'Vim',
      result: tx('Comparación retrospectiva de tratamiento bilateral en un centro (DBS 22, ultrasonido 19). La escala de temblor bajó de 58.8 a 25.0 con DBS y de 56.3 a 24.2 con ultrasonido, sin diferencia entre grupos.', 'Retrospective comparison of bilateral treatment at one centre (DBS 22, ultrasound 19). The tremor score fell from 58.8 to 25.0 with DBS and from 56.3 to 24.2 with ultrasound, with no difference between groups.'),
      harms: tx('Sin efectos adversos: 41% con DBS y 32% con ultrasonido. Marcha y disartria en 36% cada una con DBS; marcha 32%, alteración del gusto 26% y disartria 16% con ultrasonido. Todos de grado 1 o 2.', 'Free of adverse effects: 41% with DBS and 32% with ultrasound. Gait and dysarthria in 36% each with DBS; gait 32%, taste disturbance 26% and dysarthria 16% with ultrasound. All grade 1 or 2.') },
    reading: tx('Es la única enfermedad de esta lista con una comparación de ambas técnicas en el mismo centro, pero es retrospectiva y pequeña. No encontrar diferencia en 41 personas no demuestra que sean equivalentes.',
      'It is the only disease in this list with both techniques compared at the same centre, but the study is retrospective and small. Finding no difference in 41 people does not prove that they are equivalent.'),
  },
  {
    id: 'dyt', group: 'Dystonia', short: tx('Distonía', 'Dystonia'),
    DBS: [
      { ref: 'volkmann2014', design: 'rct', n: 62, target: 'GPi',
        result: tx('En distonía cervical, la gravedad (TWSTRS) bajó 5.1 puntos frente a 1.3 con estimulación simulada (diferencia 3.8).', 'In cervical dystonia, severity (TWSTRS) fell 5.1 points versus 1.3 with sham stimulation (difference 3.8).'),
        harms: tx('Efectos adversos en 34% con DBS y 30% con simulado durante la fase cegada.', 'Adverse effects in 34% with DBS and 30% with sham during the blinded phase.') },
    ],
    FUS: [
      { ref: 'horisawa2025', design: 'pilot', n: 10, target: 'PTT',
        result: tx('En distonía cervical, la escala TWSTRS bajó 43.4% a 6 meses, sin grupo de control.', 'In cervical dystonia, the TWSTRS score fell 43.4% at 6 months, with no control group.'),
        harms: tx('Menor destreza manual en 3 y aumento de peso en 2.', 'Reduced hand dexterity in 3 and weight gain in 2.') },
      { ref: 'peters2024', design: 'cohort', n: 24, target: 'Vim',
        result: tx('En temblor distónico, el temblor de la mano bajó 61% a 24 meses. Mide el temblor, no la distonía.', 'In dystonic tremor, hand tremor fell 61% at 24 months. It measures tremor, not dystonia.'),
        harms: tx('El resumen no informa efectos adversos.', 'The abstract does not report adverse effects.') },
    ],
    reading: tx('Las dos técnicas no están en la misma etapa: DBS del GPi tiene un ensayo con simulado, el ultrasonido solo un piloto abierto de 10 personas. Las escalas son parecidas, los diseños no.',
      'The two techniques are not at the same stage: GPi DBS has a sham-controlled trial, ultrasound only an open pilot in 10 people. The scales are similar, the designs are not.'),
  },
  {
    id: 'epi', group: 'Epilepsy', short: tx('Epilepsia', 'Epilepsy'),
    DBS: [
      { ref: 'fisher2010', design: 'rct', n: 110, target: 'ANT',
        result: tx('Las crisis bajaron 40.4% en mediana frente a 14.5% sin estimulación. A 2 años la reducción fue de 56%, con 54% de respondedores.', 'Seizures fell by a median of 40.4% versus 14.5% without stimulation. At 2 years the reduction was 56%, with 54% responders.'),
        harms: tx('Más reportes de depresión y problemas de memoria con estimulación. Sin hemorragias sintomáticas.', 'More reports of depression and memory problems with stimulation. No symptomatic haemorrhage.') },
    ],
    FUS: [
      { ref: 'krishna2023ant', design: 'pilot', n: 2, target: 'ANT',
        result: tx('Un paciente quedó sin crisis a 12 meses; el otro pasó de 90 a 100 crisis al mes a entre 3 y 6.', 'One patient was seizure-free at 12 months; the other went from 90 to 100 seizures a month to between 3 and 6.'),
        harms: tx('Deterioro cognitivo en uno de los dos.', 'Cognitive decline in one of the two.') },
      { ref: 'su2026', design: 'pilot', n: 4, target: 'ANT +',
        result: tx('Reporte preliminar con dianas distintas en cada paciente.', 'Preliminary report with different targets in each patient.'),
        harms: tx('Serie demasiado pequeña para estimar riesgos.', 'Series too small to estimate risk.') },
    ],
    reading: tx('Con seis pacientes publicados aquí, el ultrasonido en epilepsia es una prueba de viabilidad. No permite estimar eficacia.',
      'With six published patients here, ultrasound for epilepsy is a feasibility test. It cannot estimate efficacy.'),
  },
  {
    id: 'ocd', group: 'Obsessive-compulsive disorder', short: tx('TOC', 'OCD'),
    DBS: [
      { ref: 'luyten2016', design: 'rct', n: 24, target: 'ALIC / BNST',
        result: tx('Ensayo cruzado: 17 de los 24 pacientes completaron la comparación cegada, con menos síntomas durante la estimulación.', 'Crossover trial: 17 of the 24 patients completed the blinded comparison, with fewer symptoms during stimulation.'),
        harms: tx('El resumen la describe como segura, sin cifras.', 'The abstract describes it as safe, without figures.') },
      { ref: 'mosley2021', design: 'rct', n: 9, target: 'BNST',
        result: tx('Diferencia de 4.9 puntos frente a simulado (p = 0.025). Siete de nueve respondieron en la fase abierta.', 'Difference of 4.9 points versus sham (p = 0.025). Seven of nine responded in the open phase.'),
        harms: tx('Dos eventos graves ligados al dispositivo.', 'Two serious device-related events.') },
    ],
    FUS: [
      { ref: 'davidson2020', design: 'pilot', n: 12, target: 'ALIC',
        result: tx('Capsulotomía: respondieron 4 de 6 pacientes con TOC y 2 de 6 con depresión mayor.', 'Capsulotomy: 4 of 6 patients with OCD and 2 of 6 with major depression responded.'),
        harms: tx('Sin eventos graves en esta serie.', 'No serious events in this series.') },
    ],
    reading: tx('Todas las series son pequeñas. DBS cuenta con comparaciones cegadas; la capsulotomía con ultrasonido, con un estudio de fase 1 sin grupo de control.',
      'All series are small. DBS has blinded comparisons; ultrasound capsulotomy has a phase 1 study with no control group.'),
  },
];
/** What differs between the techniques regardless of disease. */
export const NATURE: { topic: Txt; DBS: Txt; FUS: Txt }[] = [
  { topic: tx('Qué deja en el cerebro', 'What it leaves in the brain'), DBS: tx('Un electrodo implantado y un generador', 'An implanted lead and a generator'), FUS: tx('Una lesión térmica, sin implante', 'A thermal lesion, with no implant') },
  { topic: tx('¿Se puede ajustar?', 'Can it be adjusted?'), DBS: tx('Sí. Se reprograma o se apaga', 'Yes. It can be reprogrammed or switched off'), FUS: tx('No. La lesión es permanente', 'No. The lesion is permanent') },
  { topic: tx('Acceso', 'Access'), DBS: tx('Trépano e inserción del electrodo', 'Burr hole and lead insertion'), FUS: tx('A través del cráneo, sin incisión', 'Through the skull, with no incision') },
  { topic: tx('Qué mide su coordenada', 'What its coordinate measures'), DBS: tx('Un contacto, una punta o un mapa de estimulación', 'A contact, a tip or a stimulation map'), FUS: tx('Un mapa de lesiones', 'A lesion map') },
];
