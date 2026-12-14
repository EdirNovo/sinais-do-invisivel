const OWNER = 'EdirNovo';
const REPO = 'sinais-do-invisivel';
const BRANCH = 'main';
const FILE_PATH = 'catalogo.json';
function resposta(res, status, body) {
  return res.status(status).json(body);
}

function extrairIdYouTube(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (!['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(host)) return '';
    if (host === 'youtu.be') return url.pathname.split('/').filter(Boolean)[0] || '';
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] === 'watch') return url.searchParams.get('v') || '';
    if (['embed', 'shorts', 'live'].includes(parts[0])) return parts[1] || '';
  } catch (_) {}
  return '';
}

function linkComercialValido(value, dominios) {
  if (!value) return true;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === 'https:' && dominios.some((dominio) => host === dominio || host.endsWith('.' + dominio));
  } catch (_) {
    return false;
  }
}

async function githubRequest(path, token, options = {}) {
  const response = await fetch('https://api.github.com' + path, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + token,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || 'Falha ao acessar o GitHub.');
    error.status = response.status;
    throw error;
  }
  return data;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return resposta(res, 405, { error: 'Método não permitido.' });
  }

  const adminPassword = (process.env.CATALOGO_ADMIN_PASSWORD || '').trim();
  const githubToken = (process.env.GITHUB_TOKEN || '').trim();
  if (!adminPassword || !githubToken) {
    return resposta(res, 503, { error: 'O painel ainda precisa ser configurado no Vercel.' });
  }

  const body = req.body || {};
  if (typeof body.password !== 'string' || body.password !== adminPassword) {
    return resposta(res, 401, { error: 'Senha administrativa incorreta.' });
  }

  const action = String(body.action || 'add');
  if (action === 'authenticate') return resposta(res, 200, { ok: true });
  if (!['add', 'update', 'delete'].includes(action)) return resposta(res, 400, { error: 'Ação inválida.' });
  const oldKey = body.oldKey || {};
  if (action !== 'add' && (!oldKey.category || !oldKey.title || !oldKey.url)) {
    return resposta(res, 400, { error: 'Não foi possível identificar o título selecionado.' });
  }
  try {
    const apiPath = '/repos/' + OWNER + '/' + REPO + '/contents/' + FILE_PATH;
    const current = await githubRequest(apiPath + '?ref=' + BRANCH, githubToken);
    const decoded = Buffer.from(current.content.replace(/\n/g, ''), 'base64').toString('utf8');
    const catalog = JSON.parse(decoded);
    if (!Array.isArray(catalog)) throw new Error('O arquivo de catálogo está em formato inválido.');

    const selectedIndex = action === 'add' ? -1 : catalog.findIndex((entry) =>
      entry.category === oldKey.category && entry.title === oldKey.title && entry.url === oldKey.url
    );
    if (action !== 'add' && selectedIndex < 0) return resposta(res, 404, { error: 'Esse título não foi encontrado no catálogo atualizado.' });

    if (action === 'delete') {
      catalog.splice(selectedIndex, 1);
    } else {
      const item = body.item || {};
      const category = String(item.category || '').trim();
      const title = String(item.title || '').trim();
      const url = String(item.url || '').trim();
      const amazonUrl = String(item.amazonUrl || '').trim().slice(0, 500);
      const uiclapUrl = String(item.uiclapUrl || '').trim().slice(0, 500);
      const videoId = extrairIdYouTube(url);
      if (!category || category.length > 80) return resposta(res, 400, { error: 'Informe uma categoria de até 80 caracteres.' });
      if (!title || title.length > 160) return resposta(res, 400, { error: 'Informe um título de até 160 caracteres.' });
      if (!videoId) return resposta(res, 400, { error: 'Use um link válido do YouTube.' });
      if (amazonUrl && !linkComercialValido(amazonUrl, ['amazon.com.br', 'amzn.to'])) return resposta(res, 400, { error: 'Use um link seguro da Amazon Brasil ou amzn.to.' });
      if (uiclapUrl && !linkComercialValido(uiclapUrl, ['uiclap.com'])) return resposta(res, 400, { error: 'Use um link seguro da UICLAP.' });
      const part = item.part === null || item.part === '' || item.part === undefined ? null : Number(item.part);
      if (part !== null && (!Number.isInteger(part) || part < 1 || part > 99)) return resposta(res, 400, { error: 'O número da parte deve ser de 1 a 99.' });
      const duplicate = catalog.some((entry, index) => index !== selectedIndex && entry.category === category && entry.url === url);
      if (duplicate) return resposta(res, 409, { error: 'Esse link já está cadastrado nesta categoria.' });
      const agora = new Date().toISOString();
      const criadoEm = action === 'add' ? agora : (catalog[selectedIndex].createdAt || agora);
      const novo = {
        category,
        title,
        subtitle: String(item.subtitle || '').trim().slice(0, 120),
        synopsis: String(item.synopsis || '').trim().slice(0, 700),
        duration: String(item.duration || '').trim().slice(0, 30),
        language: '',
        rating: '',
        source: 'YouTube',
        url,
        embed: 'https://www.youtube.com/embed/' + videoId + '?rel=0',
        amazonUrl,
        uiclapUrl,
        cover: '',
        status: 'Pronto',
        part,
        series: String(item.series || '').trim().slice(0, 160),
        requiresSignup: Boolean(item.requiresSignup),
        createdAt: criadoEm,
        updatedAt: agora
      };
      if (action === 'update') {
        const existing = catalog[selectedIndex];
        catalog[selectedIndex] = {
          ...existing,
          ...novo,
          language: existing.language || '',
          rating: existing.rating || '',
          cover: existing.cover || '',
          status: existing.status || 'Pronto'
        };
      } else {
        catalog.push(novo);
      }
    }

    const content = Buffer.from(JSON.stringify(catalog, null, 2) + '\n', 'utf8').toString('base64');
    await githubRequest(apiPath, githubToken, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: action === 'add' ? 'Adicionar título ao catálogo da TV Reluz' : action === 'update' ? 'Corrigir título do catálogo da TV Reluz' : 'Remover título do catálogo da TV Reluz',
        content,
        sha: current.sha,
        branch: BRANCH
      })
    });
    return resposta(res, 200, { ok: true });
  } catch (error) {
    console.error('Falha ao salvar catálogo:', error);
    return resposta(res, error.status && error.status < 500 ? error.status : 500, {
      error: 'Não foi possível salvar no GitHub. Confira a chave e as permissões configuradas no Vercel.'
    });
  }
}
