const MAX_NAME = 40;
const MAX_TEXT = 500;

function reply(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json(body);
}

function validKey(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{6,80}$/.test(value);
}

async function sendToSheet(action, payload = {}) {
  const scriptUrl = (process.env.OPINIOES_SCRIPT_URL || '').trim();
  const secret = (process.env.OPINIOES_API_SECRET || '').trim();
  if (!scriptUrl || !secret) throw new Error('CONFIG');
  const url = new URL(scriptUrl);
  if (url.protocol !== 'https:' || url.hostname !== 'script.google.com') throw new Error('CONFIG');
  if (action === 'list') {
    url.searchParams.set('action', 'list');
    url.searchParams.set('secret', secret);
    Object.entries(payload).forEach(([key, value]) => url.searchParams.set(key, String(value)));
  }
  const response = await fetch(url.toString(), {
    method: action === 'list' ? 'GET' : 'POST',
    headers: action === 'list' ? undefined : { 'Content-Type': 'application/json' },
    body: action === 'list' ? undefined : JSON.stringify({ ...payload, action, secret })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.ok === false) {
    const error = new Error(result.error || 'Não foi possível acessar as opiniões.');
    error.status = result.code === 'RATE_LIMIT' ? 429 : response.status || 502;
    throw error;
  }
  return result;
}

export default async function handler(req, res) {
  if (!['GET', 'POST'].includes(req.method)) {
    res.setHeader('Allow', 'GET, POST');
    return reply(res, 405, { error: 'Método não permitido.' });
  }

  const adminPassword = (process.env.CATALOGO_ADMIN_PASSWORD || '').trim();
  if (!adminPassword) return reply(res, 503, { error: 'O painel administrativo ainda precisa ser configurado.' });

  try {
    if (req.method === 'GET') {
      const videoKey = String(req.query.videoKey || '');
      const visitorId = String(req.query.visitorId || '').slice(0, 80);
      if (!validKey(videoKey)) return reply(res, 400, { error: 'Vídeo inválido.' });
      if (!/^[A-Za-z0-9_-]{8,80}$/.test(visitorId)) return reply(res, 400, { error: 'Identificador de visitante inválido.' });
      const data = await sendToSheet('list', { videoKey, visitorId });
      return reply(res, 200, data);
    }

    const body = req.body || {};
    const action = String(body.action || '');
    if (action === 'like') {
      const videoKey = String(body.videoKey || '');
      const visitorId = String(body.visitorId || '').slice(0, 80);
      if (!validKey(videoKey) || !/^[A-Za-z0-9_-]{8,80}$/.test(visitorId)) return reply(res, 400, { error: 'Não foi possível identificar o vídeo.' });
      const data = await sendToSheet('like', { videoKey, visitorId });
      return reply(res, 200, data);
    }
    if (action === 'comment') {
      const videoKey = String(body.videoKey || '');
      const visitorId = String(body.visitorId || '').slice(0, 80);
      const name = String(body.name || '').trim();
      const text = String(body.text || '').trim();
      const title = String(body.title || '').trim().slice(0, 160);
      if (!validKey(videoKey) || !/^[A-Za-z0-9_-]{8,80}$/.test(visitorId)) return reply(res, 400, { error: 'Não foi possível identificar o vídeo.' });
      if (!name || name.length > MAX_NAME) return reply(res, 400, { error: 'Informe um nome ou apelido de até 40 caracteres.' });
      if (!text || text.length > MAX_TEXT) return reply(res, 400, { error: 'A opinião deve ter entre 1 e 500 caracteres.' });
      const data = await sendToSheet('comment', { videoKey, visitorId, name, text, title });
      return reply(res, 200, data);
    }
    if (action === 'adminList' || action === 'delete') {
      if (typeof body.password !== 'string' || body.password !== adminPassword) return reply(res, 401, { error: 'Senha administrativa incorreta.' });
      if (action === 'delete' && (typeof body.id !== 'string' || body.id.length > 80)) return reply(res, 400, { error: 'Opinião inválida.' });
      const data = await sendToSheet(action, action === 'delete' ? { id: body.id } : {});
      return reply(res, 200, data);
    }
    return reply(res, 400, { error: 'Ação inválida.' });
  } catch (error) {
    if (error.message === 'CONFIG') return reply(res, 503, { error: 'O armazenamento das opiniões ainda não foi configurado.' });
    console.error('Falha nas opiniões da TV Reluz:', error);
    return reply(res, error.status || 500, { error: error.status === 429 ? error.message : 'Não foi possível concluir a operação. Tente novamente.' });
  }
}
