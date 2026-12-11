import { ShoppingBag, X } from 'lucide-react';
import { formatBRL } from '../utils/pix';

interface HeaderBarProps {
  bannerText: string;
  showBanner: boolean;
  onDismissBanner: () => void;
  noticeText?: string;
  showNotice?: boolean;
  cartCount: number;
  cartSubtotal: number;
  onOpenCart: () => void;
  onOpenScheduleModal: () => void;
}

export function HeaderBar({
  bannerText,
  showBanner,
  onDismissBanner,
  noticeText,
  showNotice,
  cartCount,
  cartSubtotal,
  onOpenCart,
  onOpenScheduleModal,
}: HeaderBarProps) {
  return (
    <div className="sticky top-0 z-40">
      {showBanner && bannerText && (
        <div className="bg-[#231712] text-[#FAF8F5] text-xs px-4 py-2 flex items-center justify-center gap-3 relative">
          <p className="text-center font-medium truncate max-w-[85vw] sm:max-w-3xl">
            {bannerText}
          </p>
          <button
            type="button"
            onClick={onDismissBanner}
            aria-label="Fechar aviso promocional"
            className="text-[#FAF8F5]/70 hover:text-[#FAF8F5] p-1 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {showNotice && noticeText && (
        <div className="bg-[#F3EDE6] border-b border-[#231712]/10 text-[#231712] text-xs font-medium text-center px-4 py-1.5">
          {noticeText}
        </div>
      )}

      <header className="bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#231712]/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <a
            href="#inicio"
            className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#231712] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B4690E]"
          >
            Josi Doces Gourmet
          </a>

          {/* Zone 2: Clean single-line text nav links */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#68554B]"
          >
            <a
              href="#cardapio"
              className="hover:text-[#231712] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Cardápio
            </a>
            <a
              href="#galeria"
              className="hover:text-[#231712] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Fotos reais
            </a>
            <button
              type="button"
              onClick={onOpenScheduleModal}
              className="hover:text-[#231712] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Horários
            </button>
            <a
              href="#eventos"
              className="hover:text-[#231712] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Eventos
            </a>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2.5 px-4 py-2 rounded-lg bg-[#231712] text-[#FAF8F5] hover:bg-[#3A2720] active:scale-[0.98] transition-all text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B4690E]"
            >
              <ShoppingBag className="w-4 h-4 text-[#E3A857]" />
              <span>Sacola</span>
              {cartCount > 0 && (
                <span className="tabular-nums text-xs bg-[#B4690E] text-white px-1.5 py-0.5 rounded font-semibold">
                  {cartCount} · {formatBRL(cartSubtotal)}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>
    </div>
  );
}
