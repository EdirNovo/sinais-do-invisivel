import https from 'node:https';

function chamarGeminiHttps(url, payload) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (err) {
          reject(new Error('Resposta inválida do Google'));
        }
      });
    });
    req.on('error', reject);
    req.write(JSON.stringify(payload));
    req.end();
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido' });

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return res.status(500).json({ error: 'Chave não configurada' });

  const { modo, dadosUsuario } = req.body;

  const livros = [
    { titulo: "Do Caos à Evolução Humana", tema: "Transição planetária, evolução humana até 2057 e despertar espiritual.", link: "https://amazon.com.br" },
    { titulo: "Cães e Gatos: Guardiões Espirituais e Mensageiros de Amor", tema: "Proteção espiritual dos animais domésticos e missão de cães e gatos.", link: "https://amazon.com.br" },
    { titulo: "Animais no Espiritismo", tema: "A alma dos animais, reencarnação animal e ligação espiritual com os bichos.", link: "https://amazon.com.br" },
    { titulo: "Um Avô Muito Especial: Na Terra e no Céu", tema: "Saudade, luto, laços familiares eternos e amor além da vida física.", link: "https://amazon.com.br" },
    { titulo: "Despertar para a transição planetária", tema: "Sintomas do despertar espiritual e mudanças vibracionais na Terra.", link: "https://amazon.com.br" },
    { titulo: "ALA 77 - Será o último suspiro?", tema: "Experiências de quase-morte, hospitais espirituais e esperança na doença.", link: "https://amazon.com.br" },
    { titulo: "Vivos em Luz: Relatos do além que curam corações na Terra", tema: "Comunicações espirituais, consolo no luto e continuidade da vida.", link: "https://amazon.com.br" },
    { titulo: "O que a vida me ensinou", tema: "Superação do ceticismo, missão de vida e transformação espiritual.", link: "https://amazon.com.br" },
    { titulo: "Devoção ao Espiritismo", tema: "Doutrina espírita, fé raciocinada, prece, mediunidade e reforma íntima.", link: "https://amazon.com.br" },
    { titulo: "Uma Passagem Pelo Outro Lado", tema: "Relatos reais do plano espiritual, fenômenos mediúnicos e o invisível.", link: "https://amazon.com.br" },
    { titulo: "Um Milagre na Floresta Amazônica", tema: "Fé, cura espiritual, natureza e esperança em momentos difíceis.", link: "https://amazon.com.br" },
    { titulo: "O Ritual da Serpente", tema: "Energia vital, sensualidade sagrada e mistérios profundos da alma.", link: "https://amazon.com.br" },
    { titulo: "O Retorno de Isa", tema: "Reencarnação, resgates de vidas passadas, almas afins e missão.", link: "https://amazon.com.br" }
  ];

  const capaSvg = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://w3.org" width="140" height="200" viewBox="0 0 140 200">' +
    '<rect width="140" height="200" rx="10" fill="#1e1b4b" stroke="#FFD700" stroke-width="4"/>' +
    '<text x="70" y="48" fill="#FFD700" font-size="26" text-anchor="middle">✦</text>' +
    '<text x="70" y="82" fill="#FFD700" font-size="10" font-weight="bold" text-anchor="middle" font-family="sans-serif">EDIÇÃO KINDLE</text>' +
    '<text x="70" y="114" fill="#FFFFFF" font-size="12" font-weight="bold" text-anchor="middle" font-family="sans-serif">OBRA ESPIRITUAL</text>' +
    '<text x="70" y="134" fill="#BAE6FD" font-size="10" text-anchor="middle" font-family="sans-serif">Kindle Unlimited</text>' +
    '<text x="70" y="174" fill="#FFD700" font-size="9" font-weight="bold" text-anchor="middle" font-family="sans-serif">EDIR BERTUCCELLI</text>' +
    '</svg>'
  );

  const prompt = `Você é o guia espiritualista do portal "Sinais do Invisível", do autor Edir Bertuccelli Novo.
Modo: ${modo}
Respostas do visitante: ${JSON.stringify(dadosUsuario)}
Livros do autor: ${JSON.stringify(livros)}

Responda em português com sabedoria espiritualista acolhedora (2 a 3 parágrafos curtos), escolhendo O ÚNICO livro da lista acima (livroIndex de 0 a 12) mais adequado ao visitante.
Retorne APENAS este JSON válido:
{"tituloResposta":"...","mensagem":"...","ganchoLivro":"...","livroIndex":0}`;

  try {
    const modelos = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
    let raw = null;
    let erroApi = '';

    for (const modelo of modelos) {
      const url = `https://googleapis.com{modelo}:generateContent?key=${apiKey}`;
      const data = await chamarGeminiHttps(url, {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.75 }
      });

      if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
        raw = data.candidates[0].content.parts[0].text;
        break;
      } else if (data.error) {
        erroApi = data.error.message;
      }
    }

    if (!raw) throw new Error(erroApi || 'Sem resposta da IA');

    const limpo = raw.replace(/```json/g, '').replace(/```/g, '').trim();
    const resIA = JSON.parse(limpo);
    const livro = livros[resIA.livroIndex] || livros[0];

    return res.status(200).json({
      tituloResposta: resIA.tituloResposta,
      mensagem: resIA.mensagem,
      ganchoLivro: resIA.ganchoLivro,
      livro: { ...livro, capa: capaSvg }
    });
  } catch (e) {
    return res.status(200).json({
      tituloResposta: "Mensagem do Plano Espiritual",
      mensagem: `Detalhe: ${e.message}`,
      ganchoLivro: "Aprofunde sua jornada espiritual com esta obra disponível no Kindle Unlimited.",
      livro: { ...livros[0], capa: capaSvg }
    });
  }
}
