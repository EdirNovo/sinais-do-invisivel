export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Chave da API não configurada na Vercel.' });
  }

  const { modo, dadosUsuario } = req.body;

  const livros = [
    {
      titulo: "Do Caos à Evolução Humana",
      tema: "Transição planetária, evolução do DNA, propósito da humanidade até 2057 e despertar espiritual.",
      link: "https://amazon.com.br"
    },
    {
      titulo: "Cães e Gatos: Guardiões Espirituais e Mensageiros de Amor",
      tema: "Proteção espiritual dos animais domésticos, cura energética e missão de cães e gatos junto aos humanos.",
      link: "https://amazon.com.br"
    },
    {
      titulo: "Animais no Espiritismo",
      tema: "A alma dos animais, reencarnação animal e a ligação espiritual profunda entre nós e os bichos.",
      link: "https://amazon.com.br"
    },
    {
      titulo: "Um Avô Muito Especial: Na Terra e no Céu",
      tema: "Saudade, luto, laços familiares eternos e a continuidade do amor além da vida física.",
      link: "https://amazon.com.br"
    },
    {
      titulo: "Despertar para a transição planetária",
      tema: "Sintomas do despertar espiritual, mudanças na Terra e como elevar a vibração nos tempos atuais.",
      link: "https://amazon.com.br"
    },
    {
      titulo: "ALA 77 - Será o último suspiro?",
      tema: "Experiências de quase-morte, hospitais espirituais, passagem entre mundos e esperança diante da doença.",
      link: "https://amazon.com.br"
    },
    {
      titulo: "Vivos em Luz: Relatos do além que curam corações na Terra",
      tema: "Comunicações espirituais, consolo para quem perdeu entes queridos e provas de que a vida continua.",
      link: "https://amazon.com.br"
    },
    {
      titulo: "O que a vida me ensinou",
      tema: "Superação do ceticismo, encontro com a missão de vida e transformação espiritual.",
      link: "https://amazon.com.br"
    },
    {
      titulo: "Devoção ao Espiritismo",
      tema: "Estudo da doutrina espírita, fé raciocinada, prece, mediunidade e reforma íntima.",
      link: "https://amazon.com.br"
    },
    {
      titulo: "Uma Passagem Pelo Outro Lado",
      tema: "Relatos reais e arrepiantes do plano espiritual, fenômenos mediúnicos e encontros com o invisível.",
      link: "https://amazon.com.br"
    },
    {
      titulo: "Um Milagre na Floresta Amazônica",
      tema: "Fé, cura espiritual, forças da natureza e esperança em momentos de desespero.",
      link: "https://amazon.com.br"
    },
    {
      titulo: "O Ritual da Serpente",
      tema: "Energia vital, sensualidade sagrada, mistérios da alma e despertar interior.",
      link: "https://amazon.com.br"
    },
    {
      titulo: "O Retorno de Isa",
      tema: "Reencarnação, resgates entre vidas passadas, almas afins e missões espirituais.",
      link: "https://amazon.com.br"
    }
  ];

  // Gera uma capa dourada estilizada em SVG que nunca quebra no navegador
  function gerarCapaSVG(titulo) {
    const svg = `<svg xmlns="http://w3.org" width="140" height="200" viewBox="0 0 140 200">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1e1b4b"/>
          <stop offset="100%" stop-color="#312e81"/>
        </linearGradient>
      </defs>
      <rect width="140" height="200" rx="10" fill="url(#bg)" stroke="#FFD700" stroke-width="3"/>
      <rect x="8" y="8" width="124" height="184" rx="6" fill="none" stroke="#FFD700" stroke-opacity="0.45" stroke-width="1"/>
      <text x="70" y="42" fill="#FFD700" font-size="22" text-anchor="middle" font-family="serif">✦</text>
      <text x="70" y="72" fill="#FFD700" font-size="9" font-weight="bold" letter-spacing="1.5" text-anchor="middle" font-family="sans-serif">EDIÇÃO KINDLE</text>
      <text x="70" y="108" fill="#FFFFFF" font-size="11" font-weight="bold" text-anchor="middle" font-family="sans-serif">OBRA ESPIRITUAL</text>
      <text x="70" y="126" fill="#BAE6FD" font-size="9.5" text-anchor="middle" font-family="sans-serif">Kindle Unlimited</text>
      <line x1="35" y1="148" x2="105" y2="148" stroke="#FFD700" stroke-width="1.5"/>
      <text x="70" y="172" fill="#FFD700" font-size="8.5" font-weight="bold" text-anchor="middle" font-family="sans-serif">EDIR BERTUCCELLI</text>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  const promptSistema = `
Você é o guia espiritualista do portal "Sinais do Invisível", criado pelo autor Edir Bertuccelli Novo.
Sua missão é acolher o visitante com sabedoria espiritualista (baseada no Espiritismo, espiritualidade universal, intuição e evolução da alma) e responder à interação dele.

Modo escolhido pelo visitante: ${modo}
Dados/Respostas do visitante: ${JSON.stringify(dadosUsuario)}

Catálogo de livros disponíveis do autor:
${JSON.stringify(livros)}

Instruções obrigatórias:
1. Escreva um título místico e acolhedor para a resposta (máximo 8 palavras).
2. Escreva uma resposta profunda, empática e esclarecedora (entre 2 e 3 parágrafos curtos) diretamente conectada ao que o visitante respondeu ou perguntou.
3. Escolha O ÚNICO livro do catálogo acima que mais tem relação com o momento ou dúvida do visitante.
4. Escreva uma frase de gancho (1 a 2 linhas) explicando por que esse livro vai ajudar o visitante agora.
5. Responda ESTRITAMENTE neste formato JSON válido:
{
  "tituloResposta": "...",
  "mensagem": "...",
  "ganchoLivro": "...",
  "livroIndex": 0
}
Onde "livroIndex" é o número da posição do livro escolhido na lista acima (de 0 a 12).
`;

  try {
    const response = await fetch(
      `https://googleapis.com{apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptSistema }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.75
          }
        })
      }
    );

    const data = await response.json();
    const textoGerado = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!textoGerado) {
      throw new Error('Resposta vazia da IA');
    }

    const resultado = JSON.parse(textoGerado);
    const livroEscolhido = livros[resultado.livroIndex] || livros[0];

    return res.status(200).json({
      tituloResposta: resultado.tituloResposta,
      mensagem: resultado.mensagem,
      ganchoLivro: resultado.ganchoLivro,
      livro: {
        ...livroEscolhido,
        capa: gerarCapaSVG(livroEscolhido.titulo)
      }
    });
  } catch (error) {
    console.error(error);
    return res.status(200).json({
      tituloResposta: "Uma Mensagem de Luz para o Seu Caminho",
      mensagem: "Neste momento, o plano espiritual convida você a silenciar a mente e observar os sinais sutis ao seu redor. Nenhuma inquietação surge por acaso: cada desafio é um chamado para o despertar da sua consciência e fortalecimento da sua fé.",
      ganchoLivro: "Aprofunde sua compreensão sobre os sinais da espiritualidade e o propósito da sua jornada nesta obra.",
      livro: {
        ...livros[0],
        capa: gerarCapaSVG(livros[0].titulo)
      }
    });
  }
}
