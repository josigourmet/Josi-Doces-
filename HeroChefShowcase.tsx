import { useState } from 'react';
import { ArrowRight, ChefHat, Clock, MapPin } from 'lucide-react';
import { STORE_IMAGES, STORE_INFO } from '../data/storeDefaults';

interface HeroChefShowcaseProps {
  onOpenScheduleModal: () => void;
}

const CHEF_BAKING_IMAGE =
  '/src/assets/images/josi_cabelo_preso_1796965971583.jpg';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function HeroChefShowcase({
  onOpenScheduleModal,
}: HeroChefShowcaseProps) {
  const [logoBroken, setLogoBroken] = useState(false);
  const [sceneBroken, setSceneBroken] = useState(false);
  const greeting = getGreeting();

  return (
    <section
      id="inicio"
      className="border-b border-[#231712]/10 bg-[#FAF8F5]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left column: Real Logo + Artisanal Brand Story */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <div className="flex items-center gap-4">
                {!logoBroken && (
                  <img
                    src={STORE_IMAGES.logo}
                    alt="Logo oficial Josi Doces Gourmet"
                    referrerPolicy="no-referrer"
                    onError={() => setLogoBroken(true)}
                    className="w-16 h-16 rounded-full object-cover border border-[#231712]/15 bg-white shrink-0"
                  />
                )}
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#68554B]">
                  <span>{greeting}</span>
                  <span aria-hidden="true">·</span>
                  <span>{STORE_INFO.city}</span>
                  <span aria-hidden="true">·</span>
                  <span>As melhores tortas da cidade</span>
                </div>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#231712] leading-[1.08] text-balance">
                Josi Doces Gourmet, feito à mão todos os dias.
              </h1>

              <p className="text-base text-[#68554B] leading-relaxed max-w-xl">
                Massas batidas com cuidado, recheios cremosos e ingredientes de
                verdade. Monte seu pedido com tortas inteiras, bolos no pote,
                pudins, docinhos e açaí com envio direto para o WhatsApp e Pix
                na hora.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <a
                  href="#cardapio"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#B4690E] text-white hover:bg-[#8F5008] transition-colors text-sm font-semibold whitespace-nowrap"
                >
                  <span>Ver cardápio e preços</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={onOpenScheduleModal}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-[#231712]/15 text-[#231712] hover:bg-[#F3EDE6] transition-colors text-sm font-medium whitespace-nowrap cursor-pointer"
                >
                  <Clock className="w-4 h-4 text-[#B4690E]" />
                  <span>Horários e entrega</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-[#231712]/10 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#B4690E] mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-[#231712]">Retirada ou Entrega</p>
                  <p className="text-xs text-[#68554B]">
                    Taxa fixa R$ 5,00 · Grátis a partir de R$ 50,00
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#B4690E] mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-[#231712]">Atendimento diário</p>
                  <p className="text-xs text-[#68554B]">
                    08h às 17h · Agendamento com 2h de antecedência
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right column: User-provided Josi Gourmet baking photo */}
          <div className="lg:col-span-6 flex">
            <figure className="relative w-full aspect-square lg:aspect-auto lg:min-h-[500px] rounded-2xl overflow-hidden border border-[#231712]/12 bg-[#F3EDE6] flex flex-col justify-end">
              {!sceneBroken ? (
                <img
                  src={CHEF_BAKING_IMAGE}
                  alt="Josi Gourmet batendo massa de bolo artesanal de chocolate"
                  referrerPolicy="no-referrer"
                  onError={() => setSceneBroken(true)}
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#2C1C15] to-[#1A100C] text-[#FAF8F5]">
                  <ChefHat className="w-10 h-10 text-[#E3A857] mb-3" />
                  <p className="font-display text-xl font-medium">
                    Josi Doces Gourmet
                  </p>
                </div>
              )}

              <figcaption className="relative z-10 pointer-events-none bg-gradient-to-t from-[#1A100C]/88 via-[#1A100C]/45 to-transparent pt-20 pb-5 px-6 text-[#FAF8F5]">
                <p className="text-xs font-medium text-[#E3A857]">
                  Na cozinha da Josi · Preparo artesanal
                </p>
                <p className="font-display text-base sm:text-lg font-medium mt-0.5 leading-snug">
                  Massa de bolo batida à mão todos os dias em Venâncio Aires.
                </p>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
