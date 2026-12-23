const BACKEND_ORIGIN = 'https://brushblitz.buildd.workers.dev';

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const targetUrl = `${BACKEND_ORIGIN}${url.pathname}${url.search}`;
  const req = new Request(targetUrl, context.request);
  return fetch(req);
}
