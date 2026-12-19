# HappyStore API

Express API for the existing HappyStore MySQL schema. The service uses the
`happystore` database and its `products`, `categories`, `brands`, `users`,
`orders`, and `order_items` tables. Product responses are mapped to the
HappyStore client `ProductItem` contract; the ShopMini examples are not used as
application data.

## Run locally

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env` and configure the local MySQL host, user,
   password, database, client origin, and a random `JWT_SECRET` of at least
   32 characters. Never commit `.env`.
3. Start MySQL and run `npm run dev`. The server verifies the database
   connection before listening on port 4000.
4. To provision an administrator, set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and
   optionally `ADMIN_FULL_NAME` in the ignored local `.env`, then run
   `npm run create-admin`. The password is bcrypt-hashed before storage; there
   is no built-in admin account.
5. Use `requests.http` with the VS Code REST Client extension. Register or log
   in and copy the returned token into the customer or admin token variable
   for protected calls. Replace all example credentials before use.

`database/schema.sql` begins with `DROP DATABASE IF EXISTS happystore` and
recreates the database. Do not run it against an existing or valuable database.
`database/seed.sql` inserts catalog fixtures and should not be re-run against a
database that already contains those rows.

For an existing HappyStore database, apply
`database/migrations/20261219_add_banners_and_brand_logos.sql` in phpMyAdmin or
MySQL Workbench. This additive migration creates the banner table, fills missing
featured-brand logo paths, and seeds banners only for product codes already in
the catalog. It does not drop or recreate the database. New installations can
use the `banners` table in `database/schema.sql` and the banner rows in
`database/seed.sql`.
To switch an existing database to the four supplied homepage banner images,
apply `database/migrations/20261219_use_banner_folder_images.sql`, then apply
`database/migrations/20261219_normalize_banner_image_paths.sql` to update older
image URLs. The client serves these assets from
`HappyStore-client/public/images/banners`.

## API and checks

- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, and `GET /api/auth/me`
- `GET /api/banners` returns active homepage banners, images, and linked product
  targets. `GET /api/brands` returns featured brands with configured logos.
- Banner management uses admin-only `GET /api/banners/admin`,
  `POST /api/banners`, `PUT /api/banners/:id`, and `DELETE /api/banners/:id`.
- Product reads are public. Product create, update, and delete require an
  authenticated admin.
- `GET /api/categories`
- `GET /api/products` supports filtering, sorting, and pagination.
- `GET /api/products/:id`, `POST /api/products`, `PUT /api/products/:id`, and
  `DELETE /api/products/:id` provide catalog CRUD.
- Orders require authentication, calculate prices from MySQL, and reserve
  stock within a transaction. Users can list their orders at
  `GET /api/orders/my`; `GET /api/orders/:id` enforces order ownership (admins
  may inspect other users' orders).
- Admin roles are assigned only by server-side provisioning. There is no
  browser-side role editor or public customer-account listing.
- `npm test` runs validation, API response, product mapping, and transaction
  tests without requiring a running MySQL server.
