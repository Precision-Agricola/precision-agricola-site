/**
 * Biofábrica 2.0 — Leads y Ventas
 *
 * Lee las respuestas crudas del formulario y las convierte en una hoja de
 * trabajo con columnas de verdad, puntaje de intención de compra y
 * seguimiento post venta.
 *
 * La hoja de respuestas NO se toca: se lee y se copia. Así los endpoints
 * viejos que siguen escribiendo ahí no rompen nada.
 *
 * INSTALACIÓN
 *   1. Extensiones → Apps Script
 *   2. Pega este archivo completo, reemplazando lo que haya
 *   3. Revisa CONFIG aquí abajo
 *   4. Ejecuta la función  instalar
 *   5. Recarga la hoja: aparece el menú "Biofábrica"
 */

const CONFIG = {
  // Hoja donde caen las respuestas del formulario. Es de solo lectura para
  // este script. Si algún día cambia el formulario, actualiza este id.
  ORIGEN_ID: '1VHa90-2EhdV94lhUTa5tak-YV9hWCkhBT2NdT_T7DYY',

  // Cada cuántos días toca mantenimiento. Ajústalo a lo que ofrezca Servicio:
  // 180 es un supuesto mío, no un dato que me hayan dado.
  DIAS_MANTENIMIENTO: 180,

  // Cuántos días sin contactar antes de que un lead se marque como frío.
  DIAS_LEAD_FRIO: 7,

  // Correo que recibe un aviso en cuanto llega cada lead. Vacío = sin aviso.
  // Después de llenarlo, ejecuta una vez «activarAvisoInmediato» (o el menú
  // Biofábrica).
  AVISO_CORREO: 'precisionagricolamx@gmail.com',

  // Copias del aviso, separadas por comas. Vacío = sin copia.
  AVISO_COPIA: ''
};

const HOJA_LEADS  = 'Leads';
const HOJA_VENTAS = 'Ventas';
const HOJA_TABLERO = 'Tablero';

const COLUMNAS_LEADS = [
  'Fecha', 'Puntaje', 'Prioridad', 'Etapa', 'Vendedor', 'Próximo contacto',
  'Nombre', 'WhatsApp', 'Correo', 'Rancho o empresa', 'Ubicación', 'Estado', 'País',
  'Cultivos', 'Superficie (ha)', 'Práctica actual', 'Gasto MXN/ha/mes',
  'Meses activos', 'Gasto anual MXN',
  'Problema principal', 'Todos los problemas',
  'Ruta', 'Cepas sugeridas', 'Monitoreo', 'Litros pedidos', 'Total cotizado MXN', 'Recuperación (meses)',
  'Forma de pago', 'Interés financiamiento',
  'Origen', 'Notas', 'ID',
  'Recomendación calculada', 'Etapas del cultivo', 'Meses con gasto',
  'Gasto anual MXN/ha', 'Ahorro anual estimado MXN/ha', 'Ahorro anual total estimado MXN'
];

const COLUMNAS_VENTAS = [
  'Fecha de venta', 'Cliente', 'WhatsApp', 'Estado', 'Cultivos',
  'Equipo vendido', 'Monto MXN', 'Forma de pago',
  'Días desde la venta', 'Último mantenimiento', 'Próximo mantenimiento',
  'Días para mantenimiento', 'Semáforo', 'Estatus', 'Observaciones', 'ID lead'
];

/* ───────────────────────── Menú ───────────────────────── */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Biofábrica')
    .addItem('Sincronizar leads', 'sincronizar')
    .addItem('Actualizar formato y reparar datos', 'mejorarHoja')
    .addItem('Marcar fila como venta', 'marcarVenta')
    .addItem('Activar aviso inmediato por correo', 'activarAvisoInmediato')
    .addSeparator()
    .addItem('Borrar ventas duplicadas', 'limpiarVentasDuplicadas')
    .addSeparator()
    .addItem('Reinstalar estructura', 'instalar')
    .addToUi();
}

/* ─────────────────── Construcción inicial ─────────────────── */

function instalar() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const leads = prepararHoja_(ss, HOJA_LEADS, COLUMNAS_LEADS);
  const ventas = prepararHoja_(ss, HOJA_VENTAS, COLUMNAS_VENTAS);
  prepararTablero_(ss);

  // La primera hoja vacía que trae todo archivo nuevo estorba
  const sobrante = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1') || ss.getSheetByName('Hoja1');
  if (sobrante && ss.getSheets().length > 1) ss.deleteSheet(sobrante);

  // Listas desplegables: que nadie escriba la etapa a mano
  aplicarLista_(leads, 'Etapa', ['Nuevo', 'Contactado', 'Cotizado', 'Negociación', 'Ganado', 'Perdido']);
  aplicarLista_(ventas, 'Estatus', ['Instalado', 'En operación', 'Requiere servicio', 'Inactivo']);

  formatoNumero_(leads, ['Meses activos', 'Puntaje'], '0');
  formatoNumero_(leads, ['Superficie (ha)', 'Recuperación (meses)', 'Litros pedidos'], '0.##');
  formatoNumero_(leads, ['Gasto MXN/ha/mes', 'Gasto anual MXN', 'Total cotizado MXN'], '$#,##0');
  formatoNumero_(ventas, ['Monto MXN'], '$#,##0');
  formatoNumero_(ventas, ['Días desde la venta', 'Días para mantenimiento'], '0');

  colorearPrioridad_(leads);
  colorearSemaforo_(ventas);

  ss.setActiveSheet(leads);
  SpreadsheetApp.getUi().alert(
    'Estructura lista.\n\n' +
    'Ahora usa «Biofábrica → Sincronizar leads» para traer las respuestas.\n\n' +
    'Recuerda revisar DIAS_MANTENIMIENTO en el script: puse 180 como supuesto.'
  );
}

function prepararHoja_(ss, nombre, columnas) {
  let h = ss.getSheetByName(nombre);
  if (!h) h = ss.insertSheet(nombre);
  validarEncabezados_(h, columnas);
  if (nombre === HOJA_LEADS && h.getLastRow()) {
    const anteriores = h.getRange(1, 1, 1, h.getLastColumn()).getValues()[0];
    if (anteriores.indexOf('Litros pedidos') === -1) {
      h.insertColumnsBefore(columnas.indexOf('Litros pedidos') + 1, 1);
    }
  }
  if (h.getMaxColumns() < columnas.length) {
    h.insertColumnsAfter(h.getMaxColumns(), columnas.length - h.getMaxColumns());
  }
  h.getRange(1, 1, 1, columnas.length).setValues([columnas]);
  h.getRange(1, 1, 1, columnas.length)
    .setFontWeight('bold').setBackground('#1a3c2a').setFontColor('#ffffff')
    .setVerticalAlignment('middle').setWrap(true);
  h.setFrozenRows(1);
  h.setRowHeight(1, 42);
  formatoLectura_(h, columnas);
  return h;
}

/** Admite los esquemas históricos de 31/32 columnas y el actual. */
function validarEncabezados_(hoja, columnas) {
  if (!hoja.getLastRow()) return;
  const actuales = hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0];
  const permitidos = [columnas];
  if (hoja.getName() === HOJA_LEADS) {
    permitidos.push(columnas.slice(0, 32), columnas.slice(0, 32).filter(c => c !== 'Litros pedidos'));
  }
  if (!permitidos.some(esquema => actuales.length === esquema.length && actuales.every((c, i) => c === esquema[i]))) {
    throw new Error('Encabezados inesperados en ' + hoja.getName() + '. No se modificaron sus datos.');
  }
}

function formatoLectura_(hoja, columnas) {
  const n = Math.max(hoja.getMaxRows() - 1, 1);
  hoja.getRange(2, 1, n, columnas.length).setVerticalAlignment('top').setWrap(true);
  hoja.setColumnWidths(1, columnas.length, 150);
  const anchos = { Nombre: 210, Cliente: 210, Correo: 250, WhatsApp: 160,
    'Rancho o empresa': 220, 'Ubicación': 240, Cultivos: 200,
    'Problema principal': 260, 'Todos los problemas': 300, 'Cepas sugeridas': 300,
    'Etapas del cultivo': 280, 'Meses con gasto': 230, Notas: 300,
    Observaciones: 300, 'Equipo vendido': 280, ID: 260, 'ID lead': 260 };
  columnas.forEach((nombre, i) => {
    hoja.setColumnWidth(i + 1, anchos[nombre] || 150);
    const rango = hoja.getRange(2, i + 1, n, 1);
    if (/Fecha|contacto|mantenimiento/.test(nombre) && !/Días/.test(nombre)) rango.setNumberFormat('dd/mm/yyyy');
    if (/MXN/.test(nombre)) rango.setNumberFormat('$#,##0.00');
    if (/^(WhatsApp|ID|ID lead)$/.test(nombre)) rango.setNumberFormat('@');
    if (/^(Superficie \(ha\)|Recuperación \(meses\)|Litros pedidos)$/.test(nombre)) rango.setNumberFormat('0.##');
  });
  if (hoja.getLastRow() > 1) hoja.autoResizeRows(2, hoja.getLastRow() - 1);
  const filtro = hoja.getFilter();
  if (filtro && (filtro.getRange().getNumColumns() !== columnas.length || filtro.getRange().getNumRows() !== hoja.getMaxRows())) {
    const criterios = columnas.map((c, i) => i < filtro.getRange().getNumColumns() ? filtro.getColumnFilterCriteria(i + 1) : null);
    filtro.remove();
    const nuevo = hoja.getRange(1, 1, hoja.getMaxRows(), columnas.length).createFilter();
    criterios.forEach((c, i) => { if (c) nuevo.setColumnFilterCriteria(i + 1, c); });
  } else if (!filtro) hoja.getRange(1, 1, hoja.getMaxRows(), columnas.length).createFilter();
}

function prepararTablero_(ss) {
  let t = ss.getSheetByName(HOJA_TABLERO);
  if (!t) t = ss.insertSheet(HOJA_TABLERO);
  t.clear();

  const sep = separadorDeArgumentos_(t);

  /* Las referencias salen de las constantes, no de letras escritas a mano:
     si manana se agrega una columna, el tablero no queda apuntando a otra. */
  const L = (n) => 'Leads!' + columnaLetra_(COLUMNAS_LEADS.indexOf(n) + 1) + '2:' +
                   columnaLetra_(COLUMNAS_LEADS.indexOf(n) + 1);
  const V = (n) => 'Ventas!' + columnaLetra_(COLUMNAS_VENTAS.indexOf(n) + 1) + '2:' +
                   columnaLetra_(COLUMNAS_VENTAS.indexOf(n) + 1);
  const fn = (nombre, args) => nombre + '(' + args.join(sep) + ')';

  const filas = [
    ['Biofábrica 2.0 — Tablero', null, null],
    ['', null, null],
    ['Leads totales',              '=' + fn('COUNTA', [L('Fecha')]),
     (l, v) => l.length],
    ['Prioridad alta',             '=' + fn('COUNTIF', [L('Prioridad'), '"Alta"']),
     (l, v) => l.filter(f => f['Prioridad'] === 'Alta').length],
    ['Sin contactar',              '=' + fn('COUNTIF', [L('Etapa'), '"Nuevo"']),
     (l, v) => l.filter(f => f['Etapa'] === 'Nuevo').length],
    ['Valor cotizado en pipeline', '=' + fn('SUMIF', [L('Etapa'), '"<>Perdido"', L('Total cotizado MXN')]),
     (l, v) => l.filter(f => f['Etapa'] !== 'Perdido').reduce((a, f) => a + (Number(f['Total cotizado MXN']) || 0), 0)],
    ['', null, null],
    ['Ventas cerradas',            '=' + fn('COUNTA', [V('Fecha de venta')]),
     (l, v) => v.length],
    ['Monto vendido',              '=' + fn('SUM', [V('Monto MXN')]),
     (l, v) => v.reduce((a, f) => a + (Number(f['Monto MXN']) || 0), 0)],
    ['Equipos por atender',        '=' + fn('COUNTIF', [V('Semáforo'), '"Vencido"']) + '+' +
                                          fn('COUNTIF', [V('Semáforo'), '"Por vencer"']),
     (l, v) => v.filter(f => f['Semáforo'] === 'Vencido' || f['Semáforo'] === 'Por vencer').length],
    ['', null, null],
    ['Última sincronización', null, null]
  ];

  filas.forEach((f, i) => {
    t.getRange(i + 1, 1).setValue(f[0]);
    if (f[1]) t.getRange(i + 1, 2).setFormula(f[1]);
  });

  /* Verificar en vez de confiar: si alguna formula quedo en #ERROR pese al
     separador detectado, se calcula el numero aqui y se escribe plano. Vale
     mas un tablero fijo que se relee al sincronizar, que uno roto. */
  const fallidas = [];
  filas.forEach((f, i) => {
    if (!f[1]) return;
    const celda = t.getRange(i + 1, 2);
    if (String(celda.getValue()).indexOf('#') === 0) fallidas.push(i);
  });
  if (fallidas.length) {
    const leads = filasComoObjetos_(ss.getSheetByName(HOJA_LEADS), COLUMNAS_LEADS);
    const ventas = filasComoObjetos_(ss.getSheetByName(HOJA_VENTAS), COLUMNAS_VENTAS);
    fallidas.forEach(i => t.getRange(i + 1, 2).setValue(filas[i][2](leads, ventas)));
    t.getRange(13, 1).setValue('Nota: el tablero quedó con números fijos, no con fórmulas. ' +
                               'Se actualiza cada vez que sincronizas.');
    t.getRange(13, 1).setFontColor('#7f6000').setFontStyle('italic');
  }

  t.getRange(1, 1).setFontSize(16).setFontWeight('bold').setFontColor('#1a3c2a');
  t.getRange(3, 1, 9, 1).setFontWeight('bold');
  t.getRange(6, 2).setNumberFormat('$#,##0');
  t.getRange(9, 2).setNumberFormat('$#,##0');
  t.setColumnWidth(1, 260);
  t.setColumnWidth(2, 160);
}

/**
 * Apps Script escribe las formulas en el idioma de la hoja: donde el separador
 * de argumentos es ";", una formula con comas queda en #ERROR!. En vez de
 * deducirlo del locale, se prueba con una suma y se ve que sale.
 */
function separadorDeArgumentos_(hoja) {
  const celda = hoja.getRange(1, 12);   // fuera de lo que se muestra
  celda.setFormula('=SUM(1,1)');
  const sep = celda.getValue() === 2 ? ',' : ';';
  celda.clearContent();
  PropertiesService.getDocumentProperties().setProperty('separador', sep);
  return sep;
}

/** El separador ya averiguado. Se sondea la primera vez y se guarda. */
function separador_() {
  const props = PropertiesService.getDocumentProperties();
  const guardado = props.getProperty('separador');
  if (guardado) return guardado;
  /* Se sondea en el Tablero: Leads y Ventas quedan recortadas a sus columnas
     y no tienen una celda libre donde escribir la prueba. */
  const t = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJA_TABLERO);
  return t ? separadorDeArgumentos_(t) : ',';
}

/** Las filas de una hoja como objetos {columna: valor}, para calcular en JS. */
function filasComoObjetos_(hoja, columnas) {
  if (!hoja) return [];
  const n = hoja.getLastRow() - 1;
  if (n < 1) return [];
  return hoja.getRange(2, 1, n, columnas.length).getValues().map(fila => {
    const o = {};
    columnas.forEach((c, i) => { o[c] = fila[i]; });
    return o;
  });
}

/* ─────────────── Traer y parsear las respuestas ─────────────── */

function sincronizar() {
  const resultado = actualizarLeads_(false);
  const mensaje = resultado.nuevos
    ? 'Se agregaron ' + resultado.nuevos + ' lead(s).'
    : 'La hoja está al día: no hay respuestas nuevas por importar.';
  SpreadsheetApp.getUi().alert(mensaje + '\n\nTotal en Leads: ' + resultado.total +
    '.\nLos registros se ordenan por puntaje, no por fecha. Busca por nombre o correo en la pestaña Leads.');
}

/** Respalda las pestañas antes de reparar y conserva el seguimiento comercial. */
function mejorarHoja() {
  const resultado = actualizarLeads_(true);
  console.log(JSON.stringify(resultado));
  return resultado;
}

/** Diagnóstico sin nombres, teléfonos, correos ni contenido libre de clientes. */
function diagnosticarHoja() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const leads = ss.getSheetByName(HOJA_LEADS);
  const datos = leads.getDataRange().getValues();
  const columnas = datos[0];
  const origen = hojaDeRespuestas_(SpreadsheetApp.openById(CONFIG.ORIGEN_ID)).getDataRange().getValues();
  const porOrigen = {};
  datos.slice(1).forEach(f => { const o = f[columnas.indexOf('Origen')]; porOrigen[o] = (porOrigen[o] || 0) + 1; });
  const errores = ss.getSheetByName(HOJA_TABLERO).getDataRange().getDisplayValues().flat().filter(v => /^#(REF!|ERROR!|VALUE!|DIV\/0!|NAME\?|N\/A|NUM!)/.test(v));
  const porId = {};
  datos.slice(1).forEach(f => { porId[f[columnas.indexOf('ID')]] = f; });
  let diferenciasCaptura = 0;
  origen.slice(1).filter(f => f[0]).forEach(f => {
    const id = generarId_(f, origen[0].map(String));
    const esperado = construirLead_(f, origen[0].map(String), id);
    if (esperado[COLUMNAS_LEADS.indexOf('Origen')] !== 'Embudo /biofabrica') return;
    const actual = porId[id];
    COLUMNAS_LEADS.forEach((c, j) => {
      if (['Etapa', 'Vendedor', 'Próximo contacto', 'Notas'].indexOf(c) !== -1) return;
      if (!actual || String(actual[columnas.indexOf(c)]) !== String(esperado[j])) diferenciasCaptura++;
    });
  });
  const respaldos = ss.getSheets().filter(h => /^Respaldo Leads /.test(h.getName())).sort((a, b) => b.getName().localeCompare(a.getName()));
  let diferenciasSeguimiento = null;
  let ventasConservadas = null;
  let diferenciasVentas = [];
  if (respaldos.length) {
    diferenciasSeguimiento = 0;
    const antes = respaldos[0].getDataRange().getValues();
    antes.slice(1).forEach(f => {
      const actual = porId[f[antes[0].indexOf('ID')]];
      ['Etapa', 'Vendedor', 'Próximo contacto', 'Notas'].forEach(c => {
        if (!actual || String(actual[columnas.indexOf(c)]) !== String(f[antes[0].indexOf(c)])) diferenciasSeguimiento++;
      });
    });
    const copiaVentas = ss.getSheetByName(respaldos[0].getName().replace('Respaldo Leads ', 'Respaldo Ventas '));
    const ventas = ss.getSheetByName(HOJA_VENTAS);
    if (copiaVentas && ventas) {
      // TODAY() puede recalcularse al copiar: comparar fórmulas, no su caché.
      const contenido = hoja => {
        const rango = hoja.getDataRange();
        const formulas = rango.getFormulas();
        return rango.getValues().map((f, i) => f.map((v, j) => formulas[i][j] ||
          (COLUMNAS_VENTAS[j] === 'WhatsApp' ? String(v) : v)));
      };
      const antesVentas = contenido(copiaVentas), despuesVentas = contenido(ventas);
      ventasConservadas = JSON.stringify(antesVentas) === JSON.stringify(despuesVentas);
      antesVentas.forEach((fila, i) => fila.forEach((valor, j) => {
        const actual = (despuesVentas[i] || [])[j];
        if (JSON.stringify(valor) !== JSON.stringify(actual)) diferenciasVentas.push({ fila: i + 1, columna: COLUMNAS_VENTAS[j],
          tipoAntes: Object.prototype.toString.call(valor), tipoDespues: Object.prototype.toString.call(actual),
          formulaAntes: typeof valor === 'string' && valor.startsWith('='), formulaDespues: typeof actual === 'string' && actual.startsWith('=') });
      }));
    }
  }
  const resultado = { filas: datos.length - 1, columnas: columnas, respuestas: origen.length - 1, porOrigen: porOrigen, erroresTablero: errores.length,
    diferenciasCaptura: diferenciasCaptura, diferenciasSeguimiento: diferenciasSeguimiento, ventasConservadas: ventasConservadas,
    idsDuplicados: datos.length - 1 - Object.keys(porId).length, diferenciasVentas: diferenciasVentas };
  console.log(JSON.stringify(resultado));
  return resultado;
}

function actualizarLeads_(reparar) {
  const lock = LockService.getDocumentLock();
  lock.waitLock(30000);
  try {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const leads = ss.getSheetByName(HOJA_LEADS);
  if (!leads) throw new Error('Falta la hoja Leads.');
  validarEncabezados_(leads, COLUMNAS_LEADS);

  const origen = hojaDeRespuestas_(SpreadsheetApp.openById(CONFIG.ORIGEN_ID));
  if (!origen) throw new Error('No encontré la pestaña de respuestas.');
  const datos = origen.getDataRange().getValues();
  if (datos.length < 2) throw new Error('La hoja de respuestas está vacía.');

  const encabezados = datos[0].map(h => String(h).trim());
  const fuente = {};
  datos.slice(1).filter(f => f[0]).forEach(f => { const id = generarId_(f, encabezados); fuente[id] = construirLead_(f, encabezados, id); });
  const respaldos = [];
  if (reparar) {
    const sello = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyyMMdd-HHmmss');
    [HOJA_LEADS, HOJA_VENTAS, HOJA_TABLERO].forEach(nombre => {
      const hoja = ss.getSheetByName(nombre);
      if (hoja) {
        const copia = hoja.copyTo(ss).setName('Respaldo ' + nombre + ' ' + sello);
        respaldos.push(copia.getName());
      }
    });
  }
  prepararHoja_(ss, HOJA_LEADS, COLUMNAS_LEADS);
  const idsExistentes = leadsExistentes_(leads);
  let reparados = 0;
  if (reparar && leads.getLastRow() > 1) {
    const rango = leads.getRange(2, 1, leads.getLastRow() - 1, COLUMNAS_LEADS.length);
    const actuales = rango.getValues();
    const formulas = rango.getFormulas();
    const manuales = ['Etapa', 'Vendedor', 'Próximo contacto', 'Notas'];
    actuales.forEach((fila, i) => {
      const original = fuente[fila[COLUMNAS_LEADS.indexOf('ID')]];
      if (!original) return;
      // Solo reparar respuestas del embudo; no reinterpretar contactos antiguos.
      if (original[COLUMNAS_LEADS.indexOf('Origen')] !== 'Embudo /biofabrica') return;
      COLUMNAS_LEADS.forEach((c, j) => {
        if (manuales.indexOf(c) !== -1) return;
        fila[j] = original[j];
      });
      reparados++;
    });
    // Mantener fórmulas existentes; texto capturado nunca se ejecuta como fórmula.
    rango.setValues(actuales.map((f, i) => f.map((v, j) => formulas[i][j] || textoSeguro_(v))));
  }

  const nuevas = [];
  for (let i = 1; i < datos.length; i++) {
    const fila = datos[i];
    if (!fila[0]) continue;
    const id = generarId_(fila, encabezados);
    if (idsExistentes[id]) continue;      // ya está: no se duplica
    nuevas.push(construirLead_(fila, encabezados, id));
    idsExistentes[id] = true;
  }

  if (nuevas.length) {
    const faltan = leads.getLastRow() + nuevas.length - leads.getMaxRows();
    if (faltan > 0) leads.insertRowsAfter(leads.getMaxRows(), faltan);
    leads.getRange(leads.getLastRow() + 1, 1, nuevas.length, COLUMNAS_LEADS.length).setValues(nuevas.map(f => f.map(textoSeguro_)));
  }
  ordenarPorPuntaje_(leads);
  formatoLectura_(leads, COLUMNAS_LEADS);
  aplicarLista_(leads, 'Etapa', ['Nuevo', 'Contactado', 'Cotizado', 'Negociación', 'Ganado', 'Perdido']);
  colorearPrioridad_(leads);
  const ventas = ss.getSheetByName(HOJA_VENTAS);
  if (reparar && ventas) formatoLectura_(ventas, COLUMNAS_VENTAS);

  prepararTablero_(ss);
  ss.getSheetByName(HOJA_TABLERO).getRange(12, 2).setValue(new Date());

  SpreadsheetApp.flush();
  return { nuevos: nuevas.length, reparados: reparados, total: leads.getLastRow() - 1, columnas: COLUMNAS_LEADS.length, respaldos: respaldos };
  } finally { lock.releaseLock(); }
}

function textoSeguro_(valor) {
  return typeof valor === 'string' && valor.charAt(0) === '=' ? "'" + valor : valor;
}

/** Busca la pestaña que trae las respuestas, en vez de asumir que es la primera:
    el archivo puede tener hojas de apoyo antes que la buena. */
function hojaDeRespuestas_(ss) {
  const hojas = ss.getSheets();
  for (let i = 0; i < hojas.length; i++) {
    const h = hojas[i];
    if (h.getLastRow() < 1 || h.getLastColumn() < 1) continue;
    const fila = h.getRange(1, 1, 1, h.getLastColumn()).getValues()[0].join(' ').toLowerCase();
    if (fila.indexOf('marca temporal') !== -1 || fila.indexOf('timestamp') !== -1) return h;
  }
  return hojas.length ? hojas[0] : null;
}

function leadsExistentes_(leads) {
  const col = COLUMNAS_LEADS.indexOf('ID') + 1;
  const n = leads.getLastRow() - 1;
  const mapa = {};
  if (n < 1) return mapa;
  leads.getRange(2, col, n, 1).getValues().forEach(r => { if (r[0]) mapa[r[0]] = true; });
  return mapa;
}

/** Huella de la fila: marca temporal más correo. Evita duplicar al re-sincronizar.
    El correo se busca por encabezado, como el resto de columnas; la posición 2
    queda de respaldo, y en ese caso la huella sale igual que antes. */
function generarId_(fila, encabezados) {
  const marca = fila[0] instanceof Date ? fila[0].toISOString() : String(fila[0]);
  const i = (encabezados || []).findIndex(h => /correo|e-?mail/.test(normalizar_(h)));
  const correo = fila[i === -1 ? 2 : i];
  return (marca + '|' + String(correo || '')).replace(/\s+/g, '').toLowerCase();
}

function construirLead_(fila, encabezados, id) {
  /* Acepta varios textos: el encabezado del Form no siempre dice lo mismo que
     la pregunta del sitio. Se compara sin acentos ni mayúsculas. */
  const col = (...frags) => {
    for (const frag of frags) {
      const i = encabezados.findIndex(h => normalizar_(h).indexOf(normalizar_(frag)) !== -1);
      if (i !== -1) return fila[i];
    }
    return '';
  };

  /* El resumen del embudo viaja en alguna celda con formato
     "CLAVE: valor | CLAVE: valor". Se busca por contenido y no por posición,
     porque las columnas del formulario se han movido varias veces. */
  let resumen = '';
  for (let i = 0; i < fila.length; i++) {
    const v = String(fila[i] || '');
    if (/(?:^|\|)\s*RUTA(?: SOLICITADA)?\s*:/i.test(v)) { resumen = v; break; }
  }
  const r = parsearResumen_(resumen);
  const delEmbudo = !!resumen;

  const ubicacion = String(col('Ubicación') || '').replace(/\s*\|\s*Estado:.*$/i, '').trim();
  const estado = r['Estado'] || estadoDesde_(ubicacion);
  const pais = detectarPais_(ubicacion, String(col('WhatsApp') || ''));

  const superficie = numero_(r['Superficie'] !== undefined ? r['Superficie'] : col('Superficie total'));
  const gasto = numero_(r['Gasto'] !== undefined ? r['Gasto'] : col('Cuánto inviertes', 'Cuánto gastas'));
  const meses = numero_((r['Meses con gasto'] || '').split(',').filter(String).length) || '';
  const total = numero_(r['Total']);
  const recup = mesesDesdeTexto_(r['Recuperacion'] || r['Recuperación']);

  /* Los formularios de /bioreactores y /kit-biorreactor no traen resumen,
     pero sí preguntan qué quiere hacer y si ya usa microorganismos. */
  /* Desde el sitio de Astro, «¿Qué deseas hacer?» trae al final «| PÁGINA: kit»
     o «| PÁGINA: landing» para saber de qué formulario vino el lead.
     El segundo texto es el título real de la pregunta en el Google Form. */
  const intencion = String(col('deseas hacer', 'deseas adquirir') || '');
  const pagina = (intencion.match(/\|\s*P[AÁ]GINA\s*:\s*([\w-]+)/i) || [])[1] || '';
  const rutaPedida = delEmbudo ? (r['RUTA SOLICITADA'] || r['RUTA']) : rutaDesdeIntencion_(intencion.split('|')[0]);
  const practica = delEmbudo ? (r['Practica'] || r['Práctica'] || '') : practicaDesdeRespuesta_(col('utilizas microorganismos', 'cuentas con presupuesto'));

  const puntaje = calcularPuntaje_({
    ruta: r['RECOMENDACION CALCULADA'] || r['RUTA'] || rutaPedida || '',
    practica: practica,
    superficie: superficie,
    recuperacion: recup,
    financiamiento: /INTERESADO/i.test(r['Financiamiento'] || '')
  });

  const registro = {};
  registro['Fecha'] = fila[0];
  registro['Puntaje'] = puntaje;
  registro['Prioridad'] = puntaje >= 65 ? 'Alta' : (puntaje >= 40 ? 'Media' : 'Baja');
  registro['Etapa'] = 'Nuevo';
  registro['Vendedor'] = '';
  registro['Próximo contacto'] = '';
  registro['Nombre'] = col('Nombre Completo');
  registro['WhatsApp'] = col('WhatsApp');
  registro['Correo'] = col('Correo');
  registro['Rancho o empresa'] = col('Rancho');
  registro['Ubicación'] = ubicacion;
  registro['Estado'] = estado;
  registro['País'] = pais;
  registro['Cultivos'] = etiquetaCultivos_(r['Cultivos'] || r['Cultivo'] || col('Cultivo Principal'));
  registro['Superficie (ha)'] = superficie;
  registro['Práctica actual'] = etiquetaPractica_(practica);
  registro['Gasto MXN/ha/mes'] = gasto;
  registro['Meses activos'] = meses;
  registro['Gasto anual MXN'] = numero_(r['Gasto anual por ha']) && superficie
      ? numero_(r['Gasto anual por ha']) * superficie : '';
  registro['Problema principal'] = etiquetaProblema_(r['Problema principal']) || col('principal problema');
  registro['Todos los problemas'] = r['Problemas seleccionados'] || '';
  registro['Ruta'] = etiquetaRuta_(rutaPedida);
  registro['Recomendación calculada'] = etiquetaRuta_(r['RECOMENDACION CALCULADA'] || r['RUTA']);
  registro['Etapas del cultivo'] = r['Etapas'] || '';
  registro['Meses con gasto'] = r['Meses con gasto'] || '';
  registro['Gasto anual MXN/ha'] = numero_(r['Gasto anual por ha']);
  registro['Ahorro anual estimado MXN/ha'] = numero_(r['Ahorro anual por ha estimado']);
  registro['Ahorro anual total estimado MXN'] = numero_(r['Ahorro anual total estimado']);
  registro['Cepas sugeridas'] = r['Microorganismos seleccionados'] || r['Cepas'] || '';
  registro['Monitoreo'] = r['Monitoreo'] ? (/^s[ií]$/i.test(r['Monitoreo']) ? 'Sí' : 'No') : '';
  /* Solo lo trae quien entro por el camino de compra directa de litros. */
  registro['Litros pedidos'] = numero_(r['Litros pedidos']);
  registro['Total cotizado MXN'] = total;
  registro['Recuperación (meses)'] = recup;
  registro['Forma de pago'] = r['Forma de pago'] || '';
  registro['Interés financiamiento'] = /INTERESADO/i.test(r['Financiamiento'] || '') ? 'Sí' : 'No';
  registro['Origen'] = delEmbudo ? 'Embudo /biofabrica' : (ORIGEN_POR_PAGINA[pagina.toLowerCase()] || 'Formulario anterior');
  /* Avisos automaticos: hay cifras que se ven como dato duro sin serlo, y
     Ventas no tiene por que adivinar cuales. */
  const avisos = [];
  const superficieCruda = String(r['Superficie'] !== undefined ? r['Superficie'] : col('Superficie total') || '');
  if (!delEmbudo && /\d\s*(a|-|–|hasta)\s*\d|menos de|m[aá]s de/i.test(superficieCruda)) {
    avisos.push('Superficie estimada del tramo «' + superficieCruda.trim() + '»: confirmar');
  }
  if (pais === 'Por confirmar') {
    avisos.push('País por confirmar' + (gasto ? ': revisar la moneda del gasto' : ''));
  } else if (pais !== 'México' && gasto) {
    avisos.push('El gasto viene en moneda de ' + pais + ', no en MXN: convertir');
  }
  /* El sitio agrega «| CAMPAÑA: utm_source=…, gclid=…» cuando el visitante
     llegó desde un anuncio o un enlace etiquetado. Va a Notas para no mover
     las columnas de la hoja. */
  const campana = String(r['CAMPAÑA'] || (intencion.match(/\|\s*CAMPA[ÑN]A\s*:\s*([^|]+)/i) || [])[1] || '').trim();
  if (campana) avisos.push('Campaña: ' + campana);
  registro['Notas'] = avisos.join(' · ');
  registro['ID'] = id;

  return COLUMNAS_LEADS.map(c => registro[c] !== undefined ? registro[c] : '');
}

function parsearResumen_(texto) {
  const out = {};
  if (!texto) return out;
  String(texto).split('|').forEach(parte => {
    const i = parte.indexOf(':');
    if (i === -1) return;
    out[parte.slice(0, i).trim()] = parte.slice(i + 1).trim();
  });
  return out;
}

/* ───────────────────── Intención de compra ───────────────────── */

/**
 * Puntaje de 0 a 100. Las señales pesan según lo que de verdad predice una
 * compra, no según lo que es fácil de medir:
 *
 *  - La ruta que le tocó, que ya resume si la economía le cierra
 *  - Que hoy YA gaste dinero en esto: es un comprador validado
 *  - Que la inversión se recupere rápido
 *  - El tamaño de la operación
 *  - Que haya pedido información de financiamiento
 */
function calcularPuntaje_(d) {
  let p = 0;

  const porRuta = { completa: 35, gradual: 25, mejoras: 25, litros: 10, campo: 5, informacion: 5 };
  p += porRuta[String(d.ruta).toLowerCase()] || 0;

  /* artesanal: ya propaga por su cuenta, asi que la intencion esta probada
     y le falta el equipo. Se pone entre compro y produzco por criterio, no
     por dato: cuando haya ventas suficientes habra que revisarlo. */
  const porPractica = { compro: 20, artesanal: 18, produzco: 15, quimicos: 8, nada: 5 };
  p += porPractica[idPractica_(d.practica)] || 0;

  if (d.recuperacion) {
    if (d.recuperacion <= 12) p += 20;
    else if (d.recuperacion <= 24) p += 12;
    else if (d.recuperacion <= 36) p += 6;
  }

  const ha = Number(d.superficie) || 0;
  if (ha >= 100) p += 15;
  else if (ha >= 50) p += 10;
  else if (ha >= 20) p += 6;
  else if (ha > 0) p += 3;

  if (d.financiamiento) p += 10;

  return Math.min(100, p);
}

/* ─────────────────── Aviso inmediato por lead ─────────────────── */

/**
 * Crea el activador que llama a avisarLead en cada respuesta nueva del
 * formulario. Se ejecuta una vez a mano: pide permiso para enviar correo y
 * para administrar activadores. Volver a ejecutarlo no duplica el activador.
 */
function activarAvisoInmediato() {
  if (!String(CONFIG.AVISO_CORREO).trim()) {
    throw new Error('Llena CONFIG.AVISO_CORREO antes de activar el aviso.');
  }
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'avisarLead')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('avisarLead')
    .forSpreadsheet(CONFIG.ORIGEN_ID)
    .onFormSubmit()
    .create();
  return 'Aviso activo: cada lead nuevo se enviará a ' + CONFIG.AVISO_CORREO;
}

/** Activador de envío del formulario: manda un correo con el lead ya leído.
    No escribe en ninguna hoja; la sincronización sigue siendo manual. */
function avisarLead(e) {
  const para = String(CONFIG.AVISO_CORREO).trim();
  if (!para || !e || !e.range) return;
  try {
    const hoja = e.range.getSheet();
    const ancho = hoja.getLastColumn();
    const encabezados = hoja.getRange(1, 1, 1, ancho).getValues()[0].map(h => String(h).trim());
    const fila = hoja.getRange(e.range.getRow(), 1, 1, ancho).getValues()[0];
    const lead = construirLead_(fila, encabezados, generarId_(fila, encabezados));
    const aviso = construirAviso_(lead);
    const correo = { to: para, subject: aviso.asunto, body: aviso.cuerpo };
    const copia = String(CONFIG.AVISO_COPIA || '').trim();
    if (copia) correo.cc = copia;
    MailApp.sendEmail(correo);
  } catch (err) {
    // Un aviso fallido nunca debe afectar la respuesta: queda en la hoja.
    console.error('avisarLead: ' + (err && err.message));
  }
}

/** Asunto y cuerpo del aviso a partir de una fila en el orden de COLUMNAS_LEADS. */
function construirAviso_(lead) {
  const v = c => {
    const x = lead[COLUMNAS_LEADS.indexOf(c)];
    return x === undefined || x === null ? '' : String(x).trim();
  };
  const digitos = v('WhatsApp').replace(/\D/g, '');
  const wa = digitos ? 'https://wa.me/' + (digitos.length === 10 ? '52' + digitos : digitos) : '';
  const asunto = 'Lead nuevo · ' + (v('Prioridad') || 'Sin prioridad') + ' · ' +
    (v('Nombre') || 'Sin nombre') + (v('Estado') ? ' · ' + v('Estado') : '');
  const campos = [
    ['Nombre', v('Nombre')],
    ['WhatsApp', v('WhatsApp') + (wa ? '  ' + wa : '')],
    ['Correo', v('Correo')],
    ['Rancho o empresa', v('Rancho o empresa')],
    ['Ubicación', [v('Ubicación'), v('Estado')].filter(String).join(', ')],
    ['Cultivos', v('Cultivos')],
    ['Superficie (ha)', v('Superficie (ha)')],
    ['Práctica actual', v('Práctica actual')],
    ['Ruta', v('Ruta')],
    ['Puntaje', v('Puntaje') + (v('Prioridad') ? ' (' + v('Prioridad') + ')' : '')],
    ['Origen', v('Origen')],
    ['Notas', v('Notas')]
  ].filter(c => c[1]);
  const cuerpo = campos.map(c => c[0] + ': ' + c[1]).join('\n') +
    '\n\nContesta hoy por WhatsApp. Para pasarlo a la pestaña Leads usa «Biofábrica → Sincronizar leads».';
  return { asunto: asunto, cuerpo: cuerpo };
}

/* ─────────────────── Pasar un lead a venta ─────────────────── */

function marcarVenta() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const leads = ss.getSheetByName(HOJA_LEADS);
  const ventas = ss.getSheetByName(HOJA_VENTAS);
  const ui = SpreadsheetApp.getUi();

  if (ss.getActiveSheet().getName() !== HOJA_LEADS) {
    ui.alert('Ponte en la hoja Leads, sobre la fila del cliente, y vuelve a intentar.');
    return;
  }
  const fila = ss.getActiveRange().getRow();
  if (fila < 2) { ui.alert('Selecciona la fila de un lead.'); return; }

  const v = (nombre) => leads.getRange(fila, COLUMNAS_LEADS.indexOf(nombre) + 1).getValue();

  /* sincronizar ya evitaba duplicados; esto no. Dos clics sobre el mismo
     lead registraban la venta dos veces y el Tablero contaba el doble. */
  const yaEsta = filaDeVenta_(ventas, v('ID'));
  if (yaEsta) {
    ui.alert('Este lead ya está registrado como venta, en la fila ' + yaEsta +
             ' de Ventas.' + '\n\n' + 'No se agregó de nuevo.');
    ss.setActiveSheet(ventas);
    ventas.setActiveRange(ventas.getRange(yaEsta, 1, 1, COLUMNAS_VENTAS.length));
    return;
  }

  const hoy = new Date();

  const registro = {};
  registro['Fecha de venta'] = hoy;
  registro['Cliente'] = v('Rancho o empresa') || v('Nombre');
  registro['WhatsApp'] = v('WhatsApp');
  registro['Estado'] = v('Estado');
  registro['Cultivos'] = v('Cultivos');
  registro['Equipo vendido'] = v('Cepas sugeridas')
      ? ('Biorreactor' + (/^s[ií]$/i.test(String(v('Monitoreo'))) ? ' + monitoreo' : '') + ' · ' + v('Cepas sugeridas'))
      : '';
  registro['Monto MXN'] = v('Total cotizado MXN');
  registro['Forma de pago'] = v('Forma de pago');
  registro['Último mantenimiento'] = hoy;
  registro['Estatus'] = 'Instalado';
  registro['Observaciones'] = '';
  registro['ID lead'] = v('ID');

  const destino = ventas.getLastRow() + 1;
  ventas.getRange(destino, 1, 1, COLUMNAS_VENTAS.length)
        .setValues([COLUMNAS_VENTAS.map(c => registro[c] !== undefined ? registro[c] : '')]);

  /* Las columnas calculadas van como formula, para que se actualicen solas.
     El separador sale de la sonda: con comas donde toca punto y coma, estas
     cuatro celdas quedarian en #ERROR! igual que le paso al Tablero. */
  const sep = separador_();
  const c = (n) => columnaLetra_(COLUMNAS_VENTAS.indexOf(n) + 1) + destino;
  const si = (args) => '=IF(' + args.join(sep) + ')';
  const celda = (n) => ventas.getRange(destino, COLUMNAS_VENTAS.indexOf(n) + 1);

  celda('Días desde la venta')
    .setFormula(si([c('Fecha de venta') + '=""', '""', 'TODAY()-' + c('Fecha de venta')]));
  celda('Próximo mantenimiento')
    .setFormula(si([c('Último mantenimiento') + '=""', '""',
                    c('Último mantenimiento') + '+' + CONFIG.DIAS_MANTENIMIENTO]));
  celda('Días para mantenimiento')
    .setFormula(si([c('Próximo mantenimiento') + '=""', '""',
                    c('Próximo mantenimiento') + '-TODAY()']));
  celda('Semáforo')
    .setFormula('=IFS(' + [
      c('Días para mantenimiento') + '=""', '""',
      c('Días para mantenimiento') + '<0', '"Vencido"',
      c('Días para mantenimiento') + '<=30', '"Por vencer"',
      'TRUE', '"Al día"'
    ].join(sep) + ')');

  leads.getRange(fila, COLUMNAS_LEADS.indexOf('Etapa') + 1).setValue('Ganado');
  ss.setActiveSheet(ventas);
  ui.alert('Listo. El lead pasó a Ventas y quedó marcado como Ganado.');
}

/** En qué fila de Ventas está ese lead, o 0 si no está. */
function filaDeVenta_(ventas, idLead) {
  const col = COLUMNAS_VENTAS.indexOf('ID lead') + 1;
  const n = ventas.getLastRow() - 1;
  if (n < 1 || !idLead) return 0;
  const vals = ventas.getRange(2, col, n, 1).getValues();
  for (let i = 0; i < vals.length; i++) {
    if (String(vals[i][0]) === String(idLead)) return i + 2;
  }
  return 0;
}

/**
 * Borra las ventas repetidas que quedaron antes de que marcarVenta revisara.
 * Conserva la primera de cada lead. Pregunta antes, y borra de abajo hacia
 * arriba: al reves, cada borrado correria las filas siguientes.
 */
function limpiarVentasDuplicadas() {
  const ui = SpreadsheetApp.getUi();
  const ventas = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJA_VENTAS);
  const n = ventas ? ventas.getLastRow() - 1 : 0;
  if (n < 2) { ui.alert('No hay filas suficientes para tener duplicados.'); return; }

  const col = COLUMNAS_VENTAS.indexOf('ID lead') + 1;
  const vals = ventas.getRange(2, col, n, 1).getValues();
  const vistos = {}, sobran = [];
  vals.forEach((r, i) => {
    const id = String(r[0] || '');
    if (!id) return;
    if (vistos[id]) sobran.push(i + 2); else vistos[id] = true;
  });

  if (!sobran.length) { ui.alert('No hay ventas duplicadas.'); return; }

  const r = ui.alert('Ventas duplicadas',
    'Hay ' + sobran.length + ' fila(s) repetida(s): ' + sobran.join(', ') + '.' + '\n\n' +
    'Se conserva la primera de cada venta. ¿Borrar las repetidas?',
    ui.ButtonSet.YES_NO);
  if (r !== ui.Button.YES) return;

  sobran.slice().reverse().forEach(f => ventas.deleteRow(f));
  ui.alert('Listo. Se borraron ' + sobran.length + ' fila(s).');
}

/* ───────────────────────── Auxiliares ───────────────────────── */

function numero_(v) {
  if (v === '' || v === null || v === undefined) return '';
  if (typeof v === 'number') return v;
  const s = String(v).trim();

  /* El formulario viejo pregunta por tramos: "11 a 50 ha". Pegar los digitos
     daria 1150 hectareas, asi que se toma el punto medio del tramo, que es lo
     estandar para respuestas agrupadas. */
  const tramo = s.match(/(\d[\d.,]*)\s*(?:a|-|–|hasta)\s*(\d[\d.,]*)/i);
  if (tramo) {
    let a = limpiarNumero_(tramo[1]);
    const b = limpiarNumero_(tramo[2]);
    if (a !== '' && b !== '') {
      // "$5-15,000" quiere decir 5 mil a 15 mil: el primer numero hereda la
      // escala del segundo cuando quedo abreviado.
      while (b >= 1000 && a > 0 && a < b / 100) a *= 1000;
      return Math.round((a + b) / 2);
    }
  }

  /* "$-12,345": el embudo manda ahorros negativos cuando comprar sale mas
     barato que producir. El signo solo cuenta pegado al numero, para no
     confundirlo con un guion suelto del texto libre. */
  const m = s.match(/\d[\d.,]*/);
  if (!m) return '';
  const n = limpiarNumero_(m[0]);
  return n !== '' && /(?:^|[\s$:(])-\$?$/.test(s.slice(0, m.index)) ? -n : n;
}

/**
 * Decide si el ultimo separador es decimal o de miles por cuantos digitos lo
 * siguen: tres digitos => miles. Asi "219,000" son doscientos diecinueve mil
 * y "2.8" siguen siendo dos coma ocho, sin importar la coma o el punto.
 *
 * Ojo: "1.000.000" de un lead colombiano queda como 1000000, correcto como
 * numero pero sigue estando en pesos colombianos. La columna Pais los delata.
 */
function limpiarNumero_(s) {
  const t = String(s).replace(/[^\d.,]/g, '');
  if (!t) return '';
  const ultimo = Math.max(t.lastIndexOf(','), t.lastIndexOf('.'));
  let n;
  if (ultimo === -1) {
    n = parseFloat(t);
  } else if (t.length - ultimo - 1 === 3) {
    n = parseFloat(t.replace(/[.,]/g, ''));
  } else {
    n = parseFloat(t.slice(0, ultimo).replace(/[.,]/g, '') + '.' + t.slice(ultimo + 1));
  }
  return isNaN(n) ? '' : n;
}

function mesesDesdeTexto_(t) {
  if (!t) return '';
  const s = String(t);
  const n = parseFloat(s.replace(',', '.'));
  if (isNaN(n)) return '';
  return /año/i.test(s) ? Math.round(n * 12) : Math.round(n);
}

/**
 * México solo cuando hay evidencia: lada +52, un número de 10 dígitos o un
 * estado reconocido. Antes todo lo desconocido caía en México y el aviso de
 * moneda nunca salía para España o Estados Unidos.
 */
function detectarPais_(ubicacion, telefono) {
  const u = normalizar_(ubicacion);
  const t = String(telefono).trim();
  const digitos = t.replace(/\D/g, '');
  const conLada = (lada) => new RegExp('^\\+\\s*' + lada).test(t);
  const paises = [
    ['Guatemala',      /guatemala/,                                 '502'],
    ['El Salvador',    /el salvador/,                               '503'],
    ['Honduras',       /honduras/,                                  '504'],
    ['Costa Rica',     /costa rica/,                                '506'],
    ['Ecuador',        /ecuador/,                                   '593'],
    ['Colombia',       /colombia|neiva|bogot|medell/,               '57'],
    ['Perú',           /\bperu\b/,                                 '51'],
    ['Chile',          /\bchile\b/,                                '56'],
    ['Argentina',      /argentina/,                                 '54'],
    ['España',         /espana|madrid|almeria|huelva|murcia/,       '34'],
    ['Estados Unidos', /estados unidos|\busa\b|ee\.? ?uu|texas|arizona|florida/, '1']
  ];
  for (const [pais, lugar] of paises) if (lugar.test(u)) return pais;
  if (estadoDesde_(ubicacion) || /mexico/.test(u)) return 'México';
  if (conLada('52') || /^52\d{10,11}$/.test(digitos) || digitos.length === 10) return 'México';
  for (const [pais, , lada] of paises) if (conLada(lada)) return pais;
  if (/^57\d{10}$/.test(digitos)) return 'Colombia';
  return 'Por confirmar';
}

const ESTADOS_MX = ['Aguascalientes','Baja California','Baja California Sur','Campeche','Chiapas',
  'Chihuahua','Ciudad de México','Coahuila','Colima','Durango','Estado de México','Guanajuato',
  'Guerrero','Hidalgo','Jalisco','Michoacán','Morelos','Nayarit','Nuevo León','Oaxaca','Puebla',
  'Querétaro','Quintana Roo','San Luis Potosí','Sinaloa','Sonora','Tabasco','Tamaulipas','Tlaxcala',
  'Veracruz','Yucatán','Zacatecas'];

/** Abreviaturas que la gente escribe en vez del nombre completo. */
const ALIAS_ESTADOS = {
  'cdmx': 'Ciudad de México', 'edomex': 'Estado de México', 'edo mex': 'Estado de México',
  'ags': 'Aguascalientes', 'bcs': 'Baja California Sur', 'chih': 'Chihuahua', 'coah': 'Coahuila',
  'gto': 'Guanajuato', 'jal': 'Jalisco', 'mich': 'Michoacán', 'n l': 'Nuevo León', 'nl': 'Nuevo León',
  'qro': 'Querétaro', 'q roo': 'Quintana Roo', 'slp': 'San Luis Potosí', 'tamps': 'Tamaulipas',
  'zac': 'Zacatecas', 'dgo': 'Durango', 'nay': 'Nayarit'
};

/**
 * La ubicación se escribe «Municipio, Estado», y muchos municipios se llaman
 * como un estado (Ciudad Hidalgo, Michoacán). Por eso gana la coincidencia
 * que termina más a la derecha y, a la par, la más larga (Baja California Sur).
 */
function estadoDesde_(texto) {
  const t = ' ' + normalizar_(texto).replace(/[^a-z0-9]+/g, ' ') + ' ';
  const candidatos = ESTADOS_MX.map(e => [normalizar_(e), e])
    .concat(Object.keys(ALIAS_ESTADOS).map(a => [a, ALIAS_ESTADOS[a]]));
  let mejor = null;
  candidatos.forEach(([patron, estado]) => {
    const fin = t.lastIndexOf(' ' + patron + ' ');
    if (fin === -1) return;
    const cierre = fin + patron.length;
    if (!mejor || cierre > mejor.cierre || (cierre === mejor.cierre && patron.length > mejor.largo)) {
      mejor = { cierre: cierre, largo: patron.length, estado: estado };
    }
  });
  return mejor ? mejor.estado : '';
}

/** Minúsculas y sin acentos, para comparar texto escrito a mano. */
function normalizar_(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/** Código «PÁGINA:» que manda Diagnostico.astro → texto de la columna Origen. */
const ORIGEN_POR_PAGINA = { landing: 'Formulario /biorreactores', kit: 'Formulario /kit-biorreactor' };

/** «¿Qué deseas hacer?» de los formularios viejos, como ruta del embudo. */
function rutaDesdeIntencion_(texto) {
  const s = normalizar_(texto);
  if (/biofabrica|biorreactor|equipo/.test(s)) return 'completa';
  if (/litros/.test(s)) return 'litros';
  if (/visita/.test(s)) return 'campo';          // opción anterior al 31/12/2026
  if (/informacion|cotizacion/.test(s)) return 'informacion';
  return '';
}

/** «¿Utilizas microorganismos?»: un no es manejo convencional; un sí no dice
    si compra o propaga, así que se guarda sin puntaje. */
function practicaDesdeRespuesta_(texto) {
  const s = normalizar_(texto);
  if (s === 'no') return 'quimicos';
  if (s === 'si') return 'Usa microorganismos (sin detalle)';
  return '';
}

function etiquetaRuta_(r) {
  const m = { equipo:'Equipo', completa:'Biofábrica completa', gradual:'Entrada gradual', litros:'Litros terminados',
              mejoras:'Mejoras a equipo propio', campo:'Diagnóstico en campo',
              informacion:'Información y cotización' };
  return m[String(r).toLowerCase()] || r || '';
}

/** El embudo manda los ids del catalogo ("aguacate,cana"). Ventas lee nombres. */
function etiquetaCultivos_(c) {
  const m = { berries:'Berries', aguacate:'Aguacate', frutales:'Otros frutales',
              agave:'Agave', cana:'Caña de azúcar', granos:'Granos',
              hortalizas:'Hortalizas', otro:'Otro cultivo' };
  if (!c) return '';
  const partes = String(c).split(',').map(x => x.trim()).filter(String);
  /* Solo se traduce si TODO son ids del catalogo. El formulario viejo trae
     texto libre como "Berries (Frambuesa, Arandano, Zarzamora)", que partido
     por comas quedaria destrozado. */
  if (partes.length && partes.every(x => m[x.toLowerCase()])) {
    return partes.map(x => m[x.toLowerCase()]).join(' / ');
  }
  return String(c).trim();
}

/**
 * El embudo mandaba el id ("compro") y desde la actualizacion de venta por
 * litros manda la etiqueta completa. La hoja tiene filas de las dos epocas,
 * asi que se reconocen ambas. Se busca por palabra distintiva y no por la
 * cadena exacta, para que un retoque de redaccion no vuelva a romper esto.
 */
function idPractica_(v) {
  const s = String(v || '').toLowerCase();
  if (!s) return '';
  if (/^(compro|produzco|quimicos|artesanal|nada)$/.test(s)) return s;
  if (s.indexOf('convencional') !== -1 || s.indexOf('no utilizo') !== -1) return 'quimicos';
  if (s.indexOf('artesanal') !== -1 || s.indexOf('propag') !== -1) return 'artesanal';
  if (s.indexOf('biorreactor') !== -1 || s.indexOf('equipo propio') !== -1) return 'produzco';
  if (s.indexOf('compro') !== -1 || s.indexOf('comercial') !== -1) return 'compro';
  return '';
}

/** Debe seguir al catalogo PROBLEMAS de biofabrica.htm. */
function etiquetaProblema_(p) {
  const m = { costo:'Costo elevado de insumos biológicos', suelo:'Degradación del suelo',
              patogenos:'Patógenos radiculares', nutrientes:'Baja absorción de nutrientes',
              foliar:'Enfermedades foliares', plagas:'Presión de plagas' };
  return p ? (m[String(p).toLowerCase()] || p) : '';
}

function etiquetaPractica_(p) {
  const m = { compro:'Compra formulados', artesanal:'Propaga artesanal',
              produzco:'Tiene equipo propio', quimicos:'Convencional', nada:'No usa' };
  return m[idPractica_(p)] || p || '';
}

function ordenarPorPuntaje_(leads) {
  const n = leads.getLastRow() - 1;
  if (n < 2) return;
  leads.getRange(2, 1, n, COLUMNAS_LEADS.length)
       .sort([{ column: COLUMNAS_LEADS.indexOf('Puntaje') + 1, ascending: false },
              { column: COLUMNAS_LEADS.indexOf('Fecha') + 1, ascending: false }]);
}

function aplicarLista_(hoja, columna, opciones) {
  const c = COLUMNAS_LEADS.indexOf(columna) + 1 || COLUMNAS_VENTAS.indexOf(columna) + 1;
  const regla = SpreadsheetApp.newDataValidation().requireValueInList(opciones, true).build();
  hoja.getRange(2, c, hoja.getMaxRows() - 1, 1).setDataValidation(regla);
}

function formatoNumero_(hoja, columnas, formato) {
  const lista = hoja.getName() === HOJA_LEADS ? COLUMNAS_LEADS : COLUMNAS_VENTAS;
  columnas.forEach(n => {
    const c = lista.indexOf(n) + 1;
    if (c > 0) hoja.getRange(2, c, hoja.getMaxRows() - 1, 1).setNumberFormat(formato);
  });
}

function colorearPrioridad_(hoja) {
  const c = columnaLetra_(COLUMNAS_LEADS.indexOf('Prioridad') + 1);
  const rango = hoja.getRange(2, COLUMNAS_LEADS.indexOf('Prioridad') + 1, hoja.getMaxRows() - 1, 1);
  hoja.setConditionalFormatRules([
    reglaTexto_(rango, 'Alta',  '#d9ead3', '#274e13'),
    reglaTexto_(rango, 'Media', '#fff2cc', '#7f6000'),
    reglaTexto_(rango, 'Baja',  '#f3f3f3', '#666666')
  ]);
}

function colorearSemaforo_(hoja) {
  const rango = hoja.getRange(2, COLUMNAS_VENTAS.indexOf('Semáforo') + 1, hoja.getMaxRows() - 1, 1);
  hoja.setConditionalFormatRules([
    reglaTexto_(rango, 'Vencido',    '#f4cccc', '#990000'),
    reglaTexto_(rango, 'Por vencer', '#fff2cc', '#7f6000'),
    reglaTexto_(rango, 'Al día',     '#d9ead3', '#274e13')
  ]);
}

function reglaTexto_(rango, texto, fondo, letra) {
  return SpreadsheetApp.newConditionalFormatRule()
    .whenTextEqualTo(texto).setBackground(fondo).setFontColor(letra)
    .setRanges([rango]).build();
}

function columnaLetra_(n) {
  let s = '';
  while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
  return s;
}
