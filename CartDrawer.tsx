import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  FileText,
  Minus,
  Plus,
  QrCode,
  Send,
  ShoppingBag,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { STORE_INFO } from '../data/storeDefaults';
import {
  CartItem,
  CustomerForm,
  OrderRecord,
  PaymentMethod,
  StoreStateConfig,
} from '../types/store';
import { submitOrderToFirebase } from '../utils/firebaseSync';
import {
  formatBRL,
  generatePixPayload,
  getTodayISO,
  isScheduleValid,
  isValidMobileBR,
  maskPhoneBR,
} from '../utils/pix';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  onAddUpsell: () => void;
  config: StoreStateConfig;
  customer: CustomerForm;
  onChangeCustomer: (next: CustomerForm) => void;
  couponCode: string;
  onChangeCouponCode: (code: string) => void;
}

export function CartDrawer({
  open,
  onClose,
  cart,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onAddUpsell,
  config,
  customer,
  onChangeCustomer,
  couponCode,
  onChangeCouponCode,
}: CartDrawerProps) {
  const [couponInput, setCouponInput] = useState(couponCode);
  const [couponFeedback, setCouponFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const [pixCode, setPixCode] = useState<string>('');
  const [pixQrDataUrl, setPixQrDataUrl] = useState<string>('');
  const [pixCopied, setPixCopied] = useState(false);

  const [receiptDataUrl, setReceiptDataUrl] = useState<string | null>(null);
  const [receiptName, setReceiptName] = useState<string | null>(null);
  const [receiptType, setReceiptType] = useState<string | null>(null);
  const [receiptError, setReceiptError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState<{
    numeroPedido: string;
    whatsappUrl: string;
    messageText: string;
    synced: boolean;
  } | null>(null);
  const [orderCopied, setOrderCopied] = useState(false);

  useEffect(() => {
    setCouponInput(couponCode);
  }, [couponCode]);

  // Reset generated PIX whenever cart total or payment changes
  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.preco * item.qtd, 0),
    [cart]
  );

  const totalUnits = useMemo(
    () => cart.reduce((sum, item) => sum + item.qtd, 0),
    [cart]
  );

  const activeCoupon = useMemo(() => {
    const code = couponCode.trim().toUpperCase();
    const c = code ? config.cupons[code] : undefined;
    if (c && c.ativo && c.pct > 0) return c;
    return null;
  }, [couponCode, config.cupons]);

  const totals = useMemo(() => {
    const autoDiscount =
      config.regras.descontoPct > 0 && subtotal >= config.regras.descontoMinimo
        ? (subtotal * config.regras.descontoPct) / 100
        : 0;

    let couponEligibleSubtotal = 0;
    if (activeCoupon) {
      couponEligibleSubtotal = cart
        .filter((item) => {
          if (activeCoupon.produto) {
            return item.base.toLowerCase() === activeCoupon.produto.toLowerCase();
          }
          return true;
        })
        .reduce((sum, item) => sum + item.preco * item.qtd, 0);
    }
    const couponDiscount = activeCoupon
      ? (couponEligibleSubtotal * activeCoupon.pct) / 100
      : 0;

    const useCoupon = couponDiscount > 0 && couponDiscount >= autoDiscount;
    const discount = useCoupon ? couponDiscount : autoDiscount;
    const discountPct = useCoupon
      ? activeCoupon?.pct || 0
      : autoDiscount > 0
        ? config.regras.descontoPct
        : 0;

    const frete =
      customer.bairro === 'retirada' || subtotal >= config.regras.freteGratisMin
        ? 0
        : STORE_INFO.deliveryFee;

    return {
      subtotal,
      discount,
      discountPct,
      appliedCouponCode: useCoupon ? activeCoupon?.code || null : null,
      frete,
      total: Math.max(0, subtotal - discount + frete),
    };
  }, [cart, subtotal, activeCoupon, config.regras, customer.bairro]);

  useEffect(() => {
    setPixCode('');
    setPixQrDataUrl('');
    setSubmittedOrder(null);
  }, [totals.total, customer.pagamento]);

  if (!open) return null;

  const hasUpsell = cart.some((i) => i.nome.includes('OFERTA R$8'));
  const showUpsell = cart.length > 0 && !hasUpsell && subtotal >= 20;

  const phoneDigits = customer.telefone.replace(/\D/g, '');
  const phoneValid = phoneDigits.length === 0 || isValidMobileBR(customer.telefone);
  const scheduleCheck =
    customer.data && customer.hora
      ? isScheduleValid(customer.data, customer.hora, config.horarios)
      : { valid: false };

  const formReady =
    cart.length > 0 &&
    customer.nome.trim().length >= 2 &&
    isValidMobileBR(customer.telefone) &&
    (customer.bairro === 'retirada' || customer.endereco.trim().length >= 5) &&
    scheduleCheck.valid;

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      onChangeCouponCode('');
      setCouponFeedback(null);
      return;
    }
    const found = config.cupons[code];
    if (found && found.ativo && found.pct > 0) {
      onChangeCouponCode(code);
      setCouponFeedback({
        type: 'ok',
        text: `Cupom ${code} aplicado (${found.pct}% de desconto).`,
      });
    } else {
      onChangeCouponCode('');
      setCouponFeedback({
        type: 'err',
        text: 'Cupom inválido ou expirado.',
      });
    }
  };

  const handleGeneratePix = async () => {
    if (totals.total <= 0) return;
    const brCode = generatePixPayload({
      pixKey: STORE_INFO.pixKey,
      receiverName: STORE_INFO.pixReceiver,
      receiverCity: STORE_INFO.pixCity,
      amount: totals.total,
    });
    setPixCode(brCode);
    try {
      const url = await QRCode.toDataURL(brCode, {
        width: 200,
        margin: 1,
        color: { dark: '#231712', light: '#FFFFFF' },
      });
      setPixQrDataUrl(url);
    } catch {
      setPixQrDataUrl('');
    }
  };

  const handleCopyPix = async () => {
    if (!pixCode) return;
    try {
      await navigator.clipboard.writeText(pixCode);
      setPixCopied(true);
      window.setTimeout(() => setPixCopied(false), 2500);
    } catch {
      // Fallback ignored
    }
  };

  const handleReceiptChange = (file?: File) => {
    setReceiptError(null);
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setReceiptError('Arquivo muito grande. Tamanho máximo permitido: 4MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setReceiptDataUrl(typeof reader.result === 'string' ? reader.result : null);
      setReceiptName(file.name);
      setReceiptType(file.type || 'application/octet-stream');
    };
    reader.readAsDataURL(file);
  };

  const formatItemDisplay = (item: CartItem) => {
    const packMatch = /\((\d+) un\)$/.exec(item.nome);
    if (item.base.startsWith('PACOTE:') && packMatch) {
      const perPack = Number(packMatch[1]);
      const totalUn = item.qtd * perPack;
      return `${totalUn} unidades de ${item.base.slice(7)} (${item.qtd} ${item.qtd === 1 ? 'pacote' : 'pacotes'} de ${perPack})`;
    }
    return `${item.qtd}x ${item.nome}`;
  };

  const handleSubmitOrder = async () => {
    if (!formReady || submitting) return;
    setSubmitting(true);

    const numeroPedido = Date.now().toString().slice(-6);
    const deliveryLabel =
      customer.bairro === 'retirada'
        ? `Retirada no local (${STORE_INFO.pickupAddress})`
        : `Entrega (${customer.endereco.trim()})`;

    const orderPayload: OrderRecord = {
      nome: customer.nome.trim(),
      telefone: customer.telefone.trim(),
      itens: cart.map((i) => ({ nome: i.nome, qtd: i.qtd, preco: i.preco })),
      subtotal: totals.subtotal,
      desconto: totals.discount,
      frete: totals.frete,
      total: totals.total,
      enderecoTexto:
        customer.bairro === 'retirada'
          ? 'Vou retirar no local (R$ 0,00)'
          : 'Entrega (taxa de R$ 5,00)',
      endereco: customer.bairro === 'retirada' ? '' : customer.endereco.trim(),
      numeroPedido,
      data: customer.data,
      hora: customer.hora,
      pagamento: customer.pagamento,
      tipoEntrega: customer.bairro === 'retirada' ? 'retirada' : 'entrega',
      status: 'recebido',
      statusAtualizadoEm: Date.now(),
      criadoEm: new Date().toISOString(),
      comprovanteNome: receiptName,
      comprovanteTipo: receiptType,
      temComprovante: Boolean(receiptDataUrl),
      comprovanteBase64:
        receiptDataUrl && receiptDataUrl.length <= 1_500_000
          ? receiptDataUrl
          : null,
    };

    const { key, synced } = await submitOrderToFirebase(orderPayload);

    const formattedDate = customer.data.split('-').reverse().join('/');
    const receiptLine = receiptDataUrl
      ? orderPayload.comprovanteBase64
        ? `📎 *Ver comprovante:* ${STORE_INFO.siteUrl}/?comprovante=${key}`
        : '*Comprovante:* Anexado no pedido (enviar também no chat se necessário)'
      : '';

    const lines = [
      `*NOVO PEDIDO #${numeroPedido} — Josi Doces Gourmet*`,
      '',
      `*Cliente:* ${customer.nome.trim()}`,
      `*WhatsApp:* ${customer.telefone.trim()}`,
      `*Recebimento:* ${deliveryLabel}`,
      `*Agendamento:* ${formattedDate} às ${customer.hora}`,
      `*Pagamento:* ${customer.pagamento}`,
      customer.observacao.trim()
        ? `*Observações:* ${customer.observacao.trim()}`
        : '',
      '',
      '*Itens do Pedido:*',
      ...cart.map(
        (i) => `• ${formatItemDisplay(i)} — ${formatBRL(i.preco * i.qtd)}`
      ),
      '',
      `*Subtotal:* ${formatBRL(totals.subtotal)}`,
      totals.discount > 0
        ? `*Desconto (${totals.discountPct}%):* -${formatBRL(totals.discount)}`
        : '',
      totals.appliedCouponCode
        ? `*Cupom:* ${totals.appliedCouponCode}`
        : '',
      `*Frete:* ${totals.frete === 0 ? 'GRÁTIS' : formatBRL(totals.frete)}`,
      `*Total:* ${formatBRL(totals.total)}`,
      receiptLine,
    ].filter(Boolean);

    const messageText = lines.join('\n');
    const whatsappUrl = `https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(messageText)}`;

    setSubmittedOrder({
      numeroPedido,
      whatsappUrl,
      messageText,
      synced,
    });
    setSubmitting(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1A100C]/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Sacola de compras e finalização de pedido"
        className="w-full max-w-lg bg-[#FAF8F5] h-full flex flex-col border-l border-[#231712]/10 shadow-2xl"
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 bg-[#FFFFFF] border-b border-[#231712]/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#B4690E]" />
            <div>
              <h2 className="font-display text-xl font-semibold text-[#231712]">
                Seu Pedido
              </h2>
              <p className="text-xs text-[#68554B] tabular-nums">
                {totalUnits} {totalUnits === 1 ? 'item' : 'itens'} na sacola
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar sacola"
            className="p-2 rounded-lg text-[#68554B] hover:text-[#231712] hover:bg-[#F3EDE6] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {cart.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#231712]/10 rounded-xl p-8 text-center">
              <p className="font-display text-lg font-medium text-[#231712]">
                Sua sacola está vazia
              </p>
              <p className="text-sm text-[#68554B] mt-1">
                Explore as tortas, bolos no pote, pudins, docinhos e açaí do
                nosso cardápio.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-4 px-5 py-2.5 rounded-lg bg-[#231712] text-[#FAF8F5] text-sm font-medium cursor-pointer"
              >
                Voltar ao cardápio
              </button>
            </div>
          ) : (
            <>
              {/* Smart Discount & Free Shipping Progress */}
              <div className="bg-[#FFFFFF] border border-[#231712]/10 rounded-xl p-4">
                {subtotal >= config.regras.freteGratisMin ? (
                  <p className="text-xs font-semibold text-[#1F6A3B]">
                    Pedido qualificado para Frete Grátis
                    {config.regras.descontoPct > 0
                      ? ` e ${config.regras.descontoPct}% de desconto automático`
                      : ''}
                    .
                  </p>
                ) : (
                  <p className="text-xs font-medium text-[#68554B]">
                    Adicione mais{' '}
                    <strong className="text-[#B4690E] tabular-nums">
                      {formatBRL(config.regras.freteGratisMin - subtotal)}
                    </strong>{' '}
                    para ganhar Frete Grátis
                    {config.regras.descontoPct > 0
                      ? ` + ${config.regras.descontoPct}% de desconto`
                      : ''}
                    .
                  </p>
                )}
              </div>

              {/* Cart Items */}
              <div className="bg-[#FFFFFF] border border-[#231712]/10 rounded-xl divide-y divide-[#231712]/8">
                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#231712] leading-snug">
                        {formatItemDisplay(item)}
                      </p>
                      <p className="text-xs text-[#68554B] tabular-nums mt-0.5">
                        {formatBRL(item.preco)} cada · Subtotal{' '}
                        <strong className="text-[#231712]">
                          {formatBRL(item.preco * item.qtd)}
                        </strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, -1)}
                        aria-label={`Diminuir ${item.nome}`}
                        className="w-7 h-7 rounded-md border border-[#231712]/15 flex items-center justify-center text-[#231712] hover:bg-[#F3EDE6] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="tabular-nums text-xs font-semibold w-5 text-center">
                        {item.qtd}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, 1)}
                        aria-label={`Aumentar ${item.nome}`}
                        className="w-7 h-7 rounded-md border border-[#231712]/15 flex items-center justify-center text-[#231712] hover:bg-[#F3EDE6] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remover ${item.nome}`}
                        className="p-1.5 text-[#68554B] hover:text-red-700 cursor-pointer ml-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Upsell Offer (Torta de bolacha no pote R$ 8) */}
              {showUpsell && (
                <div className="bg-[#F3EDE6] border border-[#B4690E]/40 rounded-xl p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#B4690E]">
                      Oferta especial no carrinho
                    </p>
                    <p className="text-sm font-medium text-[#231712] mt-0.5">
                      Adicione 1 Torta de Bolacha no Pote por{' '}
                      <strong className="tabular-nums">R$ 8,00</strong> (de R$
                      10,00)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onAddUpsell}
                    className="px-3.5 py-2 rounded-lg bg-[#B4690E] text-white hover:bg-[#8F5008] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Adicionar R$ 8
                  </button>
                </div>
              )}

              {/* Coupon Box + Clear Cart */}
              <div className="space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-4 h-4 text-[#68554B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) =>
                        setCouponInput(e.target.value.toUpperCase())
                      }
                      placeholder="Tem cupom? Digite aqui"
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#231712]/15 text-sm uppercase text-[#231712] focus:outline-none focus:border-[#B4690E]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-4 py-2 rounded-lg border border-[#231712]/20 bg-[#FFFFFF] hover:bg-[#F3EDE6] text-xs font-semibold text-[#231712] cursor-pointer whitespace-nowrap"
                  >
                    Aplicar
                  </button>
                </div>
                {couponFeedback && (
                  <p
                    className={`text-xs font-medium ${
                      couponFeedback.type === 'ok'
                        ? 'text-[#1F6A3B]'
                        : 'text-red-700'
                    }`}
                  >
                    {couponFeedback.text}
                  </p>
                )}

                <div className="flex justify-end">
                  {!confirmClear ? (
                    <button
                      type="button"
                      onClick={() => setConfirmClear(true)}
                      className="text-xs text-[#68554B] hover:text-red-700 underline cursor-pointer"
                    >
                      Esvaziar sacola
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-[#68554B]">Confirmar limpeza?</span>
                      <button
                        type="button"
                        onClick={() => {
                          onClearCart();
                          setConfirmClear(false);
                        }}
                        className="font-semibold text-red-700 hover:underline cursor-pointer"
                      >
                        Sim, limpar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="text-[#68554B] hover:underline cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Totals Summary */}
              <div className="bg-[#FFFFFF] border border-[#231712]/10 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between text-[#68554B]">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-medium text-[#231712]">
                    {formatBRL(totals.subtotal)}
                  </span>
                </div>
                {totals.discount > 0 && (
                  <div className="flex justify-between text-[#1F6A3B]">
                    <span>
                      Desconto ({totals.discountPct}%
                      {totals.appliedCouponCode
                        ? ` · ${totals.appliedCouponCode}`
                        : ''}
                      )
                    </span>
                    <span className="tabular-nums font-medium">
                      -{formatBRL(totals.discount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-[#68554B]">
                  <span>
                    {customer.bairro === 'retirada'
                      ? 'Retirada em Coronel Brito'
                      : 'Entrega em Venâncio Aires'}
                  </span>
                  <span className="tabular-nums font-medium text-[#231712]">
                    {totals.frete === 0 ? 'GRÁTIS' : formatBRL(totals.frete)}
                  </span>
                </div>
                <div className="pt-2 border-t border-[#231712]/10 flex justify-between items-baseline">
                  <span className="font-display text-base font-semibold text-[#231712]">
                    Total do pedido
                  </span>
                  <span className="tabular-nums font-display text-xl font-bold text-[#231712]">
                    {formatBRL(totals.total)}
                  </span>
                </div>
              </div>

              {/* Customer & Delivery Details */}
              <div className="space-y-4">
                <h3 className="font-display text-lg font-semibold text-[#231712]">
                  Dados para entrega ou retirada
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="checkout-nome"
                      className="block text-xs font-medium text-[#68554B] mb-1"
                    >
                      Nome completo
                    </label>
                    <input
                      id="checkout-nome"
                      type="text"
                      value={customer.nome}
                      onChange={(e) =>
                        onChangeCustomer({ ...customer, nome: e.target.value })
                      }
                      placeholder="Seu nome"
                      maxLength={80}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#231712]/15 text-sm text-[#231712] focus:outline-none focus:border-[#B4690E]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-tel"
                      className="block text-xs font-medium text-[#68554B] mb-1"
                    >
                      WhatsApp com DDD
                    </label>
                    <input
                      id="checkout-tel"
                      type="tel"
                      value={customer.telefone}
                      onChange={(e) =>
                        onChangeCustomer({
                          ...customer,
                          telefone: maskPhoneBR(e.target.value),
                        })
                      }
                      placeholder="(51) 99999-9999"
                      maxLength={15}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#231712]/15 text-sm text-[#231712] focus:outline-none focus:border-[#B4690E]"
                    />
                    {!phoneValid && (
                      <p className="text-xs text-red-700 mt-1">
                        Informe um celular válido iniciando com dígito 9.
                      </p>
                    )}
                  </div>
                </div>

                {/* Delivery / Pickup Toggle */}
                <div>
                  <span className="block text-xs font-medium text-[#68554B] mb-1.5">
                    Recebimento
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeCustomer({ ...customer, bairro: 'retirada' })
                      }
                      className={`px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm font-medium text-left transition-colors cursor-pointer ${
                        customer.bairro === 'retirada'
                          ? 'bg-[#231712] text-[#FAF8F5] border-[#231712]'
                          : 'bg-[#FFFFFF] text-[#231712] border-[#231712]/15'
                      }`}
                    >
                      <span className="block font-semibold">Retirar no local</span>
                      <span className="block text-[11px] opacity-80">
                        Taxa R$ 0,00
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeCustomer({ ...customer, bairro: '5' })
                      }
                      className={`px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm font-medium text-left transition-colors cursor-pointer ${
                        customer.bairro === '5'
                          ? 'bg-[#231712] text-[#FAF8F5] border-[#231712]'
                          : 'bg-[#FFFFFF] text-[#231712] border-[#231712]/15'
                      }`}
                    >
                      <span className="block font-semibold">Entrega</span>
                      <span className="block text-[11px] opacity-80">
                        {subtotal >= config.regras.freteGratisMin
                          ? 'Grátis acima de R$ 50'
                          : 'Taxa de R$ 5,00'}
                      </span>
                    </button>
                  </div>
                  {customer.bairro === 'retirada' ? (
                    <p className="text-xs text-[#68554B] mt-1.5">
                      Retirada em: {STORE_INFO.pickupAddress}
                    </p>
                  ) : (
                    <div className="mt-2.5">
                      <label
                        htmlFor="checkout-end"
                        className="block text-xs font-medium text-[#68554B] mb-1"
                      >
                        Endereço completo
                      </label>
                      <textarea
                        id="checkout-end"
                        rows={2}
                        value={customer.endereco}
                        onChange={(e) =>
                          onChangeCustomer({
                            ...customer,
                            endereco: e.target.value,
                          })
                        }
                        placeholder="Rua, número, bairro e ponto de referência"
                        maxLength={300}
                        className="w-full px-3.5 py-2 rounded-lg bg-[#FFFFFF] border border-[#231712]/15 text-sm text-[#231712] focus:outline-none focus:border-[#B4690E]"
                      />
                    </div>
                  )}
                </div>

                {/* Date & Time */}
                <div>
                  <span className="block text-xs font-medium text-[#68554B] mb-1">
                    Data e horário (mínimo 2h de antecedência)
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="date"
                      min={getTodayISO()}
                      value={customer.data}
                      onChange={(e) =>
                        onChangeCustomer({ ...customer, data: e.target.value })
                      }
                      aria-label="Data de recebimento"
                      className="w-full px-3 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#231712]/15 text-sm text-[#231712] focus:outline-none focus:border-[#B4690E]"
                    />
                    <input
                      type="time"
                      value={customer.hora}
                      onChange={(e) =>
                        onChangeCustomer({ ...customer, hora: e.target.value })
                      }
                      aria-label="Horário de recebimento"
                      className="w-full px-3 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#231712]/15 text-sm text-[#231712] focus:outline-none focus:border-[#B4690E]"
                    />
                  </div>
                  {customer.data && customer.hora && !scheduleCheck.valid && (
                    <p className="text-xs text-red-700 mt-1">
                      {scheduleCheck.reason}
                    </p>
                  )}
                </div>

                {/* Payment Method */}
                <div>
                  <label
                    htmlFor="checkout-pag"
                    className="block text-xs font-medium text-[#68554B] mb-1"
                  >
                    Forma de pagamento
                  </label>
                  <select
                    id="checkout-pag"
                    value={customer.pagamento}
                    onChange={(e) =>
                      onChangeCustomer({
                        ...customer,
                        pagamento: e.target.value as PaymentMethod,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#231712]/15 text-sm text-[#231712] focus:outline-none focus:border-[#B4690E]"
                  >
                    <option value="Pix">Pix</option>
                    <option value="Cartão de Crédito">Cartão de Crédito</option>
                    <option value="Cartão de Débito">Cartão de Débito</option>
                    <option value="Dinheiro">Dinheiro</option>
                  </select>
                </div>

                {/* PIX QR & Copy Area */}
                {customer.pagamento === 'Pix' && (
                  <div className="bg-[#FFFFFF] border border-[#231712]/12 rounded-xl p-4 space-y-3">
                    {!pixCode ? (
                      <button
                        type="button"
                        onClick={handleGeneratePix}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#231712] text-[#FAF8F5] hover:bg-[#3A2720] text-sm font-medium cursor-pointer"
                      >
                        <QrCode className="w-4 h-4 text-[#E3A857]" />
                        <span>Gerar QR Code Pix ({formatBRL(totals.total)})</span>
                      </button>
                    ) : (
                      <div className="space-y-3 text-center">
                        {pixQrDataUrl && (
                          <img
                            src={pixQrDataUrl}
                            alt="QR Code Pix Josi Doces Gourmet"
                            className="w-44 h-44 mx-auto rounded-lg border border-[#231712]/10"
                          />
                        )}
                        <div className="text-left">
                          <label
                            htmlFor="pix-brcode"
                            className="block text-[11px] font-medium text-[#68554B] mb-1"
                          >
                            Pix Copia e Cola
                          </label>
                          <textarea
                            id="pix-brcode"
                            readOnly
                            rows={2}
                            value={pixCode}
                            className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] border border-[#231712]/12 text-[11px] font-mono text-[#231712]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyPix}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#B4690E] text-white hover:bg-[#8F5008] text-xs font-semibold cursor-pointer"
                        >
                          {pixCopied ? (
                            <>
                              <Check className="w-4 h-4" />
                              <span>Código Pix copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-4 h-4" />
                              <span>Copiar código Pix</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Mercado Pago Link for Card */}
                {customer.pagamento.includes('Cartão') && (
                  <a
                    href={STORE_INFO.mercadoPagoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#231712]/20 bg-[#FFFFFF] hover:bg-[#F3EDE6] text-sm font-medium text-[#231712] transition-colors"
                  >
                    <CreditCard className="w-4 h-4 text-[#B4690E]" />
                    <span>Pagar via link Mercado Pago</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#68554B]" />
                  </a>
                )}

                {/* Receipt Upload */}
                <div className="bg-[#FFFFFF] border border-[#231712]/10 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#231712]">
                      Comprovante de pagamento (opcional)
                    </span>
                    {receiptDataUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setReceiptDataUrl(null);
                          setReceiptName(null);
                          setReceiptType(null);
                        }}
                        className="text-xs text-red-700 hover:underline cursor-pointer"
                      >
                        Remover
                      </button>
                    )}
                  </div>

                  {!receiptDataUrl ? (
                    <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-dashed border-[#231712]/25 bg-[#FAF8F5] hover:bg-[#F3EDE6] text-xs font-medium text-[#68554B] cursor-pointer transition-colors">
                      <Upload className="w-4 h-4 text-[#B4690E]" />
                      <span>Anexar print do Pix ou PDF (até 4MB)</span>
                      <input
                        type="file"
                        className="sr-only"
                        accept="image/*,.pdf"
                        onChange={(e) => handleReceiptChange(e.target.files?.[0])}
                      />
                    </label>
                  ) : (
                    <div className="space-y-2">
                      {receiptType?.startsWith('image/') ? (
                        <img
                          src={receiptDataUrl}
                          alt="Pré-visualização do comprovante"
                          className="w-full max-h-40 object-cover rounded-lg border border-[#231712]/10"
                        />
                      ) : (
                        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F3EDE6] text-xs font-medium text-[#231712]">
                          <FileText className="w-4 h-4 text-[#B4690E]" />
                          <span className="truncate">{receiptName}</span>
                        </div>
                      )}
                    </div>
                  )}
                  {receiptError && (
                    <p className="text-xs text-red-700">{receiptError}</p>
                  )}
                </div>

                {/* Optional Notes */}
                <div>
                  <label
                    htmlFor="checkout-obs"
                    className="block text-xs font-medium text-[#68554B] mb-1"
                  >
                    Observações (opcional)
                  </label>
                  <input
                    id="checkout-obs"
                    type="text"
                    value={customer.observacao}
                    onChange={(e) =>
                      onChangeCustomer({
                        ...customer,
                        observacao: e.target.value,
                      })
                    }
                    placeholder="Ex: troco para R$ 50, sem granulados..."
                    maxLength={200}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#231712]/15 text-sm text-[#231712] focus:outline-none focus:border-[#B4690E]"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Drawer Footer: Submit / Confirmation */}
        {cart.length > 0 && (
          <div className="px-6 py-4 bg-[#FFFFFF] border-t border-[#231712]/10 space-y-3">
            {submittedOrder ? (
              <div className="space-y-3">
                <div className="p-3 rounded-lg bg-[#E9F5EE] border border-[#1F6A3B]/20 text-xs text-[#1F6A3B] font-medium">
                  Pedido <strong>#{submittedOrder.numeroPedido}</strong>{' '}
                  {submittedOrder.synced
                    ? 'registrado no sistema da confeitaria.'
                    : 'preparado localmente.'}{' '}
                  Clique abaixo para enviar no WhatsApp da Josi.
                </div>
                <div className="flex gap-2">
                  <a
                    href={submittedOrder.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#1F6A3B] text-white hover:bg-[#18532E] text-sm font-semibold"
                  >
                    <Send className="w-4 h-4" />
                    <span>Enviar no WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(
                        submittedOrder.messageText
                      );
                      setOrderCopied(true);
                      window.setTimeout(() => setOrderCopied(false), 2500);
                    }}
                    className="px-3.5 py-3 rounded-lg border border-[#231712]/15 text-xs font-semibold text-[#231712] hover:bg-[#F3EDE6] cursor-pointer"
                  >
                    {orderCopied ? 'Copiado!' : 'Copiar texto'}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={!formReady || submitting}
                onClick={handleSubmitOrder}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[#B4690E] text-white hover:bg-[#8F5008] disabled:bg-[#231712]/20 disabled:text-[#231712]/45 disabled:cursor-not-allowed text-sm font-semibold transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Registrando pedido...'
                    : !formReady
                      ? 'Preencha nome, WhatsApp, data e horário'
                      : `Finalizar pedido · ${formatBRL(totals.total)}`}
                </span>
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
