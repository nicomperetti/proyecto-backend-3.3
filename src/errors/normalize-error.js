import { AppError } from './app-error.js';
import { ERROR_CODES as C } from './error-dictionary.js';

// Traduce errores técnicos sin incluir valores de entrada, credenciales o trazas.
export function normalizeError(error) {
  if (error instanceof AppError) return error;
  const options = { cause: error };
  if (error?.type === 'entity.parse.failed' || error?.type === 'request.aborted' || error?.type === 'request.size.invalid') return new AppError(C.INVALID_JSON, options);
  if (error?.type === 'entity.too.large' || error?.type === 'parameters.too.many') return new AppError(C.PAYLOAD_TOO_LARGE, options);
  if (error?.type === 'encoding.unsupported' || error?.type === 'charset.unsupported') return new AppError(C.UNSUPPORTED_ENCODING, options);
  if (error instanceof URIError) return new AppError(C.INVALID_ID, options);
  if (error?.name === 'ValidationError') return new AppError(C.VALIDATION_ERROR, options);
  if (error?.name === 'CastError') return new AppError(C.INVALID_ID, options);
  if (error?.code === 11000) return new AppError(C.DUPLICATE_RECORD, options);
  if (['MongoNetworkError', 'MongoNetworkTimeoutError', 'MongoServerSelectionError', 'MongooseServerSelectionError', 'MongoNotConnectedError', 'MongoTopologyClosedError'].includes(error?.name)) return new AppError(C.DATABASE_UNAVAILABLE, options);
  return new AppError(C.INTERNAL_ERROR, options);
}
