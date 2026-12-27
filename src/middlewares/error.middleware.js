import { normalizeError } from '../errors/normalize-error.js';

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const normalized = normalizeError(error);
  if (normalized.statusCode >= 500) {
    // No registrar valores sensibles del error original.
    console.error('[API ERROR]', normalized.code, normalized.cause?.name ?? normalized.name);
  }
  return res.status(normalized.statusCode).json({
    status: 'error',
    code: normalized.code,
    message: normalized.message,
    details: normalized.details
  });
}
