/** Correo transaccional a enviar, agnóstico del proveedor. */
export interface CorreoSaliente {
  para: { email: string; nombre?: string }[];
  asunto: string;
  html: string;
  /** Texto plano opcional (si se omite, el proveedor puede derivarlo del HTML). */
  texto?: string;
  cc?: { email: string; nombre?: string }[];
  cco?: { email: string; nombre?: string }[];
  /** Remitente de este correo; si se omite, el del servidor. Lo pone el decorador de remitente (Configuración → Correo entrante). */
  de?: { email: string; nombre?: string };
  /** Dirección a la que responde el destinatario (si se omite, el remitente configurado). */
  responderA?: { email: string; nombre?: string };
  /** Etiquetas para rastrear el correo en el proveedor (webhooks de entrega/rebote). */
  tags?: string[];
  /** Archivos adjuntos (contenido en base64, sin el prefijo `data:`). */
  adjuntos?: { nombre: string; contentType: string; base64: string }[];
}

/**
 * Puerto de envío de correo transaccional (hoy: Brevo). En desarrollo/tests se usa
 * un fake que solo registra los correos en memoria.
 */
export interface IEmailSender {
  enviar(correo: CorreoSaliente): Promise<void>;
}
