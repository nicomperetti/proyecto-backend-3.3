# ShipNow API — Pre-entrega Módulo 3

API Node.js + Express + MongoDB con arquitectura por capas, mocking y manejo profesional de errores. Conserva las funcionalidades de los módulos 1 y 2.

## Instalación

Requisitos: Node.js 20+, npm y MongoDB.

```bash
npm ci
```

Copiar `.env.example` a `.env` y completar:

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/shipnow
NODE_ENV=development
```

Iniciar con `npm run dev` (producción: `npm start`). La configuración falla al arrancar si falta una variable obligatoria. No subir `.env` ni `node_modules`.

## Mocking — `/api/mocks`

Los datos se generan con `@faker-js/faker`. `qty` acepta enteros entre 1 y 100; por defecto es 5.

| Método | Endpoint | Acción |
|---|---|---|
| GET | `/api/mocks/users?qty=2` | Genera clientes de prueba, rol `USER`, sin guardar. |
| GET | `/api/mocks/couriers?qty=2` | Genera repartidores, rol `COURIER`, sin guardar. |
| GET | `/api/mocks/orders?qty=2` | Genera pedidos de prueba con referencias de cliente/repartidor. |
| GET | `/api/mocks/deliveries?qty=2` | Genera entregas relacionadas con pedidos y repartidores. |
| GET | `/api/mocks/all?qty=2` | Genera un conjunto completo con IDs relacionados entre sí. |
| GET | `/api/mocks/counts` | Devuelve conteos actuales en MongoDB. |
| POST | `/api/mocks/seed?qty=10` | Inserta datos relacionados en MongoDB. |

Los GET de generación responden con `persistido: false` y no acceden a MongoDB. `/counts` sí consulta la base. Las solicitudes independientes generan IDs nuevos; usá `/all` para ver un conjunto relacionado. Para probar:

```bash
curl "http://localhost:3000/api/mocks/users?qty=2"
curl "http://localhost:3000/api/mocks/all?qty=3"
curl -X POST "http://localhost:3000/api/mocks/seed?qty=10"
curl "http://localhost:3000/api/mocks/counts"
```

`qty` en `seed` es la cantidad de clientes y pedidos. Se agregan además `ceil(qty/3)` repartidores (mínimo uno) y una entrega por pedido. Por ejemplo, `qty=10` inserta 10 clientes + 4 repartidores en `users`, 10 pedidos en `orders` y 10 entregas en `deliveries` (34 documentos en total). Los usuarios de prueba se guardan con contraseña hasheada; contraseña demo: `ShipNow123!`.

Cada POST seed agrega otro lote; no borra registros existentes. La carga usa inserciones ordenadas (usuarios, pedidos, entregas), sin transacciones: si MongoDB falla durante la operación, pueden quedar documentos de un lote parcial. Revisá los conteos antes de reintentar. Usar únicamente en una base de desarrollo/prueba, nunca en producción.

## Relaciones y constantes

Los clientes y repartidores son documentos de `users` con roles `USER` y `COURIER`. Cada pedido referencia un cliente y un repartidor; cada entrega referencia un pedido y el repartidor asignado. Los estados y prioridades se toman de `src/constants/index.js` (`ORDER_STATUS`, `ORDER_PRIORITY`, `DELIVERY_STATUS`, `USER_ROLES`), todos congelados con `Object.freeze`.

## Arquitectura

`routes → controllers → services → repositories → models`. El módulo mock sigue exactamente ese flujo: `mock.routes.js`, `mock.controller.js`, `mock.service.js`, `mock.repository.js`. Faker y reglas de generación están en Service; únicamente Repository ejecuta operaciones Mongoose (`insertMany`, `countDocuments`). Los controllers no importan Mongoose.

## Endpoints existentes

- Productos: `/api/products` (GET, POST, GET/PUT/DELETE por `:id`).
- Usuarios: `/api/users` (GET, POST, GET/PUT/DELETE por `:id`).
- Pedidos: `GET /api/orders/:id` (consulta de un pedido persistido).
- Salud: `/api/health`.

Subir a GitHub sin `node_modules` ni `.env`; el `.gitignore` ya los excluye.

## Módulo 3 — Manejo centralizado de errores

Los Services detectan los errores de negocio y lanzan excepciones personalizadas. Los Controllers únicamente gestionan respuestas exitosas y delegan todas las excepciones a `asyncHandler`; no hay respuestas de error aisladas en rutas o controladores.

```text
Route → Controller → Service → Repository → Model
           │             │           │
           └──────── asyncHandler ←──┘
                            ↓
                      next(error)
                            ↓
                   Middleware global
                            ↓
                       HTTP + JSON
```

### Archivos principales

| Archivo | Responsabilidad |
|---|---|
| `src/errors/error-dictionary.js` | Códigos, estados HTTP y mensajes públicos congelados. |
| `src/errors/app-error.js` | Clase base `AppError`; conserva código, status, detalles seguros y causa interna. |
| `src/errors/domain-errors.js` | Clases específicas: usuario, producto y pedido inexistentes, estado/rol inválido, conflicto de email, cantidad de mocks y fallas de generación/carga. |
| `src/errors/normalize-error.js` | Traduce errores técnicos de Express, Mongoose y MongoDB; usa 500 genérico para excepciones desconocidas. |
| `src/utils/async-handler.js` | Captura errores síncronos y asíncronos y los pasa a Express. |
| `src/middlewares/not-found.middleware.js` | Deriva rutas inexistentes con `next(error)`. |
| `src/middlewares/error.middleware.js` | Único punto que responde errores HTTP. Registrado al final de `app.js`. |

La lógica de negocio permanece en los Services (por ejemplo validar stock, roles, cantidades o existencia); los Repositories solo acceden a datos. El middleware no conoce reglas de negocio y no devuelve stack traces, URI, ni mensajes originales de MongoDB. Los errores de configuración al iniciar la aplicación se gestionan antes de escuchar solicitudes HTTP, como en el módulo 1.

### Contrato uniforme

Toda respuesta de error, incluso el JSON malformado o una ruta no encontrada, tiene cuatro propiedades:

```json
{
  "status": "error",
  "code": "INVALID_MOCK_QTY",
  "message": "La cantidad de mocks no es válida.",
  "details": {
    "field": "qty",
    "min": 1,
    "max": 100,
    "integer": true
  }
}
```

`details` es un objeto con información segura o `null`. Los clientes pueden usar `code` para identificar el error sin depender del mensaje. Las respuestas exitosas mantienen el formato del módulo anterior.

| HTTP | Código | Caso |
|---|---|---|
| 400 | INVALID_ID | ID distinto de un ObjectId hexadecimal de 24 caracteres. |
| 400 | INVALID_BODY / INVALID_FIELD | Cuerpo o campo incorrecto. |
| 400 | INVALID_STATUS / INVALID_ROLE | Valor fuera de las constantes permitidas. |
| 400 | INVALID_PAGINATION | Página o límite incorrectos. |
| 400 | INVALID_MOCK_QTY | Cantidad negativa, cero, decimal, no numérica, duplicada o superior a 100. |
| 400 | INVALID_JSON / VALIDATION_ERROR | JSON inválido o validación del modelo. |
| 404 | USER_NOT_FOUND / PRODUCT_NOT_FOUND / ORDER_NOT_FOUND | ID válido sin registro disponible. |
| 404 | MOCK_RESOURCE_NOT_FOUND / ROUTE_NOT_FOUND | Recurso mock o ruta inexistente. |
| 409 | EMAIL_CONFLICT / DUPLICATE_RECORD | Email repetido o restricción de unicidad. |
| 413 | PAYLOAD_TOO_LARGE | Cuerpo mayor al límite configurado. |
| 415 | UNSUPPORTED_ENCODING | Codificación no compatible. |
| 500 | MOCK_GENERATION_FAILED / MOCK_SEED_FAILED | Fallo al generar o insertar datos de prueba. |
| 500 | INTERNAL_ERROR | Excepción inesperada. |
| 503 | DATABASE_UNAVAILABLE | Error de conectividad reconocido fuera de seed. |

### Pruebas manuales en Postman o curl

Con la API iniciada, probá estos casos (en PowerShell usá `curl.exe`):

```bash
curl -i "http://localhost:3000/api/mocks/users?qty=-5"
curl -i -X POST "http://localhost:3000/api/mocks/seed?qty=abc"
curl -i -X POST "http://localhost:3000/api/mocks/seed?qty=101"
curl -i "http://localhost:3000/api/mocks/desconocido"
curl -i "http://localhost:3000/api/products?status=INVALID"
curl -i "http://localhost:3000/api/users/no-es-un-id"
curl -i "http://localhost:3000/api/orders/000000000000000000000000"
curl -i "http://localhost:3000/api/no-existe"
curl -i -X POST "http://localhost:3000/api/products" -H "Content-Type: application/json" -d '{"name":"Caja","price":-10}'
```

El pedido con ID de ejemplo devuelve 404 si no existe en la base. Para probar una falla real de seed, usar exclusivamente una base de prueba: iniciar la API, interrumpir la conexión de MongoDB y enviar un POST seed válido; luego restablecer la conexión. El fallo de inserción se traduce a `MOCK_SEED_FAILED`, sin detalles sensibles. Según el estado de la conexión puede haber una espera antes de recibir el error.

### Pruebas automatizadas

```bash
npm run check
npm test
```

Las pruebas usan el servidor Express real en un puerto temporal y reemplazan las operaciones de Repository relevantes con respuestas simuladas. No requieren MongoDB ni `.env`. Incluyen errores HTTP, fallas de generación e inserción de mocks, datos válidos, esquemas y relaciones. La inserción real en MongoDB se verifica por separado con los comandos de pruebas manuales.

La versión usa `bcryptjs` para ahorrar la compilación de dependencias nativas, manteniendo el formato de hashes bcrypt. No incluye autenticación/autorización; es una API de práctica local y no está preparada para publicarse en producción.

## Entrega en GitHub

Descomprimí el ZIP y copiá los archivos de su carpeta `shipnow` dentro de tu repositorio existente, conservando la carpeta oculta `.git`. Desde ese repositorio:

```bash
git status
git add .
git commit -m "Modulo 3: manejo centralizado de errores"
git push
```

No incluir `.env` ni `node_modules`. Enviá el enlace de tu repositorio a la plataforma de cursada.
