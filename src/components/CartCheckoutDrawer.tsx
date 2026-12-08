import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  Scissors,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  buildCartInquiryMessage,
  buildWhatsAppUrl,
  copyTextToClipboard,
} from '../lib/concierge';

export function CartCheckoutDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
    cart,
    updateCartQuantity,
    removeFromCart,
    settings,
    user,
    navigateToPath,
    requireCustomerAuth,
    showToast,
  } = useStore();

  const [copiedBag, setCopiedBag] = useState(false);

  const rtwItems = useMemo(() => cart.filter((i) => i.selectedMode === 'RTW'), [cart]);
  const bespokeItems = useMemo(() => cart.filter((i) => i.selectedMode === 'BESPOKE'), [cart]);
  const rtwCount = useMemo(() => rtwItems.reduce((sum, i) => sum + i.quantity, 0), [rtwItems]);
  const bespokeCount = useMemo(
    () => bespokeItems.reduce((sum, i) => sum + i.quantity, 0),
    [bespokeItems]
  );
  const totalCount = rtwCount + bespokeCount;

  if (!isCartOpen) return null;

  const handleProceedToCheckout = () => {
    setIsCartOpen(false);
    if (!user) {
      requireCustomerAuth('/checkout');
      return;
    }
    navigateToPath('/checkout');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex justify-end"
      onClick={() => setIsCartOpen(false)}
    >
      <div
        className="w-full max-w-xl bg-white h-full flex flex-col border-l border-[#E4E4E0] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Drawer Bar */}
        <div className="px-6 py-4 border-b border-[#E4E4E0] flex items-center justify-between bg-white">
          <div>
            <h2 className="font-editorial text-2xl font-medium text-[#111113]">
              Your Shopping Bag
            </h2>
            <p className="text-xs text-[#71717A]">
              Split-fulfillment overview: Ready-to-Wear &amp; Custom Tailoring
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 text-[#52525B] hover:text-[#111113] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-4">
            <ShoppingBag className="w-10 h-10 text-[#A1A1AA] stroke-[1.25]" />
            <h3 className="font-editorial text-2xl text-[#111113]">Your bag is currently empty</h3>
            <p className="text-sm text-[#71717A] max-w-xs">
              Explore our Ready-to-Wear drops for 24–48 hour dispatch or commission a luxury Nigerian garment tailored to your body metrics.
            </p>
            <button
              type="button"
              onClick={() => setIsCartOpen(false)}
              className="mt-2 px-6 py-3 bg-[#111113] text-white text-xs font-medium tracking-wider uppercase hover:bg-[#1B365D] transition-colors cursor-pointer"
            >
              Continue Exploring
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              {/* Group 1: Ready-to-Wear Items */}
              {rtwItems.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-[#E4E4E0]">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#111113]">
                      <Truck className="w-4 h-4 text-[#1B365D]" />
                      <span>Ready-to-Wear Items ({rtwItems.length})</span>
                    </div>
                    <span className="text-[11px] font-mono text-[#71717A]">
                      Immediate Dispatch · 24–48 hrs
                    </span>
                  </div>

                  <div className="space-y-4">
                    {rtwItems.map((item) => (
                      <div key={item.id} className="flex gap-4 pb-4 border-b border-[#F4F4F5]">
                        <img
                          src={item.image}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-20 h-24 object-cover bg-[#F2F2F0] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-[#111113] leading-snug">
                              {item.name}
                            </p>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.id)}
                              aria-label="Remove item"
                              className="text-[#A1A1AA] hover:text-[#991B1B] p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-xs text-[#71717A] mt-1">
                            Size {item.size} · {item.swatch.name} · {item.cutOption}
                          </p>
                          <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center border border-[#D4D4D8]">
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.id, -1)}
                                className="w-7 h-7 flex items-center justify-center text-[#52525B] hover:text-[#111113] cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-8 text-center font-mono text-xs tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.id, 1)}
                                className="w-7 h-7 flex items-center justify-center text-[#52525B] hover:text-[#111113] cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <span className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
                              Ready-to-Wear
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Group 2: Custom-Tailored Items */}
              {bespokeItems.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-[#E4E4E0]">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#1B365D]">
                      <Scissors className="w-4 h-4 text-[#B48436]" />
                      <span>Custom-Tailored Items ({bespokeItems.length})</span>
                    </div>
                    <span className="text-[11px] font-mono text-[#71717A]">
                      Production Queue · {settings.bespokeLeadWindow}
                    </span>
                  </div>

                  <div className="space-y-4">
                    {bespokeItems.map((item) => (
                      <div key={item.id} className="flex gap-4 pb-4 border-b border-[#F4F4F5]">
                        <img
                          src={item.image}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-20 h-24 object-cover bg-[#F2F2F0] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-[#111113] leading-snug">
                              {item.name}
                            </p>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.id)}
                              aria-label="Remove custom-tailored item"
                              className="text-[#A1A1AA] hover:text-[#991B1B] p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-xs text-[#71717A] mt-1">
                            Luxury Fit · {item.swatch.name} · {item.cutOption}
                          </p>
                          {item.bespokeSpec && (
                            <p className="text-[11px] font-mono text-[#1B365D] mt-1.5 tabular-nums">
                              Profile: {item.bespokeSpec.profileName || 'Custom'} · Chest{' '}
                              {item.bespokeSpec.measurementsIn.chestBust}&quot; · Waist{' '}
                              {item.bespokeSpec.measurementsIn.waist}&quot;
                            </p>
                          )}
                          <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center border border-[#D4D4D8]">
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.id, -1)}
                                className="w-7 h-7 flex items-center justify-center text-[#52525B] hover:text-[#111113] cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-8 text-center font-mono text-xs tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.id, 1)}
                                className="w-7 h-7 flex items-center justify-center text-[#52525B] hover:text-[#111113] cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <span className="font-mono text-[11px] uppercase tracking-wider text-[#1B365D]">
                              Custom Tailored
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Cart Footer Summary */}
            <div className="p-6 border-t border-[#E4E4E0] bg-[#FAFAFA] space-y-4">
              <div className="space-y-2 text-sm">
                {rtwCount > 0 && (
                  <div className="flex justify-between text-xs text-[#52525B]">
                    <span>Ready-to-Wear Pieces</span>
                    <span className="font-mono tabular-nums">{rtwCount}</span>
                  </div>
                )}
                {bespokeCount > 0 && (
                  <div className="flex justify-between text-xs text-[#52525B]">
                    <span>Custom-Tailored Pieces</span>
                    <span className="font-mono tabular-nums">{bespokeCount}</span>
                  </div>
                )}
                <div className="flex justify-between font-medium text-[#111113] pt-2 border-t border-[#E4E4E0]">
                  <span>Total Pieces in Bag</span>
                  <span className="font-mono tabular-nums">{totalCount}</span>
                </div>
              </div>

              <p className="text-xs text-[#1B365D]">
                Final order details and studio quotation are confirmed directly by our Isoko Road atelier upon reservation.
              </p>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleProceedToCheckout}
                  className="w-full py-3.5 bg-[#111113] text-white text-xs font-medium tracking-wider uppercase hover:bg-[#1B365D] transition-colors cursor-pointer"
                >
                  {user ? 'Proceed to Studio Reservation' : 'Sign In & Reserve Order'}
                </button>

                <div className="flex items-center gap-2">
                  <a
                    href={buildWhatsAppUrl(buildCartInquiryMessage(cart))}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Chat on WhatsApp 07032802844"
                    className="flex-1 py-3 px-4 bg-[#14532D] text-white text-xs font-semibold tracking-wider uppercase hover:bg-[#166534] transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span className="font-mono tabular-nums">07032802844</span>
                  </a>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyTextToClipboard(buildCartInquiryMessage(cart));
                      if (ok) {
                        setCopiedBag(true);
                        showToast('Bag summary copied — ready to paste into WhatsApp');
                        window.setTimeout(() => setCopiedBag(false), 2200);
                      }
                    }}
                    aria-label="Copy bag summary"
                    title="Copy bag summary"
                    className="w-11 h-11 border border-[#D4D4D8] bg-white text-[#111113] hover:border-[#111113] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    {copiedBag ? (
                      <Check className="w-4 h-4 text-[#14532D]" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
