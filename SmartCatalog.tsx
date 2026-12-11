import { useMemo, useState } from 'react';
import { Minus, Plus, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { STORE_IMAGES } from '../data/storeDefaults';
import { CartItem, CategoryId, Product, StoreRules } from '../types/store';
import { formatBRL } from '../utils/pix';

interface SmartCatalogProps {
  products: Product[];
  cart: CartItem[];
  rules: StoreRules;
  onQuickAdd: (product: Product) => void;
  onQuickRemove: (product: Product) => void;
  onOpenConfigurator: (product: Product) => void;
  onOpenCart: () => void;
}

const CATEGORIES: Array<{ id: CategoryId; label: string }> = [
  { id: 'todos', label: 'Todos' },
  { id: 'potes', label: 'Bolos & Tortas no Pote' },
  { id: 'tortas', label: 'Tortas & Bolos Grandes' },
  { id: 'acai', label: 'Açaí' },
  { id: 'docinhos', label: 'Docinhos & Bombons' },
  { id: 'combos', label: 'Combos' },
];

const FLAVOR_CHIPS = [
  'Todos sabores',
  'Brigadeiro',
  'Ninho',
  'Doce de leite',
  'Beijinho',
  'Morango',
  'Pudim',
];

export function SmartCatalog({
  products,
  cart,
  rules,
  onQuickAdd,
  onQuickRemove,
  onOpenConfigurator,
  onOpenCart,
}: SmartCatalogProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [flavorFilter, setFlavorFilter] = useState('Todos sabores');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const cartSubtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.preco * item.qtd, 0),
    [cart]
  );

  const boloPoteCount = useMemo(
    () =>
      cart
        .filter((i) => i.base.toLowerCase() === 'bolo no pote')
        .reduce((acc, i) => acc + i.qtd, 0),
    [cart]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const flav = flavorFilter === 'Todos sabores' ? '' : flavorFilter.toLowerCase();

    return products.filter((p) => {
      if (!p.ativo) return false;
      if (selectedCategory !== 'todos' && p.categoria !== selectedCategory) {
        return false;
      }
      const haystack = [p.nome, p.descricao, ...(p.sabores || [])]
        .join(' ')
        .toLowerCase();

      if (q && !haystack.includes(q)) return false;
      if (flav && !haystack.includes(flav)) return false;
      return true;
    });
  }, [products, selectedCategory, searchQuery, flavorFilter]);

  const getProductCartQty = (product: Product): number => {
    return cart
      .filter((item) => {
        if (item.base === product.nome) return true;
        if (item.nome === product.nome) return true;
        if (item.base === `PACOTE:${product.nome}`) return true;
        return false;
      })
      .reduce((sum, item) => {
        if (item.base === `PACOTE:${product.nome}`) {
          const match = /\((\d+) un\)$/.exec(item.nome);
          const perPack = match ? Number(match[1]) : 1;
          return sum + item.qtd * perPack;
        }
        return sum + item.qtd;
      }, 0);
  };

  const missingForFreeShipping = Math.max(0, rules.freteGratisMin - cartSubtotal);

  return (
    <section id="cardapio" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      {/* Section Heading & Smart Progress Strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-xs font-semibold text-[#B4690E]">
            Cardápio completo · Fotos reais da produção
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#231712] mt-1 tracking-tight">
            Escolha seus doces
          </h2>
        </div>

        {/* Smart Progress Indicator */}
        {cartSubtotal > 0 && (
          <div className="bg-[#F3EDE6] border border-[#231712]/10 rounded-xl px-4 py-3 sm:min-w-[320px]">
            <div className="flex items-center justify-between gap-4 text-xs font-medium text-[#231712] mb-1.5">
              {missingForFreeShipping > 0 ? (
                <span>
                  Faltam{' '}
                  <strong className="tabular-nums text-[#B4690E]">
                    {formatBRL(missingForFreeShipping)}
                  </strong>{' '}
                  para Frete Grátis
                  {rules.descontoPct > 0 ? ` + ${rules.descontoPct}% OFF` : ''}
                </span>
              ) : (
                <span className="text-[#1F6A3B] font-semibold">
                  Frete Grátis liberado
                  {rules.descontoPct > 0 ? ` + ${rules.descontoPct}% de desconto` : ''}!
                </span>
              )}
              <button
                type="button"
                onClick={onOpenCart}
                className="text-[#B4690E] hover:underline font-semibold whitespace-nowrap cursor-pointer"
              >
                Ver sacola
              </button>
            </div>
            <div className="h-1.5 w-full bg-[#231712]/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#B4690E] transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.round((cartSubtotal / rules.freteGratisMin) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Smart Combo Suggestion when customer adds 2-3 Bolos no Pote at R$ 10 */}
      {boloPoteCount >= 2 && boloPoteCount < 4 && (
        <div className="mb-6 bg-[#FFFFFF] border border-[#B4690E]/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm text-[#231712]">
            <Sparkles className="w-4 h-4 text-[#B4690E] shrink-0" />
            <span>
              Dica inteligente: no <strong>Combo Família (4 Bolos no Pote)</strong>{' '}
              você paga <strong>R$ 36,00</strong> em vez de R$ 40,00 e economiza
              R$ 4,00!
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedCategory('combos')}
            className="text-xs font-semibold text-[#B4690E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ver Combo Família
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="space-y-4 mb-8">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#231712] text-[#FAF8F5]'
                      : 'bg-[#F3EDE6] text-[#68554B] hover:text-[#231712] hover:bg-[#EAE1D7]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-80 shrink-0">
            <Search className="w-4 h-4 text-[#68554B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar sabor ou doce (ex: Ninho, Pudim)"
              aria-label="Buscar sabor ou produto"
              className="w-full pl-10 pr-9 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#231712]/15 text-sm text-[#231712] placeholder:text-[#68554B]/70 focus:outline-none focus:border-[#B4690E]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpar busca"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#68554B] hover:text-[#231712] p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#68554B] whitespace-nowrap shrink-0 mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filtrar por sabor:
          </span>
          {FLAVOR_CHIPS.map((flav) => {
            const active = flavorFilter === flav;
            return (
              <button
                key={flav}
                type="button"
                onClick={() => setFlavorFilter(flav)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#B4690E] text-white'
                    : 'bg-[#FFFFFF] border border-[#231712]/10 text-[#68554B] hover:border-[#231712]/25 hover:text-[#231712]'
                }`}
              >
                {flav}
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#231712]/10 rounded-xl p-10 text-center">
          <p className="font-display text-xl font-medium text-[#231712]">
            Nenhum doce encontrado com esse filtro
          </p>
          <p className="text-sm text-[#68554B] mt-1">
            Limpe a busca ou troque a categoria para ver todo o cardápio.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('todos');
              setSearchQuery('');
              setFlavorFilter('Todos sabores');
            }}
            className="mt-4 px-4 py-2 rounded-lg bg-[#231712] text-[#FAF8F5] text-sm font-medium cursor-pointer"
          >
            Mostrar todo o cardápio
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => {
            const qtyInCart = getProductCartQty(product);
            const hasConfigurator =
              Boolean(product.sabores?.length) ||
              Boolean(product.isAcai) ||
              Boolean(product.pacotes?.length) ||
              Boolean(product.comboQtd);
            const hasPhoto = Boolean(product.imagem) && !failedImages[product.id];
            const isComboCard = Boolean(product.comboQtd);

            return (
              <article
                key={product.id}
                className={`bg-[#FFFFFF] rounded-xl border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-14px_rgba(35,23,18,0.16)] flex flex-col overflow-hidden ${
                  isComboCard
                    ? 'border-[#B4690E]/45'
                    : 'border-[#231712]/10'
                }`}
              >
                {hasPhoto ? (
                  <div className="relative aspect-[4/3] bg-[#F3EDE6] overflow-hidden">
                    <img
                      src={product.imagem}
                      alt={product.nome}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({
                          ...prev,
                          [product.id]: true,
                        }))
                      }
                      className="w-full h-full object-cover"
                    />

                    {product.destaqueLabel && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#231712]/90 text-[#FAF8F5] text-xs font-semibold">
                        {product.destaqueLabel}
                      </span>
                    )}
                  </div>
                ) : (
                  <div
                    className={`relative aspect-[4/3] overflow-hidden flex flex-col justify-between p-6 border-b border-[#231712]/8 ${
                      isComboCard
                        ? 'bg-gradient-to-br from-[#FBF1DF] via-[#F6E4C6] to-[#EAD1AC]'
                        : 'bg-gradient-to-br from-[#FAF3E8] via-[#F4E6D4] to-[#EAD7BF]'
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className={`absolute inset-x-0 top-0 h-2 ${
                        isComboCard
                          ? 'bg-gradient-to-r from-[#B4690E] via-[#D88B28] to-[#8F5008]'
                          : 'bg-gradient-to-r from-[#F3DFB0] via-[#C68642] to-[#4E2A1A]'
                      }`}
                    />

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8A4B14]">
                        {isComboCard ? 'Combo Especial' : 'Tradicional da Casa'}
                      </span>
                      {product.destaqueLabel && (
                        <span className="px-2.5 py-0.5 rounded-md bg-[#231712] text-[#FAF8F5] text-[11px] font-semibold">
                          {product.destaqueLabel}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <p className="font-display text-2xl font-semibold text-[#231712] leading-tight">
                        {product.nome}
                      </p>
                      <p className="text-xs font-medium text-[#68554B]">
                        {isComboCard
                          ? `Leva ${product.comboQtd} bolos no pote · Economia de R$ 4,00`
                          : 'Camadas artesanais de nata, biscoito e creme gourmet'}
                      </p>
                    </div>
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#68554B] mb-1">
                      <span>
                        {product.categoria === 'potes'
                          ? 'No pote'
                          : product.categoria === 'tortas'
                            ? 'Tortas & Bolos'
                            : product.categoria === 'acai'
                              ? 'Açaí'
                              : product.categoria === 'docinhos'
                                ? 'Docinhos'
                                : 'Combo'}
                      </span>
                      {product.sabores && product.sabores.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{product.sabores.length} sabores</span>
                        </>
                      )}
                      {product.isAcai && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Até 4 adicionais</span>
                        </>
                      )}
                    </div>

                    <h3 className="font-display text-lg font-semibold text-[#231712] leading-snug">
                      {product.nome}
                    </h3>

                    <p className="text-sm text-[#68554B] mt-1.5 line-clamp-2 leading-relaxed">
                      {product.descricao}
                    </p>

                    {product.sabores && product.sabores.length > 0 && (
                      <p className="text-xs text-[#68554B]/90 mt-2 line-clamp-1">
                        Sabores: {product.sabores.join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#231712]/8 flex items-center justify-between gap-3">
                    <div className="tabular-nums">
                      {product.precoOriginal &&
                        product.precoOriginal > product.preco && (
                          <span className="block text-xs text-[#68554B] line-through">
                            {formatBRL(product.precoOriginal)}
                          </span>
                        )}
                      <span className="text-lg font-bold text-[#231712]">
                        {product.aPartir ? 'A partir de ' : ''}
                        {formatBRL(product.preco)}
                      </span>
                    </div>

                    {hasConfigurator ? (
                      <div className="flex items-center gap-2">
                        {qtyInCart > 0 && (
                          <button
                            type="button"
                            onClick={() => onQuickRemove(product)}
                            aria-label={`Remover uma unidade de ${product.nome}`}
                            className="w-9 h-9 rounded-lg border border-[#231712]/15 flex items-center justify-center text-[#231712] hover:bg-[#F3EDE6] transition-colors cursor-pointer"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenConfigurator(product)}
                          className="px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer bg-[#231712] text-[#FAF8F5] hover:bg-[#3A2720]"
                        >
                          {qtyInCart > 0
                            ? `Adicionar (${qtyInCart})`
                            : product.isAcai
                              ? 'Montar açaí'
                              : product.comboQtd
                                ? 'Montar combo'
                                : 'Escolher sabores'}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onQuickRemove(product)}
                          disabled={qtyInCart === 0}
                          aria-label={`Remover ${product.nome}`}
                          className="w-9 h-9 rounded-lg border border-[#231712]/15 flex items-center justify-center text-[#231712] hover:bg-[#F3EDE6] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="tabular-nums text-sm font-semibold text-[#231712] min-w-[20px] text-center">
                          {qtyInCart}
                        </span>
                        <button
                          type="button"
                          onClick={() => onQuickAdd(product)}
                          aria-label={`Adicionar ${product.nome}`}
                          className="w-9 h-9 rounded-lg bg-[#231712] text-[#FAF8F5] hover:bg-[#3A2720] flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Real Production Photo Strip */}
      <div id="galeria" className="mt-14 pt-10 border-t border-[#231712]/10">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-semibold text-[#B4690E]">
              Fotos reais da nossa cozinha
            </p>
            <h3 className="font-display text-2xl font-semibold text-[#231712] mt-0.5">
              Nossas delícias de perto
            </h3>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {[
            { src: STORE_IMAGES.gal1, alt: 'Torta decorada Minecraft Josi Doces Gourmet' },
            { src: STORE_IMAGES.gal2, alt: 'Torta artesanal decorada Josi Doces Gourmet' },
            { src: STORE_IMAGES.gal3, alt: 'Bolos no pote e pudins artesanais Josi Doces' },
          ].map((photo) => (
            <div
              key={photo.src}
              className="aspect-[4/3] rounded-xl overflow-hidden border border-[#231712]/10 bg-[#F3EDE6]"
            >
              <img
                src={photo.src}
                alt={photo.alt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
