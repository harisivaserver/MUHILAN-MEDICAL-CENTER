/**
 * Public, non-secret frontend configuration.
 *
 * Leave API_BASE empty when the static site and FastAPI app are deployed
 * together (the included root vercel.json proxies /api/* to the Python app).
 * For a separate backend deployment, set API_BASE to that origin, e.g.
 *   window.MMC_API_BASE_URL = 'https://mmc-api.example.com';
 * Never place service-role, database, JWT or payment secrets in this file.
 */
window.MMC_API_BASE_URL = window.MMC_API_BASE_URL || '';
