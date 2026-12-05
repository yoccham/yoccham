import compressedModels from './compressed-models.json';

function streamParts(parts) {
  const readers = parts.map((part) => part.body.getReader());
  let index = 0;

  return new ReadableStream({
    async pull(controller) {
      while (index < readers.length) {
        const reader = readers[index];
        const { done, value } = await reader.read();
        if (!done) {
          controller.enqueue(value);
          return;
        }
        reader.releaseLock();
        index += 1;
      }
      controller.close();
    },
    cancel(reason) {
      return Promise.allSettled(
        readers.slice(index).map((reader) => reader.cancel(reason)),
      );
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const model = url.pathname.slice(1);
    if (!Object.hasOwn(compressedModels, model)) {
      return env.ASSETS.fetch(request);
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', {
        status: 405,
        headers: { Allow: 'GET, HEAD' },
      });
    }

    const parts = await Promise.all(compressedModels[model].map((suffix) => {
      const partUrl = new URL(url.pathname + suffix, url);
      return env.ASSETS.fetch(new Request(partUrl, {
        method: request.method,
        headers: { 'Accept-Encoding': 'identity' },
      }));
    }));

    if (parts.some((part) => part.status !== 200 || (request.method === 'GET' && !part.body))) {
      await Promise.allSettled(parts.map((part) => part.body?.cancel()));
      return new Response('Model unavailable', { status: 502 });
    }

    return new Response(request.method === 'HEAD' ? null : streamParts(parts), {
      encodeBody: 'manual',
      headers: {
        'Content-Type': 'model/gltf-binary',
        'Content-Encoding': 'gzip',
        ...(model.endsWith('-mobile-v1.glb') && { 'Cache-Control': 'public, max-age=86400' }),
        'X-Content-Type-Options': 'nosniff',
      },
    });
  },
};
