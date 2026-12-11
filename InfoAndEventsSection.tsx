import { useState } from 'react';
import { ChevronDown, Instagram, MapPin, MessageCircle } from 'lucide-react';
import { DAY_NAMES, FAQ_ITEMS, STORE_INFO } from '../data/storeDefaults';
import { DaySchedule } from '../types/store';

interface InfoAndEventsSectionProps {
  schedules: DaySchedule[];
}

export function InfoAndEventsSection({ schedules }: InfoAndEventsSectionProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const eventWhatsappUrl = `https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(
    'Olá Josi! Gostaria de solicitar um orçamento para evento.'
  )}`;

  return (
    <>
      {/* Events & Catering Callout */}
      <section
        id="eventos"
        className="border-t border-[#231712]/10 bg-[#F3EDE6]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="bg-[#231712] text-[#FAF8F5] rounded-2xl p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-2.5 max-w-xl">
              <p className="text-xs font-medium text-[#E3A857]">
                Encomendas personalizadas · Festas e empresas
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold leading-tight">
                Docinhos, tortas e bolos no pote para seu evento
              </h2>
              <p className="text-sm text-[#FAF8F5]/80 leading-relaxed">
                Condições especiais para aniversários, casamentos, formaturas e
                coffee breaks em Venâncio Aires. Combine sabores e quantidades
                direto com a Josi.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={eventWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#B4690E] text-white hover:bg-[#995709] transition-colors text-sm font-semibold whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Solicitar orçamento</span>
              </a>
              <a
                href={STORE_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-[#FAF8F5]/25 text-[#FAF8F5] hover:bg-[#FAF8F5]/10 transition-colors text-sm font-medium whitespace-nowrap"
              >
                <Instagram className="w-4 h-4" />
                <span>{STORE_INFO.instagramHandle}</span>
              </a>
            </div>
          </div>

          {/* Schedules + Smart FAQ Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-12">
            {/* Schedules & Pickup */}
            <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#231712]/10 rounded-xl p-6 space-y-5">
              <div>
                <p className="text-xs font-semibold text-[#B4690E]">
                  Atendimento e retirada
                </p>
                <h3 className="font-display text-xl font-semibold text-[#231712] mt-0.5">
                  Horários da semana
                </h3>
              </div>

              <div className="divide-y divide-[#231712]/8 text-sm">
                {[1, 2, 3, 4, 5, 6, 0].map((dayIdx) => {
                  const rule = schedules[dayIdx];
                  return (
                    <div
                      key={dayIdx}
                      className="py-2 flex items-center justify-between gap-4"
                    >
                      <span className="font-medium text-[#231712]">
                        {DAY_NAMES[dayIdx]}
                      </span>
                      <span className="tabular-nums text-[#68554B]">
                        {rule?.ativo === false
                          ? 'Fechado'
                          : `${(rule?.abre || '08:00').replace(':', 'h')} às ${(rule?.fecha || '17:00').replace(':', 'h')}`}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-[#231712]/10 flex items-start gap-2.5 text-sm">
                <MapPin className="w-4 h-4 text-[#B4690E] mt-0.5 shrink-0" />
                <p className="text-[#68554B] leading-relaxed">
                  <strong className="text-[#231712]">Endereço para retirada:</strong>{' '}
                  {STORE_INFO.pickupAddress}
                </p>
              </div>
            </div>

            {/* Interactive FAQ */}
            <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#231712]/10 rounded-xl p-6 space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#B4690E]">
                  Tire suas dúvidas na hora
                </p>
                <h3 className="font-display text-xl font-semibold text-[#231712] mt-0.5">
                  Perguntas frequentes
                </h3>
              </div>

              <div className="divide-y divide-[#231712]/10">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.pergunta} className="py-3">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="w-full flex items-center justify-between gap-4 text-left text-sm font-semibold text-[#231712] hover:text-[#B4690E] transition-colors cursor-pointer py-1"
                      >
                        <span>{item.pergunta}</span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-[#B4690E]' : 'text-[#68554B]'
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="text-sm text-[#68554B] mt-2 leading-relaxed pr-6">
                          {item.resposta}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="border-t border-[#231712]/10 bg-[#FAF8F5]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#68554B]">
          <p>
            Josi Doces Gourmet · {STORE_INFO.city} · WhatsApp{' '}
            {STORE_INFO.whatsappFormatted}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href={STORE_INFO.siteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#231712] transition-colors"
            >
              https://josigourmet.github.io
            </a>
            <a
              href={STORE_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#231712] transition-colors"
            >
              Instagram {STORE_INFO.instagramHandle}
            </a>
            <a
              href={`https://wa.me/${STORE_INFO.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#231712] transition-colors"
            >
              WhatsApp direto
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
