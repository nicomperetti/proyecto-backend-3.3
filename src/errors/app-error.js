import { ERROR_DICTIONARY } from './error-dictionary.js';

export class AppError extends Error {
  constructor(code, { details = null, cause } = {}) {
    const definition = ERROR_DICTIONARY[code];
    if (!definition) throw new TypeError('Código de error no registrado: ' + code);
    super(definition.message, { cause });
    this.name = new.target.name;
    this.code = code;
    this.statusCode = definition.status;
    this.details = details;
  }
}
