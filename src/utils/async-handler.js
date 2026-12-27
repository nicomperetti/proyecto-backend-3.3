// Captura excepciones síncronas y rechazos de promesas en Express 4.
export const asyncHandler = handler => (req, res, next) =>
  Promise.resolve().then(() => handler(req, res, next)).catch(next);
