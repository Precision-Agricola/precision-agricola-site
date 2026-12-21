// Migas de pan en JSON-LD (BreadcrumbList) para que Google muestre la ruta
// «Inicio › Biorreactores › Kit» en lugar de la URL.
//   jsonLd={[migas([['Biorreactores', '/biorreactores']]), …]}
const SITIO = 'https://www.precisionagricola.com';

export function migas(pasos: [nombre: string, ruta: string][]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [['Inicio', '/'] as [string, string], ...pasos].map(([name, ruta], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: new URL(ruta, SITIO).href,
    })),
  };
}
