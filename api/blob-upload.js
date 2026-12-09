import { handleUpload } from '@vercel/blob/client';

const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
const UPLOAD_PREFIX = 'stock-video-uploads/';

async function getRequestBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') return req.body ? JSON.parse(req.body) : {};
    if (Buffer.isBuffer(req.body)) return req.body.length ? JSON.parse(req.body.toString('utf8')) : {};
    return req.body;
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const rawBody = Buffer.concat(chunks).toString('utf8');
  return rawBody ? JSON.parse(rawBody) : {};
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.writeHead(405, { Allow: 'POST', 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  try {
    const body = await getRequestBody(req);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid upload request.' }));
      return;
    }

    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        const extension = pathname.split('.').pop()?.toLowerCase();
        if (
          !pathname.startsWith(UPLOAD_PREFIX) ||
          !/^stock-video-uploads\/[a-zA-Z0-9._-]+$/.test(pathname) ||
          (extension !== 'mp4' && extension !== 'mp3')
        ) {
          throw new Error('Only MP4 and MP3 uploads are allowed.');
        }

        return {
          allowedContentTypes: ['video/mp4', 'audio/mpeg', 'audio/mp3'],
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          addRandomSuffix: true,
          ttlDays: 1,
          validUntil: Date.now() + 10 * 60 * 1000,
        };
      },
    });

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(result));
  } catch (error) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Failed to prepare the media upload.',
      })
    );
  }
}
