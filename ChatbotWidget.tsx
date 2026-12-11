import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { DAY_NAMES, STORE_INFO } from '../data/storeDefaults';
import { Product, StoreStateConfig } from '../types/store';
import { formatBRL } from '../utils/pix';

interface ChatbotWidgetProps {
  products: Product[];
  config: StoreStateConfig;
  blocked?: boolean;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isError?: boolean;
}

const QUICK_SUGGESTIONS = [
  'Qual o prazo de entrega?',
  'Quais os preços dos bolos no pote?',
  'Como funciona o frete grátis e Pix?',
  'Quais os sabores de docinhos?',
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function ChatbotWidget({
  products,
  config,
  blocked = false,
}: ChatbotWidgetProps) {
  const [open, setOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      text: 'Olá! Sou a assistente virtual da Josi Doces Gourmet. Posso ajudar com sabores, preços, entrega, retirada ou pagamento?',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Auto greeting once per session (mirrors original site behavior without blocking mobile)
  useEffect(() => {
    if (blocked) return;
    let alreadyOpened = false;
    try {
      alreadyOpened = Boolean(sessionStorage.getItem('chatAutoAberto'));
    } catch {
      // Ignore storage failures
    }
    if (alreadyOpened) return;

    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem('chatAutoAberto', '1');
      } catch {
        // Ignore
      }
      const greeting = getGreeting();
      setMessages((prev) => {
        if (prev.some((m) => m.id === 'auto-greeting')) return prev;
        return [
          ...prev,
          {
            id: 'auto-greeting',
            role: 'assistant',
            text: `${greeting}! Ficou com alguma dúvida sobre sabores, valores, entrega ou agendamento com 2h de antecedência? Pode perguntar aqui!`,
          },
        ];
      });

      if (window.innerWidth >= 768) {
        setOpen(true);
      } else {
        setHasUnread(true);
      }
    }, 5500);

    return () => window.clearTimeout(timer);
  }, [blocked]);

  useEffect(() => {
    if (!open) return;
    setHasUnread(false);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [open, messages, sending]);

  const catalogoResumo = useMemo(() => {
    return products
      .filter((p) => p.ativo)
      .map((p) => {
        const priceLabel = `${p.aPartir ? 'a partir de ' : ''}${formatBRL(p.preco)}`;
        const sabores = p.sabores?.length ? ` | Sabores: ${p.sabores.join(', ')}` : '';
        const extra = p.pacotes?.length
          ? ` | Pacotes: ${p.pacotes.map((pk) => `${pk.qtd}un ${formatBRL(pk.preco)}`).join(', ')}`
          : '';
        return `- ${p.nome}: ${priceLabel}${sabores}${extra}`;
      })
      .join('\n');
  }, [products]);

  const regrasResumo = useMemo(() => {
    const horariosTxt = DAY_NAMES.map((dayName, idx) => {
      const rule = config.horarios[idx];
      if (!rule || rule.ativo === false) return `${dayName}: Fechado`;
      return `${dayName}: ${rule.abre} às ${rule.fecha}`;
    }).join('; ');

    const cuponsAtivos = Object.values(config.cupons)
      .filter((c) => c.ativo && c.pct > 0)
      .map((c) => `${c.code} (${c.pct}%${c.produto ? ` em ${c.produto}` : ''})`)
      .join(', ');

    return [
      `Entrega em Venâncio Aires: taxa de ${formatBRL(STORE_INFO.deliveryFee)}.`,
      `Frete grátis a partir de ${formatBRL(config.regras.freteGratisMin)}.`,
      config.regras.descontoPct > 0
        ? `Desconto automático de ${config.regras.descontoPct}% a partir de ${formatBRL(config.regras.descontoMinimo)}.`
        : '',
      `Horários: ${horariosTxt}.`,
      cuponsAtivos ? `Cupons ativos: ${cuponsAtivos}.` : '',
      config.avisoAtivo && config.avisoTexto ? `Aviso atual: ${config.avisoTexto}.` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }, [config]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
    };

    const historySnapshot = messages
      .filter((m) => !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setSending(true);

    try {
      const isGithubPages =
        typeof window !== 'undefined' &&
        window.location.hostname === 'josigourmet.github.io';

      const res = await fetch(
        isGithubPages
          ? 'https://josidocesgoumert.netlify.app/.netlify/functions/chat'
          : '/api/chat',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            isGithubPages
              ? { mensagem: text }
              : {
                  mensagem: text,
                  historico: historySnapshot,
                  catalogoResumo,
                  regrasResumo,
                }
          ),
        }
      );

      const data = (await res.json().catch(() => ({}))) as {
        resposta?: string;
        erro?: string;
      };

      if (!res.ok || !data.resposta) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text:
              data.erro ||
              'Não consegui responder agora. Se precisar de ajuda imediata, chame no WhatsApp (51) 9 8932-4150.',
            isError: true,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: 'assistant',
          text: data.resposta as string,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: 'Falha de conexão com o chat. Você pode falar direto com a Josi no WhatsApp (51) 9 8932-4150.',
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
      window.setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-3">
      {open && (
        <section
          aria-label="Chat de atendimento Josi Doces Gourmet"
          className="w-[calc(100vw-2rem)] sm:w-[360px] max-h-[72vh] h-[460px] bg-[#FAF8F5] rounded-2xl border border-[#231712]/15 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Chat Header */}
          <div className="bg-[#231712] text-[#FAF8F5] px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-full bg-[#B4690E] text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-sm font-semibold truncate">
                  Josi Doces Assistente
                </h3>
                <p className="text-[11px] text-[#FAF8F5]/75 truncate">
                  Dúvidas sobre cardápio, entrega e prazos
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <a
                href={`https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(
                  'Olá Josi! Vim pelo site e gostaria de tirar uma dúvida.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Abrir WhatsApp da Josi"
                title="Falar no WhatsApp"
                className="p-1.5 rounded-lg text-[#FAF8F5]/80 hover:text-white hover:bg-[#FAF8F5]/10 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar assistente"
                className="p-1.5 rounded-lg text-[#FAF8F5]/80 hover:text-white hover:bg-[#FAF8F5]/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF8F5]"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-[#231712] text-[#FAF8F5] rounded-br-sm'
                      : msg.isError
                        ? 'bg-[#FFF5F5] border border-red-200 text-[#7F1D1D] rounded-bl-sm'
                        : 'bg-[#FFFFFF] border border-[#231712]/10 text-[#231712] rounded-bl-sm shadow-2xs'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex justify-start">
                <div className="bg-[#FFFFFF] border border-[#231712]/10 text-[#68554B] rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs font-medium">
                  Digitando...
                </div>
              </div>
            )}

            {messages.length <= 2 && !sending && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {QUICK_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void sendMessage(suggestion)}
                    className="text-left text-xs px-2.5 py-1.5 rounded-lg bg-[#F3EDE6] hover:bg-[#EAE1D7] text-[#231712] border border-[#231712]/10 transition-colors cursor-pointer"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-[#FFFFFF] border-t border-[#231712]/10 flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={sending}
              placeholder="Digite sua dúvida..."
              aria-label="Digite sua dúvida no chat"
              maxLength={400}
              className="flex-1 px-3 py-2 rounded-lg bg-[#FAF8F5] border border-[#231712]/15 text-sm text-[#231712] placeholder:text-[#68554B]/70 focus:outline-none focus:border-[#B4690E] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || !inputValue.trim()}
              aria-label="Enviar mensagem"
              className="w-10 h-10 rounded-lg bg-[#B4690E] text-white hover:bg-[#8F5008] disabled:bg-[#231712]/20 disabled:text-[#231712]/40 disabled:cursor-not-allowed flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Fechar chat de atendimento' : 'Abrir chat Josi Doces Assistente'}
        className="relative inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#231712] text-[#FAF8F5] hover:bg-[#3A2720] border border-[#FAF8F5]/15 shadow-lg transition-transform active:scale-95 cursor-pointer"
      >
        <MessageCircle className="w-5 h-5 text-[#E3A857]" />
        <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">
          {open ? 'Fechar chat' : 'Assistente Josi'}
        </span>
        {hasUnread && !open && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#B4690E] border-2 border-[#FAF8F5]"
          />
        )}
      </button>
    </div>
  );
}
