import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { formatMoney, SHIPPING_ZONES } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { PaymentGateway, PaymentPlan, ShippingZoneId } from '../types/josy';

export function CheckoutPage() {
  const {
    cart,
    currency,
    settings,
    user,
    placeOrder,
    navigateToPath,
  } = useStore();

  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState('+234 ');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [whatsappOptIn, setWhatsappOptIn] = useState(true);
  const [selectedZoneId, setSelectedZoneId] = useState<ShippingZoneId>('DELTA_METRO');
  const [paymentPlan, setPaymentPlan] = useState<PaymentPlan>('FULL_UPFRONT');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user?.displayName && !customerName) setCustomerName(user.displayName);
    if (user?.email && !customerEmail) setCustomerEmail(user.email);
  }, [user, customerName, customerEmail]);

  const rtwItems = useMemo(() => cart.filter((i) => i.selectedMode === 'RTW'), [cart]);
  const bespokeItems = useMemo(() => cart.filter((i) => i.selectedMode === 'BESPOKE'), [cart]);

  const rtwSubtotal = useMemo(
    () => rtwItems.reduce((sum, i) => sum + i.unitPriceNGN * i.quantity, 0),
    [rtwItems]
  );
  const bespokeSubtotal = useMemo(
    () => bespokeItems.reduce((sum, i) => sum + i.unitPriceNGN * i.quantity, 0),
    [bespokeItems]
  );
  const subtotalNGN = rtwSubtotal + bespokeSubtotal;

  const selectedZone =
    SHIPPING_ZONES.find((z) => z.id === selectedZoneId) || SHIPPING_ZONES[0];
  const totalNGN = subtotalNGN + selectedZone.rateNGN;

  const splitAllowed = bespokeItems.length > 0 && settings.splitDepositEnabled;
  const effectivePlan: PaymentPlan = splitAllowed ? paymentPlan : 'FULL_UPFRONT';

  const bespokeDepositNow =
    effectivePlan === 'SPLIT_DEPOSIT_60_40'
      ? Math.round(bespokeSubtotal * 0.6)
      : bespokeSubtotal;
  const amountDueNowNGN = rtwSubtotal + bespokeDepositNow + selectedZone.rateNGN;
  const balanceUponQcNGN = totalNGN - amountDueNowNGN;
  const activeGateway: PaymentGateway = 'Payment Pending (Studio Confirmation)';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setIsSubmitting(true);
    try {
      const addressValue =
        selectedZone.id === 'UGHELLI_PICKUP'
          ? 'In-Store Pickup — Isoko Road Studio, Ughelli, Delta State'
          : deliveryAddress.trim() || selectedZone.coverage;

      const created = await placeOrder({
        customerName: customerName.trim() || user?.displayName || 'Josy Client',
        customerEmail: customerEmail.trim() || user?.email || 'client@josytextile.com',
        customerPhone: customerPhone.trim(),
        whatsappOptIn,
        deliveryAddress: addressValue,
        shippingZone: selectedZone,
        paymentGateway: activeGateway,
        paymentPlan: effectivePlan,
      });

      if (created) {
        navigateToPath('/orders');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
        <ShoppingBag className="w-10 h-10 text-[#A1A1AA] mx-auto stroke-[1.25]" />
        <h1 className="font-editorial text-4xl font-medium text-[#111113]">
          Your Shopping Bag is Empty
        </h1>
        <p className="text-sm text-[#52525B] max-w-md mx-auto">
          Add Ready-to-Wear pieces or custom-tailored garments to your bag before proceeding to checkout.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigateToPath('/shop')}
            className="px-6 py-3 bg-[#111113] text-white text-xs font-medium tracking-wider uppercase hover:bg-[#1B365D] transition-colors cursor-pointer"
          >
            Browse Collection
          </button>
          <button
            type="button"
            onClick={() => navigateToPath('/orders')}
            className="px-6 py-3 border border-[#D4D4D8] text-[#111113] text-xs font-medium tracking-wider uppercase hover:border-[#111113] transition-colors cursor-pointer"
          >
            View My Orders
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E4E0]">
        <div>
          <button
            type="button"
            onClick={() => navigateToPath('/shop')}
            className="inline-flex items-center gap-1.5 text-xs text-[#71717A] hover:text-[#111113] mb-3 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Continue Shopping</span>
          </button>
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-[#111113]">
            Secure Checkout
          </h1>
          <p className="text-sm text-[#52525B] mt-1">
            Confirm shipping details and reserve your order in {currency} with Isoko Road studio confirmation.
          </p>
        </div>
        {user && (
          <p className="text-xs font-mono text-[#1B365D]">
            Signed in as {user.email}
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Shipping & Payment Preferences */}
        <div className="lg:col-span-7 space-y-8 bg-white border border-[#E4E4E0] p-6 sm:p-8">
          <section className="space-y-3">
            <h2 className="text-xs font-semibold text-[#111113] uppercase tracking-wider">
              1. Client Contact &amp; Milestone Alerts
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                maxLength={120}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Full Name"
                className="border border-[#D4D4D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111113]"
              />
              <input
                type="email"
                required
                maxLength={180}
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="Email Address"
                className="border border-[#D4D4D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111113]"
              />
            </div>
            <input
              type="tel"
              required
              maxLength={40}
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Phone / WhatsApp Number (e.g. +234 703 280 2844)"
              className="w-full border border-[#D4D4D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111113]"
            />
            <label className="flex items-center gap-2 text-xs text-[#52525B] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={whatsappOptIn}
                onChange={(e) => setWhatsappOptIn(e.target.checked)}
                className="accent-[#1B365D]"
              />
              <span>Send order &amp; tailoring milestone updates via WhatsApp and Email</span>
            </label>
          </section>

          <section className="space-y-3 pt-6 border-t border-[#E4E4E0]">
            <h2 className="text-xs font-semibold text-[#111113] uppercase tracking-wider flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#1B365D]" />
              <span>2. Delivery Zone &amp; Address</span>
            </h2>
            <div className="space-y-2">
              {SHIPPING_ZONES.map((zone) => {
                const selected = zone.id === selectedZoneId;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => setSelectedZoneId(zone.id)}
                    className={`w-full text-left p-3.5 border transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#111113] bg-[#FAFAFA]'
                        : 'border-[#E4E4E0] hover:border-[#A1A1AA]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#111113]">{zone.label}</span>
                      <span className="font-mono text-xs font-medium text-[#111113] tabular-nums">
                        {zone.rateNGN === 0 ? 'Complimentary' : formatMoney(zone.rateNGN, currency)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#71717A] mt-0.5">
                      {zone.coverage} · {zone.carrier} · {zone.eta}
                    </p>
                  </button>
                );
              })}
            </div>
            {selectedZone.id !== 'UGHELLI_PICKUP' && (
              <textarea
                rows={2}
                required
                maxLength={300}
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Street address, city, state/country, and landmark"
                className="w-full border border-[#D4D4D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111113]"
              />
            )}
          </section>

          {splitAllowed && (
            <section className="space-y-3 pt-6 border-t border-[#E4E4E0]">
              <h2 className="text-xs font-semibold text-[#111113] uppercase tracking-wider flex items-center gap-2">
                <Scissors className="w-4 h-4 text-[#B48436]" />
                <span>3. Custom Tailoring Payment Structure</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentPlan('FULL_UPFRONT')}
                  className={`p-3.5 text-left border transition-colors cursor-pointer ${
                    effectivePlan === 'FULL_UPFRONT'
                      ? 'border-[#111113] bg-[#FAFAFA]'
                      : 'border-[#E4E4E0]'
                  }`}
                >
                  <p className="text-xs font-semibold text-[#111113]">Full Payment</p>
                  <p className="text-[11px] text-[#71717A] mt-0.5">
                    100% order confirmation total ({formatMoney(totalNGN, currency)})
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentPlan('SPLIT_DEPOSIT_60_40')}
                  className={`p-3.5 text-left border transition-colors cursor-pointer ${
                    effectivePlan === 'SPLIT_DEPOSIT_60_40'
                      ? 'border-[#1B365D] bg-[#F8FAFC]'
                      : 'border-[#E4E4E0]'
                  }`}
                >
                  <p className="text-xs font-semibold text-[#1B365D]">60% Deposit / 40% Upon QC</p>
                  <p className="text-[11px] text-[#71717A] mt-0.5">
                    Pay 60% for custom pieces now; settle 40% before dispatch.
                  </p>
                </button>
              </div>
            </section>
          )}

          <section className="p-4 bg-[#F8FAFC] border border-[#E4E4E0] space-y-2">
            <p className="text-xs font-semibold text-[#1B365D] flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              <span>Payment Option: Pending Studio Confirmation</span>
            </p>
            <p className="text-xs text-[#52525B] leading-relaxed">
              Online card checkout is currently paused while payment gateways are pending activation. Submitting your order reserves your garments immediately; our Isoko Road studio (07032802844 · josephwingie@gmail.com) will confirm payment and dispatch details with you directly.
            </p>
          </section>
        </div>

        {/* Right: Sticky Order Summary */}
        <aside className="lg:col-span-5 bg-white border border-[#E4E4E0] p-6 sm:p-8 space-y-6 lg:sticky lg:top-28">
          <h2 className="font-editorial text-2xl font-medium text-[#111113]">
            Order Summary ({cart.reduce((s, i) => s + i.quantity, 0)})
          </h2>

          <div className="divide-y divide-[#F4F4F5] max-h-72 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div key={item.id} className="py-3 flex gap-3 text-xs">
                <img
                  src={item.image}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-14 h-16 object-cover bg-[#F2F2F0] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-[#111113] truncate">{item.name}</p>
                  <p className="text-[#71717A] mt-0.5">
                    {item.selectedMode === 'BESPOKE'
                      ? `Custom Tailored · ${item.swatch.name}`
                      : `RTW Size ${item.size} · ${item.swatch.name}`}{' '}
                    · Qty {item.quantity}
                  </p>
                  <p className="font-mono text-[#111113] tabular-nums mt-1">
                    {formatMoney(item.unitPriceNGN * item.quantity, currency)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-4 border-t border-[#E4E4E0] text-xs">
            <div className="flex justify-between text-[#52525B]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatMoney(subtotalNGN, currency)}</span>
            </div>
            <div className="flex justify-between text-[#52525B]">
              <span>Shipping ({selectedZone.label})</span>
              <span className="font-mono tabular-nums">
                {selectedZone.rateNGN === 0 ? 'Complimentary' : formatMoney(selectedZone.rateNGN, currency)}
              </span>
            </div>
            <div className="flex justify-between font-semibold text-sm text-[#111113] pt-2 border-t border-[#E4E4E0]">
              <span>Order Total</span>
              <span className="font-mono tabular-nums">{formatMoney(totalNGN, currency)}</span>
            </div>
            {effectivePlan === 'SPLIT_DEPOSIT_60_40' && balanceUponQcNGN > 0 && (
              <div className="text-[11px] text-[#1B365D] pt-1 space-y-0.5">
                <p>Initial 60% studio deposit reference: {formatMoney(amountDueNowNGN, currency)}</p>
                <p>40% balance upon quality check: {formatMoney(balanceUponQcNGN, currency)}</p>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 bg-[#111113] text-white text-xs font-medium tracking-wider uppercase hover:bg-[#1B365D] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? 'Submitting Order...' : 'Confirm & Reserve Order'}
          </button>

          <p className="text-[11px] text-[#71717A] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1B365D]" />
            <span>Protected checkout · Official order receipt generated upon confirmation</span>
          </p>
        </aside>
      </form>
    </div>
  );
}
