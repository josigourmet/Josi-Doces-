import { Clock, MapPin, MessageCircle, X } from 'lucide-react';
import { DAY_NAMES, STORE_INFO } from '../data/storeDefaults';
import { DaySchedule } from '../types/store';

interface ScheduleModalProps {
  open: boolean;
  onClose: () => void;
  schedules: DaySchedule[];
}

export function ScheduleModal({
  open,
  onClose,
  schedules,
}: ScheduleModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A100C]/65 backdrop-blur-xs p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="schedule-modal-title"
        className="bg-[#FAF8F5] w-full max-w-md rounded-2xl border border-[#231712]/10 shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 bg-[#FFFFFF] border-b border-[#231712]/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#B4690E]" />
            <h3
              id="schedule-modal-title"
              className="font-display text-lg font-semibold text-[#231712]"
            >
              Horários e Entrega
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar horários"
            className="p-1.5 rounded-lg text-[#68554B] hover:text-[#231712] hover:bg-[#F3EDE6] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-[#68554B]">
            Agende seu pedido com pelo menos 2 horas de antecedência para preparo
            fresco e embalagem.
          </p>

          <div className="bg-[#FFFFFF] border border-[#231712]/10 rounded-xl divide-y divide-[#231712]/8 px-4 text-sm">
            {[1, 2, 3, 4, 5, 6, 0].map((idx) => {
              const rule = schedules[idx];
              return (
                <div
                  key={idx}
                  className="py-2.5 flex items-center justify-between gap-4"
                >
                  <span className="font-medium text-[#231712]">
                    {DAY_NAMES[idx]}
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

          <div className="flex items-start gap-2 text-xs text-[#68554B]">
            <MapPin className="w-4 h-4 text-[#B4690E] shrink-0 mt-0.5" />
            <span>Retirada em: {STORE_INFO.pickupAddress}</span>
          </div>

          <div className="flex gap-2.5 pt-2">
            <a
              href={`https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent('Olá Josi! Tenho uma dúvida sobre agendamentos.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#231712]/20 text-[#231712] hover:bg-[#F3EDE6] text-xs font-semibold"
            >
              <MessageCircle className="w-4 h-4 text-[#1F6A3B]" />
              <span>Dúvidas no WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-lg bg-[#231712] text-[#FAF8F5] hover:bg-[#3A2720] text-xs font-semibold cursor-pointer"
            >
              Fazer pedido
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
