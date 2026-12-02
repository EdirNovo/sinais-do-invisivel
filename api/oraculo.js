import https from 'node:https';

function reqJson(host, path, method, payload) {
  return new Promise((resolve, reject) => {
    const data = payload ? JSON.stringify(payload) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (data) headers['Content-Length'] = Buffer.byteLength(data);

    const req = https.request({ hostname: host, path, method, headers }, (res) => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        try { resolve(JSON.parse(body)); }
        catch (e) { reject(new Error('Resposta inválida do Google')); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const { modo, dadosUsuario } = req.body || {};

  const f = String.fromCharCode;
  const proto = f(104,116,116,112,115,58,47,47);
  const domAmz = f(119,119,119,46,97,109,97,122,111,110,46,99,111,109,46,98,114);
  const domGoo = f(103,101,110,101,114,97,116,105,118,101,108,97,110,103,117,97,103,101,46,103,111,111,103,108,101,97,112,105,115,46,99,111,109);
  const nsSvg = f(104,116,116,112,58,47,47,119,119,119,46,119,51,46,111,114,103,47,50,48,48,48,47,115,118,103);

  const livros = [
    { titulo: "Do Caos à Evolução Humana", tema: "Transição planetária, evolução humana até 2057 e despertar espiritual.", q: "Do+Caos+a+Evolucao+Humana+Edir+Bertuccelli+Novo" },
    { titulo: "Cães e Gatos: Guardiões Espirituais e Mensageiros de Amor", tema: "Proteção espiritual dos animais domésticos e missão de cães e gatos.", q: "Caes+e+Gatos+Guardioes+Espirituais+Edir+Bertuccelli+Novo" },
    { titulo: "Animais no Espiritismo", tema: "A alma dos animais, reencarnação animal e ligação espiritual com os bichos.", q: "Animais+no+Espiritismo+Edir+Bertuccelli+Novo" },
    { titulo: "Um Avô Muito Especial: Na Terra e no Céu", tema: "Saudade, luto, laços familiares eternos e amor além da vida física.", q: "Um+Avo+Muito+Especial+Edir+Bertuccelli+Novo" },
    { titulo: "Despertar para a transição planetária", tema: "Sintomas do despertar espiritual e mudanças vibracionais na Terra.", q: "Despertar+para+a+transicao+planetaria+Edir+Bertuccelli+Novo" },
    { titulo: "ALA 77 - Será o último suspiro?", tema: "Experiências de quase-morte, hospitais espirituais e esperança na doença.", q: "ALA+77+Sera+o+ultimo+suspiro+Edir+Bertuccelli+Novo" },
    { titulo: "Vivos em Luz: Relatos do além que curam corações na Terra", tema: "Comunicações espirituais, consolo no luto e continuidade da vida.", q: "Vivos+em+Luz+Edir+Bertuccelli+Novo" },
    { titulo: "O que a vida me ensinou", tema: "Superação do ceticismo, missão de vida e transformação espiritual.", q: "O+que+a+vida+me+ensinou+Edir+Bertuccelli+Novo" },
    { titulo: "Devoção ao Espiritismo", tema: "Doutrina espírita, fé raciocinada, prece, mediunidade e reforma íntima.", q: "Devocao+ao+Espiritismo+Edir+Bertuccelli+Novo" },
    { titulo: "Uma Passagem Pelo Outro Lado", tema: "Relatos reais do plano espiritual, fenômenos mediúnicos e o invisível.", q: "Uma+Passagem+Pelo+Outro+Lado+Edir+Bertuccelli+Novo" },
    { titulo: "Um Milagre na Floresta Amazônica", tema: "Fé, cura espiritual, natureza e esperança em momentos difíceis.", q: "Um+Milagre+na+Floresta+Amazonica+Edir+Bertuccelli+Novo" },
    { titulo: "O Ritual da Serpente", tema: "Energia vital, sensualidade sagrada e mistérios profundos da alma.", q: "O+Ritual+da+Serpente+Edir+Bertuccelli+Novo" },
    { titulo: "O Retorno de Isa", tema: "Reencarnação, resgates de vidas passadas, almas afins e missão.", q: "O+Retorno+de+Isa+Edir+Bertuccelli+Novo" }
  ];

  const svg = `<svg xmlns="${nsSvg}" width="140" height="200" viewBox="0 0 140 200"><rect width="140" height="200" rx="10" fill="#1e1b4b" stroke="#FFD700" stroke-width="4"/><text x="70" y="50" fill="#FFD700" font-size="26" text-anchor="middle">✦</text><text x="70" y="85" fill="#FFD700" font-size="10" font-weight="bold" text-anchor="middle" font-family="sans-serif">EDIÇÃO KINDLE</text><text x="70" y="115" fill="#FFFFFF" font-size="12" font-weight="bold" text-anchor="middle" font-family="sans-serif">OBRA ESPIRITUAL</text><text x="70" y="135" fill="#BAE6FD" font-size="10" text-anchor="middle" font-family="sans-serif">Kindle Unlimited</text><text x="70" y="175" fill="#FFD700" font-size="9" font-weight="bold" text-anchor="middle" font-family="sans-serif">EDIR BERTUCCELLI</text></svg>`;
  const capaSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

  const montarLivro = (idx) => {
    const item = livros[idx] || livros[0];
    return {
      titulo: item.titulo,
      tema: item.tema,
      link: proto + domAmz + '/s?k=' + item.q + '&i=digital-text&rh=p_27%3AEdir+Bertuccelli+Novo',
      capa: capaSvg
    };
  };

  try {
    if (!apiKey) throw new Error('Chave GEMINI_API_KEY ausente');

    const prompt = `Você é o guia espiritualista do portal "Sinais do Invisível", de Edir Bertuccelli Novo.
Modo: ${modo}
Respostas: ${JSON.stringify(dadosUsuario)}
Livros: ${JSON.stringify(livros.map((l, i) => ({ index: i, titulo: l.titulo, tema: l.tema })))}

Responda em português com acolhimento e sabedoria espiritual (2 a 3 parágrafos curtos) e escolha o índice (0 a 12) do livro mais indicado.
Retorne APENAS JSON válido:
{"tituloResposta":"...","mensagem":"...","ganchoLivro":"...","livroIndex":0}`;

    // Descobre automaticamente os modelos disponíveis para a chave e prioriza gemini-3.5-flash-lite
    let modelos = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.0-flash'];
    try {
      const lista = await reqJson(domGoo, `/v1beta/models?key=${apiKey}`, 'GET', null);
      if (Array.isArray(lista.models)) {
        const ativos = lista.models
          .filter(m => m.supportedGenerationMethods?.includes('generateContent') && m.name.includes('flash'))
          .map(m => m.name.replace('models/', ''));
        if (ativos.length > 0) modelos = [...new Set(['gemini-3.5-flash-lite', ...ativos])];
      }
    } catch (_) {}

    let raw = null;
    let ultimoErro = '';

    for (const m of modelos) {
      const path = `/v1beta/models/${m}:generateContent?key=${apiKey}`;
      const resp = await reqJson(domGoo, path, 'POST', {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.75 }
      });
      if (resp.candidates?.[0]?.content?.parts?.[0]?.text) {
        raw = resp.candidates[0].content.parts[0].text;
        break;
      }
      if (resp.error) ultimoErro = resp.error.message;
    }

    if (!raw) throw new Error(ultimoErro || 'Sem resposta da IA');

    const dados = JSON.parse(raw.replace(/```json|```/g, '').trim());
    return res.status(200).json({
      tituloResposta: dados.tituloResposta,
      mensagem: dados.mensagem,
      ganchoLivro: dados.ganchoLivro,
      livro: montarLivro(dados.livroIndex)
    });
  } catch (e) {
    return res.status(200).json({
      tituloResposta: "Sinal de Luz e Reflexão",
      mensagem: "Cada pergunta que nasce no coração já carrega a semente da resposta. Silencie as pressas externas e confie na intuição que guia seus passos hoje.\n\n(Detalhe: " + e.message + ")",
      ganchoLivro: "Explore os ensinamentos espirituais desta obra disponível no Kindle Unlimited.",
      livro: montarLivro(0)
    });
  }
}
