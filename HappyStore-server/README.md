# HappyStore API

Express API for the existing HappyStore MySQL schema. The service uses the
`happystore` database and its `products`, `categories`, `brands`, `users`,
`orders`, and `order_items` tables. Product responses are mapped to the
HappyStore client `ProductItem` contract; the ShopMini examples are not used as
application data.

## Run locally

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env` and configure the local MySQL host, user,
   password, database, and client origin. Never commit `.env`.
3. Start MySQL and run `npm run dev`. The server verifies the database
   connection before listening on port 4000.
4. Use `requests.http` with the VS Code REST Client extension to exercise the
   health, catalog, and order endpoints.

`database/schema.sql` begins with `DROP DATABASE IF EXISTS happystore` and
recreates the database. Do not run it against an existing or valuable database.
`database/seed.sql` inserts catalog fixtures and should not be re-run against a
database that already contains those rows.

## API and checks

- `GET /api/health`
- `GET /api/categories`
- `GET /api/products` supports filtering, sorting, and pagination.
- `GET /api/products/:id`, `POST /api/products`, `PUT /api/products/:id`, and
  `DELETE /api/products/:id` provide catalog CRUD.
- `POST /api/orders` calculates prices from MySQL and reserves stock within a
  transaction. `GET /api/orders/:id` returns the recorded order.
- `npm test` runs validation, API response, product mapping, and transaction
  tests without requiring a running MySQL server.
