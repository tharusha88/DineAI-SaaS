/**
 * Dynamic LANKAQR Generator Utility (EMVCo Sri Lanka Standard Specification)
 * 
 * Generates valid EMVCo dynamic QR code payload strings compatible with Sri Lanka's LANKAQR 
 * ecosystem (e.g. Genie, Dialog Touch, Commercial Bank QR, HNB SOLO, PayHere LANKAQR).
 */

/**
 * Calculates CRC-16 CCITT (Polynomial 0x1021, Initial value 0xFFFF)
 */
export function calculateCRC16(str: string): string {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    crc ^= code << 8;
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

/**
 * Format helper for TLV (Tag-Length-Value) EMVCo data objects
 */
function formatTLV(tag: string, value: string): string {
  const len = value.length.toString().padStart(2, '0');
  return `${tag}${len}${value}`;
}

export interface LankaQRParams {
  amount: number;
  orderId: string;
  merchantName?: string;
  merchantCity?: string;
  merchantId?: string;
}

/**
 * Builds a dynamic EMVCo compliant LANKAQR payload string.
 */
export function generateLankaQRPayload({
  amount,
  orderId,
  merchantName = 'DineAI Restaurant',
  merchantCity = 'Colombo',
  merchantId = '1235647',
}: LankaQRParams): string {
  const formattedAmount = amount.toFixed(2);

  // Payload format indicator (00 = 01)
  let payload = formatTLV('00', '01');

  // Point of Initiation Method (01 = 12 Dynamic)
  payload += formatTLV('01', '12');

  // Merchant Account Info (Sub-tag 15 for Sri Lanka National QR / PayHere acquirer)
  const acquirerSubTag = formatTLV('00', 'lk.payhere.lankaqr') + formatTLV('01', merchantId);
  payload += formatTLV('15', acquirerSubTag);

  // Merchant Category Code (52 = 5812 for Restaurants)
  payload += formatTLV('52', '5812');

  // Transaction Currency (53 = 144 for LKR Sri Lankan Rupee)
  payload += formatTLV('53', '144');

  // Transaction Amount (54)
  payload += formatTLV('54', formattedAmount);

  // Country Code (58 = LK)
  payload += formatTLV('58', 'LK');

  // Merchant Name (59)
  payload += formatTLV('59', merchantName);

  // Merchant City (60)
  payload += formatTLV('60', merchantCity);

  // Additional Data Field (62: 05 Reference ID)
  const additionalData = formatTLV('05', orderId.slice(0, 25));
  payload += formatTLV('62', additionalData);

  // Add CRC tag header (6304) before calculating checksum
  payload += '6304';

  // Compute CRC16 and append final 4-character hex string
  const crc = calculateCRC16(payload);
  return `${payload}${crc}`;
}
