import { ESQUEMAS, TIPOS_ARCHIVO } from './esquemas';

/** Corte de los datos de ejemplo: "hoy" para la torre de control cuando se usan. */
export const FECHA_CORTE_EJEMPLO = new Date(Date.UTC(2026, 11, 11));

/**
 * Descarga los cinco archivos de ejemplo de /public/demo como File, para que
 * pasen por exactamente el mismo lector y las mismas validaciones que los del usuario.
 */
export async function descargarArchivosEjemplo(): Promise<File[]> {
  return Promise.all(
    TIPOS_ARCHIVO.map(async (tipo) => {
      const ruta = ESQUEMAS[tipo].archivoEjemplo;
      const respuesta = await fetch(ruta);
      if (!respuesta.ok) throw new Error(`No se pudo descargar ${ruta} (${respuesta.status}).`);
      return new File([await respuesta.blob()], ruta.split('/').pop()!);
    }),
  );
}
