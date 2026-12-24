// Netlify Function: /api/gift
// 分享接口：祝福语 + 相册照片（webp dataURL，随 JSON 存储）、可选自定义音乐。
// 数据存 Netlify Blobs，链接 30 天有效。
import { getStore } from '@netlify/blobs';

const TTL = 30 * 24 * 60 * 60 * 1000;
const STORE = 'gifts';

const store = () => getStore({ name: STORE, consistency: 'strong' });

const json = (status, obj) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });

function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(9));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export default async (req) => {
  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  const s = store();

  try {
    // 创建分享
    if (req.method === 'POST' && !id) {
      const raw = await req.text();
      let payload;
      try {
        payload = JSON.parse(raw || '{}');
      } catch {
        return json(400, { error: 'bad-json' });
      }
      if (raw.length > 6 * 1024 * 1024) return json(413, { error: 'too-large' });

      const key = newId();
      await s.setJSON(key, {
        name: typeof payload.name === 'string' ? payload.name.slice(0, 60) : '',
        message: typeof payload.message === 'string' ? payload.message.slice(0, 200) : '',
        removed: Array.isArray(payload.removed) ? payload.removed.slice(0, 120) : [],
        photos: Array.isArray(payload.photos)
          ? payload.photos.slice(0, 40).map((p) => ({
              name: typeof p?.name === 'string' ? p.name.slice(0, 120) : '照片',
              data: typeof p?.data === 'string' ? p.data : '',
            }))
          : [],
        audioName: typeof payload.audioName === 'string' ? payload.audioName.slice(0, 160) : '',
        hasAudio: !!payload.hasAudio,
        createdAt: Date.now(),
      });
      return json(200, { id: key });
    }

    // 上传自定义音乐
    if (req.method === 'PUT' && id) {
      const meta = await s.get(id, { type: 'json' });
      if (!meta) return json(404, { error: 'not-found' });
      const buf = await req.arrayBuffer();
      if (buf.byteLength > 5 * 1024 * 1024 + 1024) return json(413, { error: 'audio-too-large' });
      await s.set(id + '/audio', buf, { metadata: { type: req.headers.get('content-type') || 'audio/mpeg' } });
      meta.hasAudio = true;
      await s.setJSON(id, meta);
      return json(200, { ok: true });
    }

    // 读取分享
    if (req.method === 'GET' && id) {
      const meta = await s.get(id, { type: 'json' });
      if (!meta) return json(404, { error: 'not-found' });
      if (Date.now() - (meta.createdAt || 0) > TTL) {
        await s.delete(id);
        await s.delete(id + '/audio');
        return json(410, { error: 'expired' });
      }
      if (url.searchParams.get('audio') === '1') {
        const audio = await s.get(id + '/audio', { type: 'arrayBuffer' });
        if (!audio) return json(404, { error: 'audio-missing' });
        return new Response(audio, {
          status: 200,
          headers: { 'content-type': 'audio/mpeg', 'cache-control': 'no-store' },
        });
      }
      return json(200, meta);
    }

    return json(405, { error: 'method-not-allowed' });
  } catch (err) {
    return json(500, { error: String((err && err.message) || err) });
  }
};

export const config = { path: '/api/gift' };
