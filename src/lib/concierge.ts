import { CartItem, Product, SizeCode } from '../types/josy';

export const STUDIO_WHATSAPP_NUMBER = '2347032802844';
export const STUDIO_PHONE_DISPLAY = '07032802844';
export const STUDIO_EMAIL = 'josephwingie@gmail.com';
export const STUDIO_ADDRESS = 'Isoko Road, Ughelli, Delta State, Nigeria';

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${STUDIO_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function buildProductInquiryMessage(params: {
  product: Product;
  mode?: 'RTW' | 'BESPOKE';
  size?: SizeCode;
  swatchName?: string;
  cutOption?: string;
}): string {
  const { product, mode, size, swatchName, cutOption } = params;
  const resolvedMode =
    mode ?? (product.fulfillmentMode === 'BESPOKE_ONLY' ? 'BESPOKE' : 'RTW');
  const lines = [
    'Hello Josy Textile Concierge,',
    '',
    'I would like to request pricing and order details for this outfit:',
    `• Outfit: ${product.name}`,
    `• Code / SKU: ${product.sku}`,
    `• Category: ${product.categoryName}`,
    `• Fit Option: ${
      resolvedMode === 'BESPOKE'
        ? 'Custom Tailored (Made-to-Measure)'
        : `Ready-to-Wear${size ? ` (Size ${size})` : ''}`
    }`,
  ];
  if (swatchName) lines.push(`• Fabric / Swatch: ${swatchName}`);
  if (cutOption) lines.push(`• Cut / Style: ${cutOption}`);
  lines.push('', 'Please share availability, studio quotation, and delivery timeline. Thank you!');
  return lines.join('\n');
}

export function buildCartInquiryMessage(cart: CartItem[]): string {
  const lines = [
    'Hello Josy Textile Concierge,',
    '',
    'I would like to request a studio quotation and confirm my shopping bag:',
    '',
  ];

  cart.forEach((item, idx) => {
    const fitLabel =
      item.selectedMode === 'BESPOKE'
        ? `Custom Tailored${item.bespokeSpec?.profileName ? ` (${item.bespokeSpec.profileName})` : ''}`
        : `Ready-to-Wear · Size ${item.size || 'L'}`;
    lines.push(
      `${idx + 1}. ${item.name} (${item.sku}) × ${item.quantity}`,
      `   ${fitLabel} · ${item.swatch.name} · ${item.cutOption}`
    );
  });

  lines.push(
    '',
    `Total Pieces: ${cart.reduce((sum, i) => sum + i.quantity, 0)}`,
    'Please share the quotation and next steps to confirm this order. Thank you!'
  );
  return lines.join('\n');
}

export function buildWishlistMessage(products: Product[]): string {
  const lines = [
    'Hello Josy Textile Concierge,',
    '',
    'Here is my saved shortlist of looks for my upcoming event:',
    '',
  ];
  products.forEach((p, idx) => {
    lines.push(`${idx + 1}. ${p.name} (${p.sku}) — ${p.categoryName}`);
  });
  lines.push(
    '',
    'Could you share pricing, fabric availability, and tailoring timelines for these pieces? Thank you!'
  );
  return lines.join('\n');
}

export function buildFittingWhatsAppMessage(booking: {
  bookingCode: string;
  mode: 'IN_STUDIO' | 'VIRTUAL_VIDEO';
  date: string;
  timeSlot: string;
  occasion: string;
  clientName: string;
  clientPhone: string;
  cityOrLocation: string;
  notes?: string;
  linkedOutfits?: Array<{ name: string; sku: string }>;
}): string {
  const modeLabel =
    booking.mode === 'IN_STUDIO'
      ? `In-Person Studio Fitting (${STUDIO_ADDRESS})`
      : 'Virtual Video Measurement Session (WhatsApp Video / Zoom)';

  const lines = [
    'Hello Josy Textile Concierge,',
    '',
    `I have booked a fitting appointment (${booking.bookingCode}):`,
    `• Session Type: ${modeLabel}`,
    `• Preferred Date: ${booking.date}`,
    `• Time Window: ${booking.timeSlot} (WAT)`,
    `• Occasion / Line: ${booking.occasion}`,
    `• Client Name: ${booking.clientName}`,
    `• Phone / WhatsApp: ${booking.clientPhone}`,
    `• Location: ${booking.cityOrLocation}`,
  ];

  if (booking.linkedOutfits && booking.linkedOutfits.length > 0) {
    lines.push('', 'Interested Outfits:');
    booking.linkedOutfits.forEach((item, idx) => {
      lines.push(`${idx + 1}. ${item.name} (${item.sku})`);
    });
  }

  if (booking.notes?.trim()) {
    lines.push('', `Notes: ${booking.notes.trim()}`);
  }

  lines.push('', 'Looking forward to confirming this session!');
  return lines.join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
