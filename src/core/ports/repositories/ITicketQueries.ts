import type { Ticket } from '../../entities/Ticket.js';

/** Filtros para listar/contar tickets. */
export interface FiltroTickets {
  estado?: string;
  prioridad?: string;
  grupo?: string;
  agenteAsignadoUid?: string;
  /**
   * Tickets de este agente: por uid o por su nombre en "Agente" / "Canalizado a" (ver
   * `ticketEsDeAgente`). Se filtra en memoria.
   */
  deAgente?: { uid: string; nombre: string };
  /**
   * Alcance de un agente sin `tickets:leer_todos`: los suyos (como `deAgente`) más los que nadie
   * tiene asignados todavía (o que tiene un admin sin canalizar, ver `ticketDisponibleParaEquipo`).
   * Se filtra en memoria.
   */
  alcanceAgente?: { uid: string; nombre: string; admins?: readonly { uid: string; nombre: string }[] };
  /** `true` = solo sin asignar. */
  sinAsignar?: boolean;
  empresaId?: string;
  solicitanteUid?: string;
  canal?: string;
  /** Excluye estados finales (resuelto/cerrado). */
  soloAbiertos?: boolean;
  /** `true` = solo tickets con atención programada (agenda), ordenados por fecha/hora asc. */
  soloProgramados?: boolean;
  /** Busca en asunto, #, empresa, contacto y agente (como el buscador del CRM viejo). */
  texto?: string;
  tipo?: string;
  /** Estado de facturación (`no_facturado`, `facturado`…). */
  facturacion?: string;
  limite?: number;
  /** `true` = solo los que tienen o tuvieron plática con el cliente (ver `Ticket.conPlatica`). */
  conPlatica?: boolean;
  /** `true` = solo pre-tickets de la captura rápida, por revisar. */
  preTicket?: boolean;
  /** Solo los 🆕 «Sin empresa creada» (ver `TicketProps.empresaPorCrear`). */
  empresaPorCrear?: boolean;
  /**
   * Solo tickets de este distribuidor (filtro de la lista o restricción del usuario). Los
   * tickets de antes del campo no lo traen y cuentan como DATTASOFT.
   */
  distribuidor?: string;
  /** `false` (por defecto en las vistas normales) excluye tickets en la papelera. */
  archivado?: boolean;
}

/** Carga de trabajo de un agente para el panel de asignación. */
export interface CargaAgente {
  agenteUid: string;
  agenteNombre: string;
  grupo: string | null;
  capacidadMax: number;
  disponibleAsignacion: boolean;
  abiertos: number;
  vencidos: number;
}

/** Columna del tablero kanban. */
export interface ColumnaKanban {
  estado: string;
  tickets: Ticket[];
}

/** Lado consulta (lectura) de tickets: listados, tablero y agregados. */
export interface ITicketQueries {
  listar(filtro: FiltroTickets): Promise<Ticket[]>;
  contar(filtro: FiltroTickets): Promise<number>;
  tablero(filtro: FiltroTickets, estados: readonly string[]): Promise<ColumnaKanban[]>;
  cargaPorAgente(agentes: { uid: string; nombre: string; grupo: string | null; capacidadMax: number; disponibleAsignacion: boolean }[], ahora: Date): Promise<CargaAgente[]>;
}
