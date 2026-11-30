export const account = '231128618/0300';
const bban = '03000000000231128618';
const checksum = String(BigInt(98) - BigInt(bban + '123500') % BigInt(97)).padStart(2, '0');
export const iban = 'CZ' + checksum + bban;
export function paymentPayload(total: number, vs: string) {
  if (!Number.isFinite(total) || total <= 0 || total > 10000000 || !/^[0-9]{1,10}$/.test(vs)) throw Error('Neplatné platební údaje');
  return `SPD*1.0*ACC:${iban}*AM:${total.toFixed(2)}*CC:CZK*X-VS:${vs}*MSG:CCL BUTIK ${vs}`;
}
