import { AppError } from '../errors/app-error.js';
import { ERROR_CODES as C } from '../errors/error-dictionary.js';
import { InvalidFieldError } from '../errors/domain-errors.js';

export function assertObjectId(id) {
  if (typeof id !== 'string' || !/^[a-fA-F0-9]{24}$/.test(id)) throw new AppError(C.INVALID_ID);
}
export function assertBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new AppError(C.INVALID_BODY);
}
export function textField(value, field, max, allowEmpty = false) {
  if (typeof value !== 'string' || (!allowEmpty && !value.trim()) || value.trim().length > max) {
    throw new InvalidFieldError(field, 'Debe ser texto válido de hasta ' + max + ' caracteres.');
  }
  return value.trim();
}
export function numberField(value, field, integer = false) {
  if ((typeof value !== 'number' && typeof value !== 'string') || String(value).trim() === '') {
    throw new InvalidFieldError(field, 'Debe ser un número no negativo.');
  }
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || (integer && !Number.isSafeInteger(n))) {
    throw new InvalidFieldError(field, integer ? 'Debe ser un entero no negativo.' : 'Debe ser un número no negativo.');
  }
  return n;
}
export function parsePagination(query, defaults) {
  const parse = (raw, fallback) => {
    if (raw === undefined) return fallback;
    if (typeof raw !== 'string' || !/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw)) || Number(raw) < 1) {
      throw new AppError(C.INVALID_PAGINATION);
    }
    return Number(raw);
  };
  const page = parse(query.page, defaults.PAGE);
  const limit = Math.min(parse(query.limit, defaults.LIMIT), defaults.MAX_LIMIT);
  if (!Number.isSafeInteger((page - 1) * limit)) throw new AppError(C.INVALID_PAGINATION);
  return { page, limit };
}
