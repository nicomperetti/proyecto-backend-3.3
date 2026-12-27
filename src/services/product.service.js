import { ProductRepository } from '../repositories/product.repository.js';
import { PRODUCT_STATUS, DEFAULTS } from '../constants/index.js';
import { ProductNotFoundError, InvalidStatusError, InvalidFieldError } from '../errors/domain-errors.js';
import { assertObjectId, parsePagination, assertBody, textField, numberField } from '../utils/validators.js';

export class ProductService {
  constructor(repository = new ProductRepository()) {
    this.repository = repository;
  }

  async getAll(query) {
    const { page, limit } = parsePagination(query, DEFAULTS);
    const status = query.status;
    if (status !== undefined && !Object.values(PRODUCT_STATUS).includes(status)) {
      throw new InvalidStatusError(Object.values(PRODUCT_STATUS));
    }
    return this.repository.getAll({ page, limit, status, search: query.search === undefined ? undefined : textField(query.search, 'search', 200, true) });
  }

  async getById(id) {
    assertObjectId(id);
    const product = await this.repository.getById(id);
    if (!product) throw new ProductNotFoundError();
    return product;
  }

  async create(payload) {
    assertBody(payload);
    const name = textField(payload.name, 'name', 120);
    const price = numberField(payload.price, 'price');
    const stock = numberField(payload.stock === undefined ? 0 : payload.stock, 'stock', true);
    return this.repository.create({
      name, description: payload.description === undefined ? '' : textField(payload.description, 'description', 1000, true),
      price, stock,
      status: stock > 0 ? PRODUCT_STATUS.AVAILABLE : PRODUCT_STATUS.OUT_OF_STOCK
    });
  }

  async update(id, payload) {
    assertObjectId(id);
    assertBody(payload);
    const data = {};
    if (payload.name !== undefined) data.name = textField(payload.name, 'name', 120);
    if (payload.description !== undefined) data.description = textField(payload.description, 'description', 1000, true);
    if (payload.price !== undefined) data.price = numberField(payload.price, 'price');
    if (payload.stock !== undefined) {
      data.stock = numberField(payload.stock, 'stock', true);
      data.status = data.stock > 0 ? PRODUCT_STATUS.AVAILABLE : PRODUCT_STATUS.OUT_OF_STOCK;
    }
    if (!Object.keys(data).length) throw new InvalidFieldError('body', 'No hay campos válidos para actualizar.');
    const product = await this.repository.update(id, data);
    if (!product) throw new ProductNotFoundError();
    return product;
  }

  async delete(id) {
    assertObjectId(id);
    const deleted = await this.repository.softDelete(id);
    if (!deleted) throw new ProductNotFoundError();
    return { message: 'Producto desactivado correctamente.' };
  }
}
