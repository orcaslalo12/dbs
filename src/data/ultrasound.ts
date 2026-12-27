import { tx, type Txt } from '../lib/i18n';

export interface SdrBand { min: number; max: number; name: Txt; text: Txt }
/** Bands used by D'Souza et al. (189 patients); label wording from FDA P150038/S037. */
export const SDR_BANDS: SdrBand[] = [
  { min: 0, max: 0.4, name: tx('Menor de 0.40', 'Below 0.40'),
    text: tx('El etiquetado de EE. UU. lo pone como contraindicación. En la serie de 189 pacientes, 11% estaba aquí: la mejoría media fue de 49% y no hubo eventos graves, aunque costó más alcanzar la temperatura. Un metaanálisis posterior (505 pacientes) no encontró diferencia de temblor frente a valores más altos.',
      'US labelling lists it as a contraindication. In the series of 189 patients, 11% were here: mean improvement was 49% with no severe events, although reaching the temperature was harder. A later meta-analysis (505 patients) found no difference in tremor compared with higher values.') },
  { min: 0.4, max: 0.45, name: tx('0.40 a 0.44', '0.40 to 0.44'),
    text: tx('Zona intermedia. La mejoría media en la serie fue de 63%, sin diferencia significativa con los otros grupos. Alcanzar 54 °C fue menos frecuente que con 0.45 o más.',
      'Intermediate zone. Mean improvement in the series was 63%, with no significant difference from the other groups. Reaching 54 °C was less frequent than at 0.45 or above.') },
  { min: 0.45, max: 1, name: tx('0.45 o más', '0.45 or above'),
    text: tx('El cráneo deja pasar mejor el haz y es más fácil llegar a 54 °C. La mejoría media fue de 58%. El procedimiento es más eficiente, pero el resultado clínico no fue significativamente mejor.',
      'The skull lets more of the beam through and 54 °C is easier to reach. Mean improvement was 58%. The procedure is more efficient, but the clinical result was not significantly better.') },
];

export const REVIEW: { title: Txt; items: Txt[] }[] = [
  { title: tx('Resonancia magnética', 'Magnetic resonance'), items: [
    tx('Implantes o condiciones incompatibles con la resonancia', 'Implants or conditions incompatible with MRI'),
    tx('Incapacidad para permanecer quieto durante el tratamiento', 'Inability to stay still during treatment')] },
  { title: tx('Cráneo y cerebro', 'Skull and brain'), items: [
    tx('Relación de densidad del cráneo global menor de 0.40 en la tomografía', 'Overall skull density ratio below 0.40 on screening CT'),
    tx('Enfermedad cerebrovascular', 'Cerebrovascular disease'), tx('Tumor cerebral', 'Brain tumour')] },
  { title: tx('Sangrado', 'Bleeding'), items: [
    tx('Trastorno hemorrágico o de coagulación', 'Bleeding or clotting disorder'),
    tx('Anticoagulantes en el mes previo', 'Anticoagulants within the previous month')] },
  { title: tx('Estado general', 'General condition'), items: [
    tx('Embarazo', 'Pregnancy'), tx('Enfermedad renal avanzada o diálisis', 'Advanced kidney disease or dialysis'),
    tx('Cardiopatía inestable o hipertensión grave', 'Unstable cardiac status or severe hypertension'),
    tx('Enfermedad psiquiátrica inestable o abuso de sustancias', 'Unstable psychiatric disease or substance abuse')] },
  { title: tx('Antes de tratar el segundo lado', 'Before treating the second side'), items: [
    tx('Problemas moderados o graves de deglución, habla o marcha después del primero', 'Moderate or severe swallowing, speech or gait problems after the first'),
    tx('Intervalo menor de 6 meses en la tractotomía palidotalámica', 'Less than 6 months between sides in pallidothalamic tractotomy')] },
];

export const STEPS: { title: Txt; text: Txt }[] = [
  { title: tx('Llegada sin medicación', 'Arrival off medication'), text: tx('El paciente suele llegar sin su medicación, para que el síntoma sea visible y se pueda evaluar durante el tratamiento.', 'The patient usually arrives off medication, so that the symptom is visible and can be assessed during treatment.') },
  { title: tx('Tomografía del cráneo', 'Skull CT'), text: tx('Se mide la forma y la densidad del cráneo. De aquí sale la relación de densidad.', 'The shape and density of the skull are measured. The density ratio comes from this scan.') },
  { title: tx('Preparación', 'Preparation'), text: tx('Se rasura la cabeza y se colocan vía intravenosa, sonda urinaria y medias de compresión.', 'The head is shaved, and an intravenous line, urinary catheter and compression stockings are placed.') },
  { title: tx('Marco y domo frío', 'Frame and cooling dome'), text: tx('Un marco estereotáctico fija la cabeza. Una membrana con agua fría la acopla al transductor y protege la piel.', 'A stereotactic frame fixes the head. A membrane with cold water couples it to the transducer and protects the skin.') },
  { title: tx('Planeación en resonancia', 'MRI planning'), text: tx('Se localiza la diana en las imágenes del propio paciente. Un atlas como este no reemplaza ese paso.', 'The target is located on the patient’s own images. An atlas like this one does not replace that step.') },
  { title: tx('Sonicaciones de prueba', 'Test sonications'), text: tx('Se aplica poca energía para comprobar dónde se calienta el tejido y qué siente el paciente.', 'Low energy is applied to check where the tissue heats up and what the patient feels.') },
  { title: tx('Sonicaciones de tratamiento', 'Treatment sonications'), text: tx('La energía sube por pasos hasta producir la lesión. El paciente está despierto y se explora después de cada aplicación.', 'Energy rises in steps until the lesion forms. The patient is awake and is examined after each application.') },
  { title: tx('Recuperación', 'Recovery'), text: tx('Se retira el marco y se observa al paciente. La guía estima de 1 a 3 horas de tratamiento.', 'The frame is removed and the patient is observed. The guide estimates 1 to 3 hours of treatment.') },
];

export const APPROVALS: { date: Txt; text: Txt; target: string }[] = [
  { date: tx('Julio de 2016', 'July 2016'), text: tx('Temblor esencial, un lado', 'Essential tremor, one side'), target: 'fus-vim-et' },
  { date: tx('Diciembre de 2018', 'December 2018'), text: tx('Parkinson con predominio de temblor', 'Tremor-dominant Parkinson’s disease'), target: 'fus-vim-tdpd' },
  { date: tx('Octubre de 2021', 'October 2021'), text: tx('Palidotomía en Parkinson avanzado', 'Pallidotomy in advanced Parkinson’s disease'), target: 'fus-gpi-pd' },
  { date: tx('Diciembre de 2022', 'December 2022'), text: tx('Temblor esencial, segundo lado escalonado', 'Essential tremor, staged second side'), target: 'fus-vim-et' },
  { date: tx('Julio de 2025', 'July 2025'), text: tx('Tractotomía palidotalámica en Parkinson', 'Pallidothalamic tractotomy in Parkinson’s disease'), target: 'fus-ptt-pd' },
];
