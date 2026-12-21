// Precios del embudo /biofabrica. En October los edita Ventas en
// Settings -> Customize theme (themes/precision-agricola/config/fields.yaml);
// el sitio de Astro es estático, así que aquí se cambian por PR.
//
// Criterio (21/12/2026): se usan los valores más coherentes entre sí con lo
// que ya está por escrito; el precio final se cuadra con el cliente en la
// cotización, y la página lo dice junto al total.
// - Litro, dosis y paquete por lote: modelo en Python (11/09/2026) y COT 348.
// - Lote de 180 L, no 200: el tanque es de 190 L (COT 348). 200 L no caben.
//   Con el paquete de $24,000 da $133 por litro producido, igual que la 348.
// - Biorreactor $149,000 y monitoreo $49,000: COT 353, la última cotización
//   escrita. Los $30,000 de antes no salen de ninguna cotización y quedaban
//   por debajo del enganche de $60,000 que ofrece la misma 353.
// En October estos valores viven en el panel (fields.yaml): si www sigue en
// October, hay que poner ahí los mismos.
export const cotizador = {
  /** Precio de venta por litro, en pesos sin IVA. */
  precioLitro: 150,
  /** Paquete de insumos por lote. */
  precioLote: 24000,
  /** Litros de bioinsumo por hectárea, por aplicación. */
  dosisHa: 4,
  /** Litros que produce la biofábrica por ciclo. */
  litrosLote: 180,
  /** Costo del producto comercial por hectárea (referencia del ahorro). */
  referenciaHa: 900,
  /** Biorreactor completo, sin monitoreo. */
  reactor: 149000,
  /** Sistema de monitoreo (pH, oxígeno disuelto y temperatura, como dice la página). */
  monitoreo: 49000,
};
