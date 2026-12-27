import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/error-dictionary.js';

export function notFoundHandler(req, res, next) {
  next(new AppError(ERROR_CODES.ROUTE_NOT_FOUND));
}
