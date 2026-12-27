// Única fuente de códigos, mensajes públicos y estados HTTP.
const entry = (status, message) => Object.freeze({ status, message });

export const ERROR_DICTIONARY = Object.freeze({
  INVALID_ID: entry(400, 'El identificador no es válido.'),
  INVALID_BODY: entry(400, 'El cuerpo debe ser un objeto JSON.'),
  INVALID_FIELD: entry(400, 'Uno o más campos no son válidos.'),
  INVALID_STATUS: entry(400, 'El estado indicado no es válido.'),
  INVALID_ROLE: entry(400, 'El rol indicado no es válido.'),
  INVALID_PAGINATION: entry(400, 'La paginación debe contener enteros positivos.'),
  INVALID_MOCK_QTY: entry(400, 'La cantidad de mocks no es válida.'),
  INVALID_JSON: entry(400, 'El cuerpo contiene JSON inválido.'),
  VALIDATION_ERROR: entry(400, 'Los datos no cumplen las validaciones.'),
  USER_NOT_FOUND: entry(404, 'Usuario no encontrado.'),
  PRODUCT_NOT_FOUND: entry(404, 'Producto no encontrado.'),
  ORDER_NOT_FOUND: entry(404, 'Pedido no encontrado.'),
  MOCK_RESOURCE_NOT_FOUND: entry(404, 'Tipo de recurso mock no reconocido.'),
  ROUTE_NOT_FOUND: entry(404, 'Ruta no encontrada.'),
  EMAIL_CONFLICT: entry(409, 'Ya existe un usuario con ese email.'),
  DUPLICATE_RECORD: entry(409, 'Ya existe un registro con un dato único enviado.'),
  PAYLOAD_TOO_LARGE: entry(413, 'El cuerpo de la solicitud supera el tamaño permitido.'),
  UNSUPPORTED_ENCODING: entry(415, 'La codificación del cuerpo no es compatible.'),
  MOCK_GENERATION_FAILED: entry(500, 'No se pudieron generar los datos de prueba.'),
  MOCK_SEED_FAILED: entry(500, 'No se pudo completar la carga de datos de prueba. Revisá los conteos antes de reintentar.'),
  DATABASE_UNAVAILABLE: entry(503, 'La base de datos no está disponible temporalmente.'),
  INTERNAL_ERROR: entry(500, 'Error interno del servidor.')
});

export const ERROR_CODES = Object.freeze(
  Object.fromEntries(Object.keys(ERROR_DICTIONARY).map(code => [code, code]))
);
