# Command Center Web Client

The static browser app is served by the local API. It has no build pipeline or third-party runtime dependencies yet. For Cloudflare Pages, publish this directory as the static asset output and keep the Pages Functions proxy in the repository-root `functions/` directory; see [`docs/cloudflare-pages-backend.md`](../../../docs/cloudflare-pages-backend.md). For Vercel, use this directory as the project root and set `ERICORE_API_ORIGIN`; see [`docs/vercel.md`](../../../docs/vercel.md).

- `index.html`: shell, navigation, accessibility live region.
- `app.js`: session bootstrap, API client, page rendering, forms, and review actions.
- `styles.css`: responsive dark-first design system.

The client does not hold Delphi credentials. Do not add secrets, private source catalogues, or odds displays. Escape untrusted values before rendering HTML.
