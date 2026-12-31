// Catálogo de /refacciones: piezas de dron del inventario identificado
// (project-files/inventario-drones/Inventario_drones_DJI_Agras_identificado.xlsx).
//
// Solo van piezas con identificación de confianza alta o media. Para agregar una:
//   1. Copia su foto a src/assets/refacciones/ (nombre en minúsculas con guiones)
//      e impórtala abajo.
//   2. Agrega un objeto a `refacciones` con los IDs del inventario (hoja «IDs»),
//      el nombre y el número de parte tal como vienen en el Excel.
// No escribas precio, estado ni cantidad hasta que estén confirmados: la página
// dice «Precio a consultar» y la cotización va por WhatsApp.
import type { ImageMetadata } from 'astro';
import mg1p from '../assets/refacciones/ref-agras-mg1p.jpg';
import bateriasMg from '../assets/refacciones/baterias-mg-12000p.jpg';
import chasisT30 from '../assets/refacciones/ref-chasis-agras-t30.jpg';
import brazosT30 from '../assets/refacciones/ref-brazo-agras-t30.jpg';
import motoresT30 from '../assets/refacciones/ref-motor-t30-10018.jpg';
import barrasT30 from '../assets/refacciones/ref-lanza-aspersion-t30.jpg';
import sobresT30 from '../assets/refacciones/sobres-dji-t30.jpg';
import conectorT from '../assets/refacciones/conector-t-manguera.jpg';
import conectorRecto from '../assets/refacciones/conector-recto-manguera.jpg';
import bateriasTb47d from '../assets/refacciones/ref-bateria-tb47d.jpg';
import panelMicasense from '../assets/refacciones/ref-panel-micasense.jpg';
import cargadorYuneec from '../assets/refacciones/ref-cargador-yuneec-sc3500-3.jpg';
import helicesInspire from '../assets/refacciones/ref-helices-inspire-1.jpg';
import cablesMicasense from '../assets/refacciones/cables-micasense.jpg';
import skydroid from '../assets/refacciones/skydroid-s1-ecs.jpg';
import cargadorGuidance from '../assets/refacciones/cargador-yuneec-guidance.jpg';
import cableFpv from '../assets/refacciones/cable-dji-fpv.jpg';
import cableXt60 from '../assets/refacciones/cable-xt60-banana.jpg';
import conectoresXt90 from '../assets/refacciones/ref-conectores-xt90.jpg';
import moduloPotencia from '../assets/refacciones/modulo-potencia-xt60.jpg';
import tornilleria from '../assets/refacciones/tornilleria-metrica.jpg';

export type Grupo = 'agras-t30' | 'agras-mg1p' | 'inspire-1' | 'otros' | 'generico';

export interface Refaccion {
  /** IDs del inventario (INV-0000). El primero identifica la ficha. */
  ids: string[];
  grupo: Grupo;
  /** Equipo al que pertenece, como en la columna «Equipo asociado». */
  equipo: string;
  nombre: string;
  /** Número de parte o referencia; se omite si el Excel no tiene uno. */
  parte?: string;
  /** Una línea con lo que conviene saber antes de cotizar. */
  nota?: string;
  foto: ImageMetadata;
  /** Texto alternativo de la foto. */
  alt: string;
  /** Si la foto es de producto (no nuestra): tienda de donde viene. La ficha dice «Imagen de referencia». */
  fuente?: { nombre: string; url: string };
  /** Baterías de litio: muestra el aviso de envío. */
  bateria?: boolean;
}

export const grupos: { id: Grupo; titulo: string; lead: string }[] = [
  { id: 'agras-t30', titulo: 'DJI Agras T30', lead: 'Bastidor, brazos, motores, aspersión y sobres de refacción con código DJI.' },
  { id: 'agras-mg1p', titulo: 'DJI Agras MG-1P', lead: 'Un equipo armado de 8 rotores y sus baterías inteligentes.' },
  { id: 'inspire-1', titulo: 'DJI Inspire 1', lead: 'Baterías inteligentes y kits de hélices de liberación rápida.' },
  { id: 'otros', titulo: 'Otros equipos', lead: 'MicaSense, Skydroid, Matrice 100, Yuneec y cables DJI.' },
  { id: 'generico', titulo: 'Electrónica y tornillería', lead: 'Conectores, módulo de potencia y tornillería métrica para armar o reparar.' },
];

export const refacciones: Refaccion[] = [
  // DJI Agras T30
  {
    ids: ['INV-0078'], grupo: 'agras-t30', equipo: 'DJI Agras T30',
    nombre: 'Chasis del Agras T30 con brazos plegables',
    parte: 'Tubos de bastidor BC.AG.SS000406 (frontal) y BC.AG.SS000407 (trasero)',
    nota: 'Se vende por conjunto. Pregunta qué piezas incluye cada chasis.',
    foto: chasisT30, alt: 'Tubo de aluminio del bastidor frontal del DJI Agras T30',
    fuente: { nombre: 'Talos Drones', url: 'https://talosdrones.com/products/dji-agras-t30-front-frame-aluminum-tube' },
  },
  {
    ids: ['INV-0079'], grupo: 'agras-t30', equipo: 'DJI Agras T30',
    nombre: 'Brazos sueltos del Agras T30 (posiciones M1 a M6)',
    parte: 'BC.AG.SS000498 (M1/M4), 499 (M2), 500 (M3), 501 (M5), 502 (M6)',
    nota: 'Confirmamos la posición de cada brazo al cotizar.',
    foto: brazosT30, alt: 'Brazo M1 y M4 del DJI Agras T30',
    fuente: { nombre: 'Talos Drones', url: 'https://talosdrones.com/products/dji-agras-t30-m1-m4-aircraft-arm-middle-front-and-middle-rear' },
  },
  {
    ids: ['INV-0080'], grupo: 'agras-t30', equipo: 'DJI Agras T30',
    nombre: 'Motor 10018 (77 KV) del Agras T30',
    parte: 'BC.AG.SS000381',
    foto: motoresT30, alt: 'Motor 10018 del DJI Agras T30',
    fuente: { nombre: 'Talos Drones', url: 'https://talosdrones.com/products/dji-agras-t30-10018-motor' },
  },
  {
    ids: ['INV-0083'], grupo: 'agras-t30', equipo: 'DJI Agras T30',
    nombre: 'Barras de aspersión con manguera',
    parte: 'Lanzas de aspersión YC.JG.ZS001151, YC.JG.ZS001153 y YC.JG.ZS001154',
    foto: barrasT30, alt: 'Lanza de aspersión del DJI Agras T30 con sus componentes',
    fuente: { nombre: 'United UAV', url: 'https://store.uniteduav.com/products/dji-agras-t30-m2-spray-lance-parts-accessories' },
  },
  {
    ids: ['INV-0008-A', 'INV-0008-B'], grupo: 'agras-t30', equipo: 'DJI Agras T30',
    nombre: 'Sobres de refacción DJI: tuerca del flujómetro y pads de teflón',
    parte: 'YC.JG.ZS000974 (tuerca del flujómetro) y YC.SJ.WS002416 (pad del adaptador de hélice)',
    nota: 'Sobres originales con código DJI.',
    foto: sobresT30, alt: 'Bolsa con sobres de refacción DJI etiquetados',
  },
  {
    ids: ['INV-0033'], grupo: 'agras-t30', equipo: 'Aspersión (compatible con T30)',
    nombre: 'Conector en T para manguera de aspersión',
    nota: 'Genérico, de la misma forma que el conector en Y del T30 (BC.AG.SS000422).',
    foto: conectorT, alt: 'Bolsa con conectores en T para manguera',
  },
  {
    ids: ['INV-0029'], grupo: 'agras-t30', equipo: 'Aspersión (compatible con T30)',
    nombre: 'Conector recto de doble espiga para manguera',
    foto: conectorRecto, alt: 'Bolsa con conectores rectos de espiga para manguera',
  },

  // DJI Agras MG-1P
  {
    ids: ['INV-0089'], grupo: 'agras-mg1p', equipo: 'DJI Agras MG-1P',
    nombre: 'Dron Agras MG-1P armado, 8 rotores y tanque de 10 L',
    nota: 'Modelo por confirmar en la placa (MG-1P o MG-1S). Pregunta por su estado y si se vende completo o por piezas.',
    foto: mg1p, alt: 'Dron DJI Agras MG-1P con baterías y cargador',
    fuente: { nombre: 'Talos Drones', url: 'https://talosdrones.com/products/dji-agras-mg-1p-sprayer-drone-bundle' },
  },
  {
    ids: ['INV-0087'], grupo: 'agras-mg1p', equipo: 'DJI Agras MG-1P',
    nombre: 'Batería inteligente MG-12000P (12000 mAh, 44.4 V)',
    parte: 'MG-12000P',
    foto: bateriasMg, alt: 'Dos baterías inteligentes MG-12000P', bateria: true,
  },

  // DJI Inspire 1
  {
    ids: ['INV-0084'], grupo: 'inspire-1', equipo: 'DJI Inspire 1',
    nombre: 'Batería inteligente TB47D (4500 mAh, 22.2 V, 99.9 Wh)',
    parte: 'TB47D',
    foto: bateriasTb47d, alt: 'Batería inteligente DJI TB47D', bateria: true,
    fuente: { nombre: 'DroneRove', url: 'https://dronerove.com/products/dji-631-matrice-100-tb47d-battery' },
  },
  {
    ids: ['INV-0060'], grupo: 'inspire-1', equipo: 'DJI Inspire 1',
    nombre: 'Kit de instalación de hélices de liberación rápida 1345s',
    parte: 'Inspire 1 Spare Part No. 53',
    nota: 'En su empaque DJI.',
    foto: helicesInspire, alt: 'Piezas del kit de instalación de hélices 1345s del Inspire 1',
    fuente: { nombre: 'Dominion Drones', url: 'https://www.dominiondrones.com/products/inspire-1-part53-1345-propeller-installation-kits-2-pieces-cw-ccw' },
  },

  // Otros equipos
  {
    ids: ['INV-0086'], grupo: 'otros', equipo: 'MicaSense (RedEdge / Altum)',
    nombre: 'Panel de reflectancia calibrado MicaSense',
    parte: 'MicaSense Calibrated Reflectance Panel',
    foto: panelMicasense, alt: 'Panel de reflectancia calibrado MicaSense en su estuche',
    fuente: { nombre: 'DSLRPros', url: 'https://www.dslrpros.com/products/micasense-calibrated-reflectance-panel-2' },
  },
  {
    ids: ['INV-0069'], grupo: 'otros', equipo: 'MicaSense (RedEdge / Altum)',
    nombre: 'Kit de cables de integración MicaSense (UART-CAN, JST-GH)',
    parte: 'MicaSense UART-CAN2',
    nota: 'Con cinta 3M VHB e instructivo.',
    foto: cablesMicasense, alt: 'Bolsa con el kit de cables de integración MicaSense',
  },
  {
    ids: ['INV-0088'], grupo: 'otros', equipo: 'Skydroid S1',
    nombre: 'Sistema de control Skydroid S1 ECS para dron agrícola',
    parte: 'SKYDROID S1 ECS',
    nota: 'En caja.',
    foto: skydroid, alt: 'Caja del sistema de control Skydroid S1 ECS',
  },
  {
    ids: ['INV-0073'], grupo: 'otros', equipo: 'DJI Matrice 100',
    nombre: 'Soportes metálicos de sensores Guidance',
    foto: cargadorGuidance, alt: 'Soportes metálicos del sistema Guidance y un cargador en el piso',
  },
  {
    ids: ['INV-0074'], grupo: 'otros', equipo: 'Yuneec Typhoon Q500',
    nombre: 'Cargador SC3500-3 para baterías LiPo 3S',
    parte: 'YUNEEC SC3500-3',
    foto: cargadorYuneec, alt: 'Cargador Yuneec SC3500-3 para baterías LiPo 3S',
    fuente: { nombre: 'Fumfie', url: 'https://fumfie.com/products/yuneec-q500-sc3500-3-3-5-a-dc-balancing-smart-charger' },
  },
  {
    ids: ['INV-0061'], grupo: 'otros', equipo: 'DJI (modelo por confirmar)',
    nombre: 'Cable DJI de cámara FPV (etiqueta B-FPV)',
    foto: cableFpv, alt: 'Cable DJI de cámara FPV enrollado',
  },

  // Electrónica y tornillería genérica
  {
    ids: ['INV-0044'], grupo: 'generico', equipo: 'Genérico (Pixhawk / ArduPilot)',
    nombre: 'Módulo de potencia con conector XT60',
    foto: moduloPotencia, alt: 'Bolsa con un módulo de potencia y cable XT60',
  },
  {
    ids: ['INV-0054'], grupo: 'generico', equipo: 'Genérico',
    nombre: 'Conectores XT90 con cables',
    parte: 'XT90 (Amass)',
    foto: conectoresXt90, alt: 'Conector XT90 de Amass',
    fuente: { nombre: 'Pyrodrone', url: 'https://pyrodrone.com/products/amass-xt90-connector-male' },
  },
  {
    ids: ['INV-0013'], grupo: 'generico', equipo: 'Genérico',
    nombre: 'Cable de carga XT60 hembra a banana de 4 mm',
    parte: 'XT60 (Amass)',
    foto: cableXt60, alt: 'Cable de carga con conector XT60 y bananas de 4 mm',
  },
  {
    ids: ['INV-0004', 'INV-0017', 'INV-0018', 'INV-0019', 'INV-0020', 'INV-0021', 'INV-0022', 'INV-0024', 'INV-0026', 'INV-0030', 'INV-0038', 'INV-0039', 'INV-0059', 'INV-0070'],
    grupo: 'generico', equipo: 'Genérico',
    nombre: 'Lote de tornillería métrica M2 a M4',
    parte: 'Allen ISO 4762 (M2.5x8, M3x5 a M3x22, M4x8), botón ISO 7380 M2x4 y autorroscante ST3x8',
    nota: 'Por bolsa o en lote.',
    foto: tornilleria, alt: 'Bolsa de tornillos Allen M3x22 etiquetada',
  },
];

/** Mensaje de WhatsApp para cotizar una pieza. */
export const mensajeCotizacion = (r: Refaccion) =>
  `Hola, me interesa la refacción ${r.ids[0]}: ${r.nombre}. ¿Me pueden dar precio y disponibilidad?`;
