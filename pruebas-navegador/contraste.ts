/** El contraste entre dos colores opacos como los da el navegador («rgb(17, 76, 94)»), con la fórmula de WCAG. */
export function contraste(uno: string, otro: string): number {
  const [claro, oscuro] = [uno, otro].map(luminancia).sort((a, b) => b - a);
  return (claro + 0.05) / (oscuro + 0.05);
}

function luminancia(color: string): number {
  const [r, g, b, opacidad = 1] = color.match(/[\d.]+/g)!.map(Number);
  if (opacidad !== 1) return NaN;
  const [R, G, B] = [r, g, b].map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}
