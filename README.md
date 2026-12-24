# GITZ.my

Malaysian electronics, IT and AV storefront. This project runs on Next.js 16.3.4, React 19 and Node.js 24. It includes the IT and AV catalogue, DUVIX pages, English, Malay and Chinese interfaces, light and dark themes, enquiries, customer accounts, administration and an approval-based dealer portal.

## Run locally

Use Node.js 24.x and npm from the project root. The archive has no enclosing directory, so extract it into an empty folder. Preserve the hidden files.

```sh
npm ci
npm run build
npm start
```

Open [localhost:3000](http://localhost:3000). Run `npm run dev` for development or `npm run typecheck` to check TypeScript. Use HTTPS for public access. Sign-in uses secure HTTP-only cookies. Use localhost or HTTPS during local testing.

No environment variables are needed to build the project, browse the store or submit an enquiry. The server must be able to write to its data folder. It creates the SQLite database and applies the ordered SQL files in `drizzle/` on first use. No external SQL server, database command, storage bucket or authentication provider is required.

## Deploy to Hostinger

1. Extract the ZIP into a clean repository and push the contents to GitHub, including `.gitignore`, `.env.example`, `package-lock.json` and the SQL files. A private repository keeps the catalogue sources private. You can also upload the ZIP directly to a Node.js Web App.
2. In hPanel, create a Web App and select the repository or file upload. Choose the Next.js preset and review the settings below.
3. Set the server environment variables described below. Confirm the data directory will survive redeployments before accepting applications or orders.
4. Deploy with HTTPS. Open the home page, a product page, `/brand/duvix` and `/dealer`. Check the owner account, submit a test quote and verify the reference in the admin panel.

| Setting | Value |
| --- | --- |
| Framework | Next.js with server rendering |
| Node.js | 24.x |
| Project root | `.` |
| Package manager | npm |
| Install | `npm ci` with development dependencies available during the build |
| Build | `npm run build` |
| Output directory, if prompted | `.next` |
| Start | `npm start` |

Next.js listens on `0.0.0.0` and uses the host-provided `PORT`. The app needs the Node.js runtime, its dependencies, `public/` and `drizzle/` at run time. Keep the standard Next.js project structure. The API needs the public Host header to match the browser origin when a reverse proxy handles HTTPS.

See [Hostinger’s Node.js deployment guide](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/) for the current hPanel workflow.

## Owner access and data

For local configuration, copy `.env.example` to `.env.local` and restart. For Hostinger, use private server environment variables. Keep credentials out of source control and do not give them a `NEXT_PUBLIC_` prefix.

| Variable | Purpose |
| --- | --- |
| `GITZ_ADMIN_EMAIL` | Dedicated owner email. Use a separate address from any customer account. |
| `GITZ_ADMIN_PASSWORD` | Unique owner password of 16–128 characters. Both credentials must be set for owner access. Rotating them and restarting invalidates existing owner sessions. |
| `GITZ_DATA_DIR` | Absolute path to a writable, private, persistent directory outside the public web root and replaceable deployment directory. Defaults to `./data` for local use. |

Sign in through **Account**, then select **Manage store**. On a phone, open the menu to find Account. Customer registrations cannot grant owner access. The **Dealers** tab contains applications and dealer price imports. Verify each business and email manually before approval. Dealers use separate accounts at `/dealer`. Only signed-in, approved dealers can use the dealer list and CSV download. Revocation ends existing access. Copies already downloaded will remain with the recipient. No dealer prices have been invented. Products without a rate are available on request.

The database file is `gitz.sqlite`. Uploaded images are in `uploads/` under the same data folder. This design requires one persistent local filesystem with SQLite file locking. Confirm that your hosting plan provides it. A fresh or ephemeral release directory can lose data when replaced. Stop writes and back up the complete data directory, including any SQLite sidecar files and uploads, before moving or replacing it. Keep backups private. Move to a managed database and durable object storage if the deployment needs multiple independent instances.

## What the source export contains

- All bundled catalogue data, local images, logos, icons, fonts and licence files. Some reference listings share category illustrations.
- The full application and its runtime SQL migrations. User accounts, sessions, submitted enquiries, uploaded runtime files and private dealer rates start empty. This is a source export of the storefront and contains no live database dump or credentials.
- Quote requests, questions, reviews and business forms save records in the local database. Review them under **Manage store → Orders & enquiries**. WhatsApp links open a draft for the visitor. No SMTP delivery, automatic email verification or password-reset mail is configured.
- The existing storefront retains test checkout, sample prices and search-engine indexing disabled. It does not process real payments. Confirm products, stock, tax, shipping and payment arrangements before taking real orders. Review the robots settings in `app/layout.tsx` before public indexing and keep the dealer page private. Canonical product and sitemap links use `https://gitz.my`.

## Projection and AV catalogue

The 24 December 2026 import maps 546 public ProjectorDisplay product pages to 508 new enquiry listings and 35 existing models, consolidating three repeated pages. The source page IDs are recorded in lib/av-source-map.json. The 99 package and size options are selectable on the 23 corresponding listings. Guide prices are snapshots in MYR. Variable products, conflicting prices, unavailable products and missing prices require a quote. No source stock is assigned. Existing catalogue overrides take priority.

The npm development and build scripts expand vendor/av into individually cacheable WebP files. Run node scripts/prepare-av.mjs before invoking Next directly. The four lamps without source photography use the shared illustration. Keep the image packs server-side and deploy the generated public/img files with the site.
