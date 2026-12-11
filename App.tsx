import { useEffect, useMemo, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { CartDrawer } from './components/CartDrawer';
import { ChatbotWidget } from './components/ChatbotWidget';
import { FlavorModal } from './components/FlavorModal';
import { HeaderBar } from './components/HeaderBar';
import { HeroChefShowcase } from './components/HeroChefShowcase';
import { InfoAndEventsSection } from './components/InfoAndEventsSection';
import { ScheduleModal } from './components/ScheduleModal';
import { SmartCatalog } from './components/SmartCatalog';
import {
  DEFAULT_PRODUCTS,
  DEFAULT_STORE_CONFIG,
  STORE_INFO,
} from './data/storeDefaults';
import {
  CartItem,
  CustomerForm,
  Product,
  StoreStateConfig,
} from './types/store';
import { fetchLiveStoreData } from './utils/firebaseSync';

const STORAGE_KEY = 'josi_doces_state_v2';

const DEFAULT_CUSTOMER: CustomerForm = {
  nome: '',
  telefone: '',
  bairro: 'retirada',
  endereco: '',
  data: '',
  hora: '',
  pagamento: 'Pix',
  observacao: '',
};

export default function App() {
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [config, setConfig] = useState<StoreStateConfig>(DEFAULT_STORE_CONFIG);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.cart)) return parsed.cart;
      }
    } catch {
      // Ignore corrupt storage
    }
    return [];
  });
  const [customer, setCustomer] = useState<CustomerForm>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.customer) return { ...DEFAULT_CUSTOMER, ...parsed.customer };
      }
    } catch {
      // Ignore corrupt storage
    }
    return DEFAULT_CUSTOMER;
  });
  const [couponCode, setCouponCode] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.couponCode === 'string') return parsed.couponCode;
      }
    } catch {
      // Ignore
    }
    return '';
  });

  const [showBanner, setShowBanner] = useState(true);
  const [cartOpen, setCartOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [activeConfigProduct, setActiveConfigProduct] =
    useState<Product | null>(null);

  useEffect(() => {
    let active = true;
    fetchLiveStoreData().then((res) => {
      if (!active) return;
      setProducts(res.products);
      setConfig(res.config);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ cart, customer, couponCode })
      );
    } catch {
      // Ignore quota errors
    }
  }, [cart, customer, couponCode]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qtd, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.preco * item.qtd, 0),
    [cart]
  );

  const handleAddItems = (
    itemsToAdd: Array<{ nome: string; base: string; preco: number; qtd: number }>
  ) => {
    setCart((prev) => {
      const next = [...prev];
      itemsToAdd.forEach((incoming) => {
        const id = `${incoming.base}::${incoming.nome}`;
        const existingIdx = next.findIndex((i) => i.id === id);
        if (existingIdx >= 0) {
          next[existingIdx] = {
            ...next[existingIdx],
            qtd: next[existingIdx].qtd + incoming.qtd,
            preco: incoming.preco,
          };
        } else {
          next.push({
            id,
            nome: incoming.nome,
            base: incoming.base,
            preco: incoming.preco,
            qtd: incoming.qtd,
          });
        }
      });
      return next;
    });
  };

  const handleQuickAdd = (product: Product) => {
    handleAddItems([
      {
        nome: product.nome,
        base: product.nome,
        preco: product.preco,
        qtd: 1,
      },
    ]);
  };

  const handleQuickRemove = (product: Product) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) =>
          i.base === product.nome ||
          i.nome === product.nome ||
          i.base === `PACOTE:${product.nome}`
      );
      if (idx === -1) return prev;
      const next = [...prev];
      if (next[idx].qtd > 1) {
        next[idx] = { ...next[idx], qtd: next[idx].qtd - 1 };
      } else {
        next.splice(idx, 1);
      }
      return next;
    });
  };

  const handleUpdateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, qtd: item.qtd + delta } : item
        )
        .filter((item) => item.qtd > 0)
    );
  };

  const handleRemoveItem = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddUpsell = () => {
    handleAddItems([
      {
        nome: 'Torta de bolacha no pote (OFERTA R$8)',
        base: 'Torta de bolacha no pote',
        preco: 8,
        qtd: 1,
      },
    ]);
  };

  if (config.atendimentoBloqueado) {
    return (
      <main className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FFFFFF] border border-[#231712]/12 rounded-2xl p-8 text-center space-y-4 shadow-sm">
          <h1 className="font-display text-2xl font-semibold text-[#231712]">
            {STORE_INFO.brandName}
          </h1>
          <p className="text-sm text-[#68554B] leading-relaxed">
            {config.atendimentoMensagem}
          </p>
          <p className="text-sm font-semibold text-[#231712] tabular-nums">
            {STORE_INFO.whatsappFormatted}
          </p>
          <a
            href={`https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(
              'Olá Josi! Gostaria de falar com você sobre um pedido.'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 rounded-lg bg-[#231712] text-[#FAF8F5] hover:bg-[#3A2720] text-sm font-semibold"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Falar no WhatsApp</span>
          </a>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#231712] flex flex-col">
      <HeaderBar
        bannerText={config.faixaTexto}
        showBanner={showBanner && config.faixaAtiva}
        onDismissBanner={() => setShowBanner(false)}
        noticeText={config.avisoTexto}
        showNotice={config.avisoAtivo}
        cartCount={cartCount}
        cartSubtotal={cartSubtotal}
        onOpenCart={() => setCartOpen(true)}
        onOpenScheduleModal={() => setScheduleOpen(true)}
      />

      <main className="flex-1">
        <HeroChefShowcase
          onOpenScheduleModal={() => setScheduleOpen(true)}
        />

        <SmartCatalog
          products={products}
          cart={cart}
          rules={config.regras}
          onQuickAdd={handleQuickAdd}
          onQuickRemove={handleQuickRemove}
          onOpenConfigurator={(p) => setActiveConfigProduct(p)}
          onOpenCart={() => setCartOpen(true)}
        />

        <InfoAndEventsSection schedules={config.horarios} />
      </main>

      <FlavorModal
        product={activeConfigProduct}
        acaiGroups={config.acaiGrupos}
        onClose={() => setActiveConfigProduct(null)}
        onAddItems={(items) => {
          handleAddItems(items);
        }}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onAddUpsell={handleAddUpsell}
        config={config}
        customer={customer}
        onChangeCustomer={setCustomer}
        couponCode={couponCode}
        onChangeCouponCode={setCouponCode}
      />

      <ScheduleModal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        schedules={config.horarios}
      />

      <ChatbotWidget
        products={products}
        config={config}
        blocked={config.atendimentoBloqueado}
      />
    </div>
  );
}
