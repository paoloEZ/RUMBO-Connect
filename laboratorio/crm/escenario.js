export const organizaciones = Object.freeze(['org-a', 'org-b']);
export const linea = Object.freeze({ id: 'linea-a', organizacion: 'org-a' });
export const operadores = Object.freeze({
  'agente-a': Object.freeze({ organizacion: 'org-a', linea: 'linea-a', puesto: 'central' }),
  'agente-sede': Object.freeze({ organizacion: 'org-a', linea: 'linea-a', puesto: 'sede' }),
  'agente-b': Object.freeze({ organizacion: 'org-b', linea: null, puesto: 'externo' }),
});

export const relojSistema = () => new Date();

export function relojControlable(inicio) {
  let instante = new Date(inicio).getTime();
  if (!Number.isFinite(instante)) throw new Error('Instante inicial inválido');
  return {
    ahora: () => new Date(instante),
    avanzar: (milisegundos) => { instante += milisegundos; },
  };
}
