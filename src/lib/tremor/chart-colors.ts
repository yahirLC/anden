// Tremor chartColors [v0.1.0], adaptado a la paleta de Andén.
// Un solo acento (cobalto) para series; los estados se reservan para significar estado.

export type ColorUtility = 'bg' | 'stroke' | 'fill' | 'text';

export const chartColors = {
  cobalto: { bg: 'bg-cobalto', stroke: 'stroke-cobalto', fill: 'fill-cobalto', text: 'text-cobalto' },
  acero: { bg: 'bg-acero', stroke: 'stroke-acero', fill: 'fill-acero', text: 'text-acero' },
  ok: { bg: 'bg-ok', stroke: 'stroke-ok', fill: 'fill-ok', text: 'text-ok' },
  riesgo: { bg: 'bg-riesgo', stroke: 'stroke-riesgo', fill: 'fill-riesgo', text: 'text-riesgo' },
  retraso: { bg: 'bg-retraso', stroke: 'stroke-retraso', fill: 'fill-retraso', text: 'text-retraso' },
} as const satisfies Record<string, Record<ColorUtility, string>>;

export type AvailableChartColorsKeys = keyof typeof chartColors;

export const AvailableChartColors = Object.keys(chartColors) as AvailableChartColorsKeys[];

export const constructCategoryColors = (categories: string[], colors: AvailableChartColorsKeys[]): Map<string, AvailableChartColorsKeys> => {
  const categoryColors = new Map<string, AvailableChartColorsKeys>();
  categories.forEach((category, index) => {
    categoryColors.set(category, colors[index % colors.length]);
  });
  return categoryColors;
};

export const getColorClassName = (color: AvailableChartColorsKeys, type: ColorUtility): string => chartColors[color]?.[type] ?? chartColors.acero[type];
