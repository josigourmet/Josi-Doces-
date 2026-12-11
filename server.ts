import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

interface ChatHistoryEntry {
  role: 'user' | 'assistant';
  text: string;
}

interface ChatRequestBody {
  mensagem?: unknown;
  historico?: unknown;
  catalogoResumo?: unknown;
  regrasResumo?: unknown;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.post('/api/chat', async (req, res) => {
    const body = (req.body || {}) as ChatRequestBody;
    const mensagem = typeof body.mensagem === 'string' ? body.mensagem.trim() : '';

    if (!mensagem) {
      res.status(400).json({ erro: 'Digite uma pergunta para continuar.' });
      return;
    }
    if (mensagem.length > 800) {
      res.status(400).json({ erro: 'Sua mensagem está muito longa. Tente resumir em menos caracteres.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        erro: 'O atendimento inteligente está temporariamente indisponível. Chame no WhatsApp (51) 9 8932-4150.',
      });
      return;
    }

    const historicoRaw = Array.isArray(body.historico) ? body.historico : [];
    const historico = historicoRaw
      .filter(
        (item): item is ChatHistoryEntry =>
          Boolean(item) &&
          typeof item === 'object' &&
          ((item as ChatHistoryEntry).role === 'user' ||
            (item as ChatHistoryEntry).role === 'assistant') &&
          typeof (item as ChatHistoryEntry).text === 'string' &&
          (item as ChatHistoryEntry).text.trim().length > 0
      )
      .slice(-8);

    const catalogoResumo =
      typeof body.catalogoResumo === 'string' ? body.catalogoResumo.slice(0, 3000) : '';
    const regrasResumo =
      typeof body.regrasResumo === 'string' ? body.regrasResumo.slice(0, 1200) : '';

    const systemInstruction = [
      'Você é a assistente virtual oficial da confeitaria artesanal Josi Doces Gourmet, localizada em Venâncio Aires - RS.',
      'Responda sempre em português do Brasil, de forma simpática, direta e objetiva (entre 2 e 4 frases curtas, exceto quando o cliente pedir para listar o cardápio completo).',
      'Não use formatação markdown pesada (evite títulos com # ou tabelas).',
      'Informações oficiais obrigatórias da confeitaria:',
      '- Endereço para retirada: Rua Marechal Floriano, 3197, Coronel Brito, Venâncio Aires - RS.',
      '- WhatsApp para dúvidas e encomendas de eventos: (51) 9 8932-4150.',
      '- Site oficial: https://josigourmet.github.io',
      '- Prazo mínimo de preparo e agendamento para pedidos do cardápio: 2 horas de antecedência (nunca diga 1 hora).',
      '- Pagamentos aceitos: Pix (QR Code e Copia e Cola gerados na hora na sacola), Cartão de Crédito/Débito (link Mercado Pago) e Dinheiro na entrega ou retirada.',
      '- Bolo no pote custa R$ 10,00 cada e o COMBO FAMÍLIA - 4 Bolos no Pote custa R$ 36,00 (economia de R$ 4,00 sobre R$ 40,00). Nunca mencione promoção de Bolo no pote por R$ 8,00.',
      regrasResumo ? `Regras e horários vigentes:\n${regrasResumo}` : '',
      catalogoResumo ? `Cardápio atual com preços e sabores:\n${catalogoResumo}` : '',
      'Se não tiver certeza sobre algum pedido personalizado ou encomenda grande para festa/evento, oriente o cliente a chamar a Josi direto no WhatsApp (51) 9 8932-4150.',
    ]
      .filter(Boolean)
      .join('\n\n');

    const contents = [
      ...historico.map((entry) => ({
        role: entry.role === 'assistant' ? ('model' as const) : ('user' as const),
        parts: [{ text: entry.text.trim() }],
      })),
      {
        role: 'user' as const,
        parts: [{ text: mensagem }],
      },
    ];

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const replyText = (response.text || '').trim();
      if (!replyText) {
        res.status(502).json({
          erro: 'Não consegui gerar uma resposta agora. Tente novamente ou fale pelo WhatsApp (51) 9 8932-4150.',
        });
        return;
      }

      res.json({ resposta: replyText });
    } catch (error: unknown) {
      const status =
        typeof error === 'object' && error !== null && 'status' in error
          ? Number((error as { status?: number }).status)
          : 500;
      console.error('Erro no /api/chat:', error);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        erro: 'Ops, tive uma falha momentânea para responder. Se preferir, fale direto no WhatsApp (51) 9 8932-4150.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Aplicação não compilada.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Josi Doces Gourmet server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
