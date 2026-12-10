import QRCode from 'qrcode';

export interface VietQRParams {
  bankBin: string;
  accountNumber: string;
  amountVnd: number;
  description: string;
}

export interface QRMatrixResult {
  payload: string;
  size: number;
  modules: number[];
}

function formatTlv(id: string, value: string): string {
  const len = value.length.toString().padStart(2, '0');
  return `${id}${len}${value}`;
}

/**
 * CRC-16/CCITT-FALSE (polynomial 0x1021, initial value 0xFFFF)
 * Required by EMVCo Merchant-Presented Mode & NAPAS VietQR 247 specification.
 */
function crc16CcittFalse(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function sanitizeAscii(text: string, maxLen: number): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9\s\-_]/g, '')
    .trim()
    .slice(0, maxLen);
}

/**
 * Builds an authentic EMVCo / NAPAS IBFT 247 VietQR dynamic payment string.
 */
export function buildVietQRPayload(params: VietQRParams): string {
  const cleanBin = params.bankBin.replace(/\D/g, '').slice(0, 8);
  const cleanAcc = params.accountNumber.replace(/[^a-zA-Z0-9]/g, '').slice(0, 24);
  const cleanAmount = Math.max(1000, Math.round(params.amountVnd)).toString();
  const cleanDesc = sanitizeAscii(params.description, 50) || 'SOI ATELIER';

  const beneficiary = formatTlv('00', cleanBin) + formatTlv('01', cleanAcc);
  const merchantAccountInfo =
    formatTlv('00', 'A000000727') +
    formatTlv('01', beneficiary) +
    formatTlv('02', 'QRIBFTTA');

  const additionalData = formatTlv('08', cleanDesc);

  const rawWithoutCrc =
    formatTlv('00', '01') +
    formatTlv('01', '12') +
    formatTlv('38', merchantAccountInfo) +
    formatTlv('53', '704') +
    formatTlv('54', cleanAmount) +
    formatTlv('58', 'VN') +
    formatTlv('62', additionalData) +
    '6304';

  const crc = crc16CcittFalse(rawWithoutCrc);
  return `${rawWithoutCrc}${crc}`;
}

export function generateQRMatrix(payload: string): QRMatrixResult {
  const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' });
  const size = qr.modules.size;
  const modules: number[] = [];
  for (let i = 0; i < qr.modules.data.length; i++) {
    modules.push(qr.modules.data[i] ? 1 : 0);
  }
  return { payload, size, modules };
}

export const SUPPORTED_VN_BANKS: Record<string, { name: string; shortName: string }> = {
  '970436': { name: 'Ngân hàng TMCP Ngoại thương Việt Nam', shortName: 'Vietcombank' },
  '970407': { name: 'Ngân hàng TMCP Kỹ thương Việt Nam', shortName: 'Techcombank' },
  '970422': { name: 'Ngân hàng TMCP Quân đội', shortName: 'MB Bank' },
  '970415': { name: 'Ngân hàng TMCP Công thương Việt Nam', shortName: 'VietinBank' },
  '970418': { name: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam', shortName: 'BIDV' },
  '970416': { name: 'Ngân hàng TMCP Á Châu', shortName: 'ACB' },
  '970432': { name: 'Ngân hàng TMCP Việt Nam Thịnh Vượng', shortName: 'VPBank' },
  '970423': { name: 'Ngân hàng TMCP Tiên Phong', shortName: 'TPBank' },
};
