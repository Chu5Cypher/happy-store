# HappyStore client

HappyStore is a React and TypeScript storefront. Product listings, product details,
and checkout use the Express API in `../HappyStore-server`; there is no local
sample-product or local-order fallback.

## Run locally

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env`. Set `VITE_API_URL` to the server API base URL,
   normally `http://localhost:4000/api`.
3. Start the server from `../HappyStore-server` after configuring its local
   `.env` and connecting it to the existing `happystore` MySQL database.
4. Start the client with `npm run dev`.

The server allows browser requests only from the configured `CLIENT_URL`.
Update both local environment files if Vite selects a different port.

## Checks

- `npm run build` runs the TypeScript project build and Vite production build.
- `npm run lint` runs Oxlint.

The UI maps the HappyStore product columns to `ProductItem`, including category
code, brand, current price, age range, stock, and product images. Existing
wishlist, cart, news, reviews, and support-chat browser state remain local.
Orders and stock changes are recorded by the server, not browser storage.
The home banner and featured brand tiles load from `/api/banners` and
`/api/brands`; apply the additive banner migration before using the updated
home page with an existing database. Banner calls open their associated product
detail page. Product cards show one cover image, while the detail page displays
the full image gallery.
Registration, login, and session restoration use the API; bearer tokens are
stored in browser local storage and sent with protected requests. Checkout,
order confirmation, order history, and admin product changes require a
server-verified account. Admin accounts must be provisioned with the server's
`npm run create-admin` command; the client contains no default credentials or
role editor. The admin product editor manages the detail-page image gallery:
add or remove HTTPS/local `/images/` URLs and select the primary image.
