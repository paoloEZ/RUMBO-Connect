import { randomUUID } from 'node:crypto';
import { evaluarAcceso, enLineaDePrueba } from '../acceso/autorizacion.js';
import { linea, operadores, relojSistema } from '../crm/escenario.js';
import { huellaJson } from '../huella.js';
import { prepararAlmacenVoz } from './almacen.js';

export const plazoCierreMs = 5 * 60_000;
const org = linea.organizacion;
const fecha = (instante) => new Date(instante).toISOString();
const limite = (llamada) => Date.parse(llamada.finalizada_en) + plazoCierreMs;
const terminal = (llamada) => llamada.finalizada_en !== null;
const error = (estado, codigo, version) => ({ estado, codigo, version });
const exito = (estado, codigo, cuerpo) => ({ estado, codigo, cuerpo });

function nuevaLlamada(instante, datos) {
  return {
    llamada_id: randomUUID(), linea_id: linea.id, destinatario_ref: 'dest-a', contacto_ref: 'contacto-a',
    direccion: 'entrante', operador_id: null, concesion_id: null, estado: 'ofrecida',
    resultado_tecnico: null, creada_en: fecha(instante), conectada_en: null, finalizada_en: null,
    requiere_reconciliacion: false, captura: { audio: false, transcripcion: false },
    cierre_estado: 'pendiente', version: 1, ...datos,
  };
}

export function crearMotorVoz({ db, identidades, concesiones, permisos, presentes, ahora = relojSistema }) {
  const almacen = prepararAlmacenVoz(db);
  const ocupado = (actor, instante) => almacen.llamadasDe(org, actor).some((llamada) =>
    !terminal(llamada) || (llamada.cierre_estado === 'pendiente' && instante < limite(llamada)));
  const disponible = (actor, instante) => presentes.has(actor) && !ocupado(actor, instante);
  const acceso = (datos) => evaluarAcceso({ concesiones, permisos, ...datos });

  function cambiar(llamada, cambios) {
    const siguiente = { ...llamada, ...cambios, version: llamada.version + 1 };
    almacen.avanzar(org, llamada, siguiente);
    return siguiente;
  }

  function aplicar({ accion, identidad, llamada, cuerpo, concesionId, instante }) {
    const actor = identidad.sujeto;
    if (accion === 'voz.ofertas') {
      const ofertas = disponible(actor, instante) ? almacen.ofertas(org, actor) : [];
      return exito(200, 'OFERTAS_CONSULTADAS', ofertas.map(({ llamada_id, linea_id, version }) => ({ llamada_id, linea_id, version })));
    }
    if (accion === 'voz.iniciar') {
      if (cuerpo.captura.audio || cuerpo.captura.transcripcion) return error(422, 'VALIDACION');
      if (!disponible(actor, instante)) return error(409, 'ESTADO_NO_PERMITE');
      const reservada = nuevaLlamada(instante, {
        direccion: 'saliente', estado: 'reservada', operador_id: actor, concesion_id: concesionId,
        destinatario_ref: cuerpo.destinatario_ref, contacto_ref: cuerpo.contacto_ref,
      });
      almacen.crear(org, reservada);
      return exito(202, 'SALIDA_RESERVADA', reservada);
    }
    if (accion === 'voz.consultar') return exito(200, 'LLAMADA_CONSULTADA', llamada);
    if (accion === 'voz.aceptar' && llamada.operador_id) {
      return error(409, 'LLAMADA_YA_ACEPTADA', llamada.version);
    }
    if (cuerpo.version_esperada !== llamada.version) return error(409, 'VERSION_CONFLICTO', llamada.version);
    if (accion === 'voz.aceptar') {
      if (llamada.estado !== 'ofrecida' || !disponible(actor, instante)) return error(409, 'ESTADO_NO_PERMITE', llamada.version);
      return exito(202, 'LLAMADA_ASIGNADA', cambiar(llamada, { operador_id: actor, concesion_id: concesionId, estado: 'conectando' }));
    }
    if (accion === 'voz.finalizar') {
      if (terminal(llamada)) return error(409, 'ESTADO_NO_PERMITE', llamada.version);
      // El adaptador sintético confirma el fin en el mismo comando.
      const finMinimo = Date.parse(llamada.conectada_en ?? llamada.creada_en);
      if (instante <= finMinimo) return error(409, 'ESTADO_NO_PERMITE', llamada.version);
      return exito(202, 'LLAMADA_FINALIZADA', cambiar(llamada, {
        estado: 'finalizada', finalizada_en: fecha(instante),
        resultado_tecnico: llamada.conectada_en ? 'completada' : 'cancelada',
      }));
    }
    if (!terminal(llamada) || llamada.cierre_estado !== 'pendiente') return error(409, 'ESTADO_NO_PERMITE', llamada.version);
    if (cuerpo.proximo_contacto_en !== null && !(Date.parse(cuerpo.proximo_contacto_en) > instante)) {
      return error(422, 'VALIDACION');
    }
    const cierre = {
      cierre_id: randomUUID(), llamada_id: llamada.llamada_id, actor_id: actor, estado: 'completado',
      resultado: cuerpo.resultado, proximo_contacto_en: cuerpo.proximo_contacto_en,
      completado_en: fecha(instante), version: 1,
    };
    almacen.cerrar(org, cierre, cuerpo.nota ?? null);
    cambiar(llamada, { cierre_estado: 'completado' });
    return exito(200, 'CIERRE_REGISTRADO', cierre);
  }

  function operar({ cabecera, accion, llamadaId, cuerpo, clave }) {
    return almacen.enTransaccion(() => {
      const instante = ahora().getTime();
      const identidad = identidades.verificar(cabecera, 'operador', instante);
      const correlacionId = randomUUID();
      const enAmbito = enLineaDePrueba(identidad, linea.id);
      const llamada = enAmbito && llamadaId ? almacen.buscar(org, llamadaId) : null;
      const lineaId = cuerpo?.linea_id ?? linea.id;
      const decision = acceso({
        identidad, lineaId, accion, llamada, instante, destinatarioRef: cuerpo?.destinatario_ref,
      });
      if (enAmbito && llamadaId && (!llamada ||
          (accion === 'voz.aceptar' && !almacen.esCandidato(org, llamadaId, identidad.sujeto)))) {
        decision.codigo = 'NO_ENCONTRADO';
      }
      const auditar = (resultado) => {
        const id = decision.codigo === 'AUTORIZADO' ? llamadaId ?? resultado.cuerpo?.llamada_id ?? null : null;
        almacen.auditar({
          tipo: 'operador', identidad, lineaId: enLineaDePrueba(identidad, lineaId) ? linea.id : null,
          accion, instante: fecha(instante), correlacionId, codigo: decision.codigo,
        }, resultado, id, decision.residual);
        return { ...resultado, correlacionId };
      };
      if (decision.codigo !== 'AUTORIZADO') {
        const estado = { NO_AUTENTICADO: 401, NO_ENCONTRADO: 404 }[decision.codigo] ?? 403;
        return auditar(error(estado, decision.codigo));
      }
      if ((accion === 'voz.aceptar' || accion === 'voz.iniciar') && !presentes.has(identidad.sujeto)) {
        return auditar(error(409, 'ESTADO_NO_PERMITE'));
      }
      if (llamada && accion !== 'voz.aceptar' && terminal(llamada) && instante >= limite(llamada)) {
        const vencida = llamada.cierre_estado === 'pendiente' ? cambiar(llamada, { cierre_estado: 'vencido' }) : llamada;
        return auditar(error(409, 'ESTADO_NO_PERMITE', vencida.version));
      }

      const ambito = [org, identidad.sujeto, accion, llamadaId ?? linea.id, clave];
      const huella = clave ? huellaJson(cuerpo) : null;
      const anterior = clave ? almacen.recuperar(...ambito) : null;
      if (anterior) {
        return auditar(anterior.huella === huella ? { ...JSON.parse(anterior.respuesta), codigo: 'REPETIDO' }
          : error(409, 'IDEMPOTENCIA_CONFLICTO'));
      }
      const resultado = aplicar({ accion, identidad, llamada, cuerpo, concesionId: decision.concesionId, instante });
      if (clave && resultado.cuerpo) almacen.guardar(ambito, huella, resultado);
      return auditar(resultado);
    });
  }

  return {
    operar,
    ofrecerEntrada() {
      return almacen.enTransaccion(() => {
        const instante = ahora().getTime();
        const llamada = nuevaLlamada(instante);
        almacen.crear(org, llamada);
        for (const [sujeto, perfil] of Object.entries(operadores)) {
          if (disponible(sujeto, instante) && acceso({
            identidad: { sujeto, ...perfil }, lineaId: linea.id, accion: 'voz.aceptar', instante,
          }).codigo === 'AUTORIZADO') almacen.ofrecerA(org, llamada.llamada_id, sujeto);
        }
        return llamada;
      });
    },
    confirmarConexion(llamadaId) {
      return almacen.enTransaccion(() => {
        const llamada = almacen.buscar(org, llamadaId);
        if (llamada?.estado !== 'conectando') throw new Error('No hay conexión sintética pendiente.');
        return cambiar(llamada, { estado: 'en_curso', conectada_en: ahora().toISOString() });
      });
    },
  };
}
