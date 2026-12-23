export async function onRequest(context) {
  const assetUrl = new URL('/', context.request.url);
  return context.env.ASSETS.fetch(new Request(assetUrl, context.request));
}
