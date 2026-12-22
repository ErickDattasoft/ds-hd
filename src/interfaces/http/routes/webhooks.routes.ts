import { Router } from 'express';
import type { Container } from '../../../config/container.js';

/** Endpoints de webhooks entrantes (sin sesión, sin CSRF — protegidos por `?key=`). */
export function webhookRoutes(container: Container): Router {
  const r = Router();
  r.post('/brevo', (req, res) => container.resolve('brevoWebhookController').handle(req, res));
  r.post('/correo-entrante', (req, res) => container.resolve('correoEntranteWebhookController').handle(req, res));
  // 🔌 Conector de Sticky Notes (se identifica con su clave en Authorization: Bearer).
  r.post('/sticky-notes', (req, res) => container.resolve('notasController').conectorApiPost(req, res));
  return r;
}
