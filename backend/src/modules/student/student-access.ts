import { randomInt } from 'node:crypto';

/** Normaliza telefone brasileiro para só dígitos, sem o 55 do país: "(11) 99999-0000" → "11999990000". */
export function phoneKey(value: string | null | undefined) {
  let digits = String(value ?? '').replace(/\D/g, '');
  if (digits.startsWith('55') && digits.length >= 12) digits = digits.slice(2);
  if (digits.startsWith('0') && digits.length >= 11) digits = digits.slice(1);
  return digits.length >= 10 && digits.length <= 11 ? digits : null;
}

// Sem caracteres que se confundem (0/O, 1/I/L) para ditar a senha por mensagem.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function temporaryPassword() {
  const pick = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
  return `${pick()}-${pick()}`;
}
