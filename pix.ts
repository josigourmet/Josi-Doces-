import { DaySchedule } from '../types/store';

export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function maskPhoneBR(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 7) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function isValidMobileBR(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  return (
    (digits.length === 11 && digits[2] === '9') ||
    (digits.length === 9 && digits[0] === '9')
  );
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isScheduleValid(
  dateStr: string,
  timeStr: string,
  schedules: DaySchedule[]
): { valid: boolean; reason?: string } {
  if (!dateStr || !timeStr) {
    return { valid: false, reason: 'Informe data e horário.' };
  }
  const selectedDate = new Date(`${dateStr}T${timeStr}:00`);
  const now = new Date();
  if (Number.isNaN(selectedDate.getTime())) {
    return { valid: false, reason: 'Data ou horário inválido.' };
  }
  if (selectedDate <= now) {
    return {
      valid: false,
      reason: 'Escolha uma data e horário futuros.',
    };
  }
  const twoHoursMs = 2 * 60 * 60 * 1000;
  if (selectedDate.getTime() - now.getTime() < twoHoursMs) {
    return {
      valid: false,
      reason: 'O tempo de preparo é de no mínimo 2 horas de antecedência.',
    };
  }
  const dayIndex = new Date(`${dateStr}T00:00:00`).getDay();
  const dayRule = schedules[dayIndex];
  if (!dayRule || !dayRule.ativo) {
    return { valid: false, reason: 'Não há atendimento neste dia da semana.' };
  }
  if (timeStr < dayRule.abre || timeStr >= dayRule.fecha) {
    return {
      valid: false,
      reason: `Atendimento neste dia é das ${dayRule.abre.replace(':', 'h')} às ${dayRule.fecha.replace(':', 'h')}.`,
    };
  }
  return { valid: true };
}

function formatEMVField(id: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

function crc16CCITT(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function generatePixPayload(params: {
  pixKey: string;
  receiverName: string;
  receiverCity: string;
  amount: number;
  txid?: string;
}): string {
  const cleanKey = params.pixKey.replace(/\D/g, '') || params.pixKey.trim();
  const name = params.receiverName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .slice(0, 25);
  const city = params.receiverCity
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .slice(0, 15);
  const amountStr = params.amount.toFixed(2);
  const txid = (params.txid || 'JOSIDOCES').slice(0, 25);

  const merchantAccount =
    formatEMVField('00', 'br.gov.bcb.pix') + formatEMVField('01', cleanKey);

  const payloadWithoutCRC =
    formatEMVField('00', '01') +
    formatEMVField('26', merchantAccount) +
    formatEMVField('52', '0000') +
    formatEMVField('53', '986') +
    formatEMVField('54', amountStr) +
    formatEMVField('58', 'BR') +
    formatEMVField('59', name) +
    formatEMVField('60', city) +
    formatEMVField('62', formatEMVField('05', txid)) +
    '6304';

  const crc = crc16CCITT(payloadWithoutCRC);
  return `${payloadWithoutCRC}${crc}`;
}
