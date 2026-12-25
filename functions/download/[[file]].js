const APK_URL =
  'https://github.com/Parth19Chovatiya/BrushBlitz/releases/latest/download/BrushBlitz-debug.apk';

export async function onRequest(context) {
  const { request } = context;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const upstreamHeaders = new Headers({
    'User-Agent': 'BrushBlitz-App-Download/1.0',
  });
  const range = request.headers.get('Range');
  if (range) upstreamHeaders.set('Range', range);

  try {
    const upstream = await fetch(APK_URL, {
      method: request.method,
      headers: upstreamHeaders,
      redirect: 'follow',
    });

    if (!upstream.ok && upstream.status !== 206) {
      return Response.redirect(
        'https://github.com/Parth19Chovatiya/BrushBlitz/releases/latest',
        302
      );
    }

    const headers = new Headers();
    headers.set('Content-Type', 'application/vnd.android.package-archive');
    headers.set('Content-Disposition', 'attachment; filename="BrushBlitz.apk"');
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Cache-Control', 'public, max-age=300');
    headers.set('Accept-Ranges', 'bytes');

    const contentLength = upstream.headers.get('Content-Length');
    if (contentLength) headers.set('Content-Length', contentLength);
    const contentRange = upstream.headers.get('Content-Range');
    if (contentRange) headers.set('Content-Range', contentRange);

    return new Response(request.method === 'HEAD' ? null : upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch {
    return Response.redirect(
      'https://github.com/Parth19Chovatiya/BrushBlitz/releases/latest',
      302
    );
  }
}
