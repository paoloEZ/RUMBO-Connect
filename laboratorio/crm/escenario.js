export const organizaciones = Object.freeze(['org-a', 'org-b']);
export const linea = Object.freeze({ id: 'linea-a', organizacion: 'org-a' });
export const operadores = Object.freeze({
  'agente-a': Object.freeze({ organizacion: 'org-a', linea: 'linea-a' }),
  'agente-b': Object.freeze({ organizacion: 'org-b', linea: null }),
});

// Identidades fijas y exclusivamente sintéticas, separadas de los operadores.
const identidades = new Map(organizaciones.map((organizacion) => [
  `lab-connect-${organizacion}`,
  {
    emisor: 'connect',
    audiencia: 'crm-simulado',
    alcance: 'eventos:entregar',
    organizacion,
    linea: organizacion === linea.organizacion ? linea.id : null,
  },
]));

export function autenticar(cabecera) {
  const token = /^Bearer +([^ ]+)$/i.exec(cabecera ?? '')?.[1];
  return identidades.get(token);
}
export const relojSistema = () => new Date();

export function relojControlable(inicio) {
  let instante = new Date(inicio).getTime();
  if (!Number.isFinite(instante)) throw new Error('Instante inicial inválido');
  return {
    ahora: () => new Date(instante),
    avanzar: (milisegundos) => { instante += milisegundos; },
  };
}
