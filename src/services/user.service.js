import bcrypt from 'bcryptjs';
import { UserRepository } from '../repositories/user.repository.js';
import { USER_ROLES, DEFAULTS } from '../constants/index.js';
import { UserNotFoundError, InvalidRoleError, InvalidFieldError, EmailConflictError } from '../errors/domain-errors.js';
import { assertObjectId, parsePagination, assertBody, textField } from '../utils/validators.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class UserService {
  constructor(repository = new UserRepository()) {
    this.repository = repository;
  }

  async getAll(query) {
    return this.repository.getAll(parsePagination(query, DEFAULTS));
  }

  async getById(id) {
    assertObjectId(id);
    const user = await this.repository.getById(id);
    if (!user) throw new UserNotFoundError();
    return user;
  }

  async create(payload) {
    assertBody(payload);
    const firstName = textField(payload.firstName, 'firstName', 80);
    const lastName = textField(payload.lastName, 'lastName', 80);
    const email = textField(payload.email, 'email', 254).toLowerCase();
    const password = payload.password;
    const role = payload.role === undefined ? DEFAULTS.USER_ROLE : payload.role;

    if (!email || !EMAIL_PATTERN.test(email)) throw new InvalidFieldError('email', 'Formato inválido.');
    if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) throw new InvalidFieldError('password', 'Debe tener al menos 8 caracteres y hasta 72 bytes.');
    if (!Object.values(USER_ROLES).includes(role)) throw new InvalidRoleError(Object.values(USER_ROLES));
    if (await this.repository.findByEmail(email)) throw new EmailConflictError();

    const hashedPassword = await bcrypt.hash(password, 10);
    try {
      return await this.repository.create({ firstName, lastName, email, password: hashedPassword, role });
    } catch (error) {
      if (error.code === 11000) throw new EmailConflictError();
      throw error;
    }
  }

  async update(id, payload) {
    assertObjectId(id);
    assertBody(payload);
    const data = {};
    if (payload.firstName !== undefined) {
      data.firstName = textField(payload.firstName, 'firstName', 80);
    }
    if (payload.lastName !== undefined) {
      data.lastName = textField(payload.lastName, 'lastName', 80);
    }
    if (payload.email !== undefined) {
      const email = textField(payload.email, 'email', 254).toLowerCase();
      if (!EMAIL_PATTERN.test(email)) throw new InvalidFieldError('email', 'Formato inválido.');
      const existing = await this.repository.findByEmail(email);
      if (existing && String(existing._id).toLowerCase() !== id.toLowerCase()) throw new EmailConflictError();
      data.email = email;
    }
    if (payload.role !== undefined) {
      if (!Object.values(USER_ROLES).includes(payload.role)) throw new InvalidRoleError(Object.values(USER_ROLES));
      data.role = payload.role;
    }
    if (payload.password !== undefined) {
      if (typeof payload.password !== 'string' || payload.password.length < 8 || Buffer.byteLength(payload.password) > 72) throw new InvalidFieldError('password', 'Debe tener al menos 8 caracteres y hasta 72 bytes.');
      data.password = await bcrypt.hash(payload.password, 10);
    }
    if (!Object.keys(data).length) throw new InvalidFieldError('body', 'No hay campos válidos para actualizar.');
    let user;
    try { user = await this.repository.update(id, data); }
    catch (error) {
      if (error.code === 11000) throw new EmailConflictError(error);
      throw error;
    }
    if (!user) throw new UserNotFoundError();
    return user;
  }

  async delete(id) {
    assertObjectId(id);
    const deleted = await this.repository.softDelete(id);
    if (!deleted) throw new UserNotFoundError();
    return { message: 'Usuario desactivado correctamente.' };
  }
}
