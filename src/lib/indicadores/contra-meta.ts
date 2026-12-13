/**
 * Clasifica un indicador contra su meta para colorear su medidor.
 * A menos de MARGEN_RIESGO de la meta se considera "cerca"; más abajo, "bajo".
 */
export const MARGEN_RIESGO = 0.05;

export type EstadoContraMeta = 'cumple' | 'cerca' | 'bajo';

export function estadoContraMeta(valor: number, meta: number): EstadoContraMeta {
  if (valor >= meta) return 'cumple';
  return valor >= meta - MARGEN_RIESGO ? 'cerca' : 'bajo';
}
