import { AppError } from './app-error.js';
import { ERROR_CODES as C } from './error-dictionary.js';
import { DEFAULTS } from '../constants/index.js';

export class UserNotFoundError extends AppError {
  constructor() { super(C.USER_NOT_FOUND); }
}
export class ProductNotFoundError extends AppError {
  constructor() { super(C.PRODUCT_NOT_FOUND); }
}
export class OrderNotFoundError extends AppError {
  constructor() { super(C.ORDER_NOT_FOUND); }
}
export class InvalidStatusError extends AppError {
  constructor(allowed) { super(C.INVALID_STATUS, { details: { field: 'status', allowed } }); }
}
export class InvalidRoleError extends AppError {
  constructor(allowed) { super(C.INVALID_ROLE, { details: { field: 'role', allowed } }); }
}
export class InvalidFieldError extends AppError {
  constructor(field, reason) { super(C.INVALID_FIELD, { details: { field, reason } }); }
}
export class EmailConflictError extends AppError {
  constructor(cause) { super(C.EMAIL_CONFLICT, { cause }); }
}
export class InvalidMockQuantityError extends AppError {
  constructor() {
    super(C.INVALID_MOCK_QTY, { details: { field: 'qty', min: 1, max: DEFAULTS.MAX_MOCK_QTY, integer: true } });
  }
}
export class MockGenerationError extends AppError {
  constructor(cause) { super(C.MOCK_GENERATION_FAILED, { cause }); }
}
export class MockSeedError extends AppError {
  constructor(cause) { super(C.MOCK_SEED_FAILED, { cause }); }
}
