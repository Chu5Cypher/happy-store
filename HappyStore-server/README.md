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

For an existing database, apply
`database/migrations/20261224_add_news_and_product_reviews.sql` in phpMyAdmin
after selecting `happystore`. This additive migration creates the news and
product-review tables and inserts two starter HappyStore articles only when
they are not already present. Do not run `database/schema.sql` to apply this
change. News previously stored only in a browser's local storage is not
automatically imported into MySQL.

## API and checks

- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, and `GET /api/auth/me`
- `POST /api/auth/google` verifies Google Identity Services ID tokens on the
  server. Accounts already registered with a password are not linked
  automatically; customers must continue using their existing sign-in method.

## Google sign-in and order receipt email

For an existing database, apply
`database/migrations/20261223_add_google_auth_and_order_receipts.sql` once.
It allows passwordless Google accounts and creates a unique delivery record
per order. Do not run `database/schema.sql` against an existing database.
Checkout uses a per-user UUID idempotency key, so retrying the same submitted
order returns the existing order instead of decrementing stock or creating a
second receipt.

Create a Google OAuth client ID for a Web application in Google Cloud Console.
Add the deployed storefront origin and local development origin to its
authorized JavaScript origins. Set the same client ID as `VITE_GOOGLE_CLIENT_ID`
in `HappyStore-client/.env` and `GOOGLE_CLIENT_ID` in
`HappyStore-server/.env`; these example files are blank until configured.
Restart the client and server after setting the variables (rebuild the client
for production). If the login page says Google is not enabled, its client ID
is missing from the client environment; if the API reports missing
`GOOGLE_CLIENT_ID`, the server environment is not configured. This Google
Identity Services button uses authorized JavaScript origins; no OAuth client
secret is needed in the browser. The server verifies ID token signature,
issuer, expiration, audience, and verified-email claim. A new verified Google
identity creates a customer account. If the email already belongs to a
password account, sign in with that existing method; automatic account linking
is deliberately disabled.

Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`,
`SMTP_PASSWORD`, and `SMTP_FROM` on the server to enable order receipts.
Set `SUPPORT_EMAIL` to the administrator inbox that receives customer support
messages (if blank, `ADMIN_EMAIL` is used); admin replies are emailed to the
customer's registered address when SMTP is configured.
`PUBLIC_APP_URL` must be a publicly reachable storefront URL in production so
email clients can load product images. When SMTP settings are absent, order
placement still succeeds and no email is sent. Each order gets at most one
automatic send attempt; failed attempts are recorded and are not retried
automatically, avoiding duplicate invoices. SMTP delivery should be tested
with a sandbox account before production. For Gmail, enable 2-Step
Verification, create an App Password, and use that password (without the
displayed spaces) as `SMTP_PASSWORD`; do not use the normal Google account
password. Keep these real values in the ignored local `.env`, never in Git.
For Gmail `EAUTH` errors, revoke any exposed App Password and create a new one
after enabling 2-Step Verification. The API removes formatting whitespace from
Gmail App Passwords; verify the account, App Password, SMTP username and sender
address, then use the admin **Gửi hóa đơn** button to retry delivery. Other SMTP
providers retain password whitespace unchanged.

Administrators can view all orders and resend a receipt from the order section.
The resend endpoint is admin-only and sends to the registered email attached to
that order; orders without a customer email cannot be resent.

Administrators select product, banner, and news images from the existing files
under `HappyStore-client/public/images`. The admin-only
`GET /api/images` endpoint recursively lists those assets; it does not upload,
write, or create directories when an existing image is selected. If an admin
chooses an image from outside the library, the client asks for the project
folder and copies it into the existing `HappyStore-client/public/images`
directory; it does not create missing directories or overwrite files. An image
with matching content already in the library is selected without making a
duplicate. This import flow uses the File System Access API and requires a
supported browser such as current Chrome or Edge. For a different deployment
layout, set `PUBLIC_IMAGES_DIR` to the absolute path of the existing client
`public/images` directory; the client host must serve that same directory.

## Customer support chat

Apply `database/migrations/20261223_add_support_chat.sql` once in phpMyAdmin
after selecting the existing `happystore` database. Customer messages and
administrator replies are stored in MySQL and remain available after logout
and sign-in. The customer widget refreshes the conversation every few seconds
while open; administrators can review and reply from the **Tin nhắn phản hồi**
section of the admin dashboard. Messages require a signed-in customer.
Configured SMTP sends a notification to `SUPPORT_EMAIL` (or `ADMIN_EMAIL` as
a fallback) when a customer writes, and emails an administrator's reply to the
customer. Email delivery errors do not discard saved messages.
- `GET /api/banners` returns active homepage banners, images, and linked product
  targets. `GET /api/brands` returns featured brands with configured logos.
- Banner management uses admin-only `GET /api/banners/admin`,
  `POST /api/banners`, `PUT /api/banners/:id`, and `DELETE /api/banners/:id`.
- Admin image selection uses `GET /api/images`; the endpoint requires an
  administrator and only returns image files already present in the image
  directory.
- Product reads are public. Product create, update, and delete require an
  authenticated admin.
- `GET /api/categories`
- `GET /api/news` returns published articles; admin-only
  `GET /api/news/admin`, `POST /api/news`, `PUT /api/news/:id`, and
  `DELETE /api/news/:id` manage articles.
- `GET /api/reviews/products/:productId` returns approved reviews. Signed-in
  customers can submit at `POST /api/reviews/products/:productId`; reviews
  start hidden until an administrator approves them through
  `GET /api/reviews/admin`, `PATCH /api/reviews/:id/approval`, or
  `DELETE /api/reviews/:id`. The server binds review authorship to the
  authenticated account.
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
