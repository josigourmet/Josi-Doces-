import {
  DEFAULT_ACAI_GROUPS,
  DEFAULT_PRODUCTS,
  DEFAULT_SCHEDULES,
  DEFAULT_STORE_CONFIG,
  STORE_INFO,
} from '../data/storeDefaults';
import {
  CategoryId,
  Coupon,
  OrderRecord,
  Product,
  StoreStateConfig,
} from '../types/store';

interface RemoteCardapioItem {
  nome?: string;
  preco?: number;
  aPartir?: boolean;
  ativo?: boolean;
  imagem?: string;
  sabores?: string[] | Record<string, string>;
  qtdPorSabor?: boolean;
  comboQtd?: number;
  pacotes?: Array<{ qtd: number; preco: number }>;
  ordem?: number;
  selo?: boolean;
}

function normalizeText(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toLowerCase();
}

function inferCategory(name: string, comboQtd?: number): Exclude<CategoryId, 'todos'> {
  const lower = normalizeText(name);
  if (comboQtd || lower.includes('combo')) return 'combos';
  if (lower.includes('açaí') || lower.includes('acai')) return 'acai';
  if (lower.includes('docinho') || lower.includes('bombom')) return 'docinhos';
  if (lower.includes('pote')) return 'potes';
  return 'tortas';
}

function resolveProductImage(
  remoteImg: string | undefined,
  existingMatch: Product | undefined
): string | undefined {
  if (
    typeof remoteImg === 'string' &&
    (remoteImg.startsWith('data:image/') ||
      remoteImg.startsWith('https://') ||
      remoteImg.startsWith('http://'))
  ) {
    return remoteImg;
  }
  // Only fall back to the exact same product's local image (never guess from another sweet)
  return existingMatch?.imagem;
}

function toStringArray(val?: string[] | Record<string, string>): string[] | undefined {
  if (!val) return undefined;
  const list = Array.isArray(val) ? val : Object.values(val);
  const cleaned = list.filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
  return cleaned.length > 0 ? Array.from(new Set(cleaned)) : undefined;
}

async function fetchJsonNode<T>(path: string, signal: AbortSignal): Promise<T | null> {
  try {
    const res = await fetch(`${STORE_INFO.firebaseRtdbUrl}/${path}.json`, { signal });
    if (!res.ok) return null;
    return (await res.json()) as T | null;
  } catch {
    return null;
  }
}

export async function fetchLiveStoreData(): Promise<{
  products: Product[];
  config: StoreStateConfig;
}> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 10000);

  try {
    const [
      cardapio,
      regras,
      cuponsRaw,
      horariosRaw,
      aviso,
      atendimento,
      faixa,
      adicionais,
    ] = await Promise.all([
      fetchJsonNode<Record<string, RemoteCardapioItem>>('config/cardapio', controller.signal),
      fetchJsonNode<{ descontoMinimo?: number; descontoPct?: number; freteGratisMin?: number }>(
        'config/regras',
        controller.signal
      ),
      fetchJsonNode<Record<string, { ativo?: boolean; pct?: number; produto?: string }>>(
        'config/cupons',
        controller.signal
      ),
      fetchJsonNode<Record<string, { ativo?: boolean; abre?: string; fecha?: string }>>(
        'config/horarios',
        controller.signal
      ),
      fetchJsonNode<{ ativo?: boolean; texto?: string }>('config/aviso', controller.signal),
      fetchJsonNode<{ ativo?: boolean; mensagem?: string }>(
        'config/atendimento',
        controller.signal
      ),
      fetchJsonNode<{ ativa?: boolean; texto?: string }>('config/faixa', controller.signal),
      fetchJsonNode<
        Record<string, { titulo?: string; ordem?: number; itens?: string[] | Record<string, string> }>
      >('config/adicionais', controller.signal),
    ]);

    const cupons: Record<string, Coupon> = {};
    if (cuponsRaw) {
      Object.entries(cuponsRaw).forEach(([code, c]) => {
        if (c && Number(c.pct) > 0) {
          cupons[code.toUpperCase()] = {
            code: code.toUpperCase(),
            pct: Number(c.pct),
            ativo: c.ativo !== false,
            produto: c.produto || '',
          };
        }
      });
    }

    const horarios = DEFAULT_SCHEDULES.map((def, idx) => {
      const remote = horariosRaw?.[String(idx)];
      return remote
        ? {
            ativo: remote.ativo !== false,
            abre: remote.abre || def.abre,
            fecha: remote.fecha || def.fecha,
          }
        : def;
    });

    let acaiGrupos = DEFAULT_ACAI_GROUPS;
    if (adicionais) {
      const parsed = Object.values(adicionais)
        .filter((g) => g && g.titulo)
        .sort((a, b) => (a.ordem || 0) - (b.ordem || 0))
        .map((g) => ({
          titulo: g.titulo as string,
          itens: toStringArray(g.itens) || [],
        }))
        .filter((g) => g.itens.length > 0);
      if (parsed.length > 0) acaiGrupos = parsed;
    }

    const freteMin =
      Number(regras?.freteGratisMin) || DEFAULT_STORE_CONFIG.regras.freteGratisMin;
    const descPct =
      Number(regras?.descontoPct) ?? DEFAULT_STORE_CONFIG.regras.descontoPct;

    const config: StoreStateConfig = {
      atendimentoBloqueado: atendimento?.ativo === true,
      atendimentoMensagem:
        atendimento?.mensagem || DEFAULT_STORE_CONFIG.atendimentoMensagem,
      avisoAtivo: Boolean(aviso?.ativo && aviso?.texto),
      avisoTexto: aviso?.texto || '',
      faixaAtiva: faixa?.ativa !== false,
      faixaTexto: faixa?.texto
        ? `${faixa.texto} · Frete grátis a partir de R$ ${freteMin.toFixed(2).replace('.', ',')}`
        : `Ganhe ${descPct}% de desconto + Frete Grátis a partir de R$ ${freteMin.toFixed(2).replace('.', ',')}`,
      regras: {
        freteGratisMin: freteMin,
        descontoPct: descPct,
        descontoMinimo:
          Number(regras?.descontoMinimo) ||
          DEFAULT_STORE_CONFIG.regras.descontoMinimo,
      },
      cupons,
      horarios,
      acaiGrupos,
    };

    let products: Product[] = [...DEFAULT_PRODUCTS];
    if (cardapio) {
      const remoteItems = Object.entries(cardapio)
        .filter(([, item]) => item && item.ativo !== false && item.nome)
        .map(([id, item], index) => {
          const nome = (item.nome || '').replace(/\s+/g, ' ').trim();
          const lower = normalizeText(nome);
          const existingMatch = DEFAULT_PRODUCTS.find(
            (d) => d.id === id || normalizeText(d.nome) === lower
          );
          const isComboFamilia =
            lower.includes('combo família') || item.comboQtd === 4;
          const preco = Number(item.preco) || existingMatch?.preco || 10;

          return {
            id,
            nome,
            descricao:
              existingMatch?.descricao ||
              'Preparado artesanalmente na cozinha da Josi Doces Gourmet.',
            categoria: existingMatch?.categoria || inferCategory(nome, item.comboQtd),
            preco,
            precoOriginal: isComboFamilia ? 40 : existingMatch?.precoOriginal,
            aPartir: Boolean(item.aPartir),
            imagem: resolveProductImage(item.imagem, existingMatch),
            sabores: toStringArray(item.sabores) || existingMatch?.sabores,
            qtdPorSabor: Boolean(item.qtdPorSabor ?? existingMatch?.qtdPorSabor),
            comboQtd: item.comboQtd || existingMatch?.comboQtd,
            pacotes: item.pacotes || existingMatch?.pacotes,
            isAcai: lower.includes('açaí') || lower.includes('acai'),
            destaqueLabel:
              item.selo || isComboFamilia
                ? 'Mais vendido'
                : existingMatch?.destaqueLabel,
            ordem: Number(item.ordem) || existingMatch?.ordem || index + 10,
            ativo: true,
          } satisfies Product;
        })
        .sort((a, b) => a.ordem - b.ordem);

      if (remoteItems.length > 0) {
        products = remoteItems;
      }
    }

    return { products, config };
  } catch {
    return { products: DEFAULT_PRODUCTS, config: DEFAULT_STORE_CONFIG };
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function submitOrderToFirebase(
  order: OrderRecord
): Promise<{ key: string; synced: boolean }> {
  const key = `ped_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  try {
    const res = await fetch(
      `${STORE_INFO.firebaseRtdbUrl}/pedidos/${key}.json`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order),
      }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { key, synced: true };
  } catch {
    try {
      const pendingRaw = localStorage.getItem('pedidosPendentesJosi');
      const queue = pendingRaw ? JSON.parse(pendingRaw) : [];
      queue.push({ chave: key, pedido: order });
      localStorage.setItem('pedidosPendentesJosi', JSON.stringify(queue));
    } catch {
      // Ignore storage quota errors
    }
    return { key, synced: false };
  }
}
