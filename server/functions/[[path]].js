import server from '../src/index.js';

/** Cloudflare Pages sends every request here; the files in public/ are only read by the server itself. */
export const onRequest = ({ request, env }) => server.fetch(request, env);
