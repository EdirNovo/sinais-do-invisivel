import https from 'node:https';

function reqJsonBin(binId, apiKey, method, payload) {
  return new Promise((resolve, reject) => {
    const f = String.fromCharCode;
    const host = f(97,112,105,46,106,115,111,110,98,105,110,46,105,111);
    const data = payload ? JSON.stringify(payload) : null;
    const headers = {
      'X-Master-Key': apiKey,
      'Content-Type': 'application/json'
    };
    if (data) headers['Content-Length'] = Buffer.byteLength(data);

    const req = https.request({
      hostname: host,
      path: '/v3/b/' + binId + (method === 'GET' ? '/latest' : ''),
      method: method,
      headers: headers
    }, (res) => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        try { resolve(JSON.parse(body)); }
        catch (e) { reject(new Error('Erro ao ler JSONBin')); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

export default async function handler(req, res) {
  const binId = (process.env.JSONBIN_ID || '').trim();
  const apiKey = (process.env.JSONBIN_KEY || '').trim();

  const padrao = [
    {
      nome: "Helena M.",
      tipo: "Sobre os livros",
      texto: "Li 'Cães e Gatos: Guardiões Espirituais' no Kindle Unlimited e me emocionei muito!",
      data: "Hoje"
    }
  ];

  if (!binId || !apiKey) {
    return res.status(200).json({ mensagens: padrao });
  }

  try {
    const atual = await reqJsonBin(binId, apiKey, 'GET', null);
    const lista = Array.isArray(atual?.record?.mensagens) ? atual.record.mensagens : padrao;

    if (req.method === 'GET') {
      return res.status(200).json({ mensagens: lista });
    }

    if (req.method === 'POST') {
      const { nome, tipo, texto } = req.body || {};
      if (!texto || texto.trim().length < 3) {
        return res.status(400).json({ error: 'Mensagem muito curta.' });
      }
      const novoRecado = {
        nome: (nome || 'Visitante').trim().slice(0, 40),
        tipo: (tipo || 'Reflexão').trim().slice(0, 30),
        texto: texto.trim().slice(0, 400),
        data: new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
      };
      const novaLista = [novoRecado, ...lista].slice(0, 50);
      await reqJsonBin(binId, apiKey, 'PUT', { mensagens: novaLista });
      return res.status(200).json({ ok: true, mensagens: novaLista });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    return res.status(200).json({ mensagens: padrao });
  }
}
