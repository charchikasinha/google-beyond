import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Coffee, Leaf, Minus, Plus, ShoppingBag, Sparkles, X } from 'lucide-react';
import { CAFE_MENU_DATA, CafeItem } from './catalogData';

interface CafeModalProps {
  onClose: () => void;
}

interface CartEntry {
  key: string;
  item: CafeItem;
  size?: '12 oz' | '16 oz';
  milk?: 'Oat' | 'Whole' | 'Almond' | 'None';
  qty: number;
  unitPrice: number;
}

const CATEGORIES: Array<'All' | CafeItem['category']> = [
  'All',
  'Coffee & Drinks',
  'Breakfast & All-Day',
  'Salads & Bowls',
  'Sandwiches & Bites',
  'Pastries',
];

const PREP_STEPS = [
  'Order received at marble counter',
  'Grinding local beans & steaming milk',
  'Plating zero-waste reusable dishware',
  'Ready for pickup at Café @ Mountain View!',
];

export const CafeModal: React.FC<CafeModalProps> = ({ onClose }) => {
  const [activeCategory, setActiveCategory] = useState<'All' | CafeItem['category']>('All');
  const [selectedMilk, setSelectedMilk] = useState<'Oat' | 'Whole' | 'Almond' | 'None'>('Oat');
  const [selectedSize, setSelectedSize] = useState<'12 oz' | '16 oz'>('12 oz');
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [orderStage, setOrderStage] = useState<number | null>(null);
  const [orderNumber, setOrderNumber] = useState<number>(402);

  const filteredItems = useMemo(() => {
    if (activeCategory === 'All') return CAFE_MENU_DATA;
    return CAFE_MENU_DATA.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  useEffect(() => {
    if (orderStage === null || orderStage >= PREP_STEPS.length - 1) return;
    const timer = window.setTimeout(() => {
      setOrderStage((prev) => (prev === null ? null : Math.min(PREP_STEPS.length - 1, prev + 1)));
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [orderStage]);

  const addToCart = (item: CafeItem) => {
    const size = item.customizable ? selectedSize : undefined;
    const milk = item.customizable && item.id !== 'lavender-lemonade' ? selectedMilk : undefined;
    const upcharge = size === '16 oz' ? 0.75 : 0;
    const unitPrice = item.price + upcharge;
    const key = `${item.id}-${size ?? ''}-${milk ?? ''}`;

    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) => (c.key === key ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { key, item, size, milk, qty: 1, unitPrice }];
    });
  };

  const updateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const subtotal = cart.reduce((sum, c) => sum + c.unitPrice * c.qty, 0);

  const handlePlaceOrder = () => {
    if (cart.length === 0) return;
    setOrderNumber((n) => n + 1);
    setOrderStage(0);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-shell" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                background: '#fef7e0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Coffee size={19} color="#b06000" />
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>
                Café @ Mountain View
              </div>
              <div style={{ fontSize: 12, color: '#5f6368' }}>
                Google’s First Public Café · Zero-Waste Kitchen · Local Bay Area Purveyors
              </div>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Category Filter + Drink Customizer Bar */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              marginBottom: 14,
            }}
          >
            <div className="tab-strip">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`tab-chip ${activeCategory === cat ? 'active' : ''}`}
                  onClick={() => setActiveCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 12,
                background: '#f8f9fa',
                padding: '6px 10px',
                borderRadius: 999,
                border: '1px solid rgba(15,23,42,0.08)',
              }}
            >
              <span style={{ color: '#5f6368', fontWeight: 600 }}>Drink Prefs:</span>
              {(['12 oz', '16 oz'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  style={{
                    border: 'none',
                    borderRadius: 999,
                    padding: '3px 8px',
                    fontSize: 11.5,
                    cursor: 'pointer',
                    background: selectedSize === sz ? '#1a73e8' : 'transparent',
                    color: selectedSize === sz ? '#fff' : '#3c4043',
                    fontWeight: 600,
                  }}
                >
                  {sz}
                </button>
              ))}
              <span style={{ color: '#dadce0' }}>|</span>
              {(['Oat', 'Whole', 'Almond'] as const).map((mk) => (
                <button
                  key={mk}
                  type="button"
                  onClick={() => setSelectedMilk(mk)}
                  style={{
                    border: 'none',
                    borderRadius: 999,
                    padding: '3px 8px',
                    fontSize: 11.5,
                    cursor: 'pointer',
                    background: selectedMilk === mk ? '#34a853' : 'transparent',
                    color: selectedMilk === mk ? '#fff' : '#3c4043',
                    fontWeight: 600,
                  }}
                >
                  {mk}
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1.55fr) minmax(260px, 0.95fr)',
              gap: 18,
              alignItems: 'start',
            }}
          >
            {/* Menu Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
                gap: 12,
              }}
            >
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  style={{
                    border: '1px solid rgba(15,23,42,0.08)',
                    borderRadius: 16,
                    padding: 14,
                    background: '#ffffff',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                        marginBottom: 4,
                      }}
                    >
                      <span style={{ fontSize: 11, fontWeight: 600, color: '#5f6368' }}>
                        {item.category}
                      </span>
                      {item.tag && <span className="badge badge-green">{item.tag}</span>}
                    </div>
                    <div style={{ fontWeight: 600, fontSize: 14, color: '#202124' }}>
                      {item.name}
                    </div>
                    <p style={{ fontSize: 12, color: '#5f6368', marginTop: 4, lineHeight: 1.45 }}>
                      {item.description}
                    </p>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginTop: 4,
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: 14 }}>
                      ${item.price.toFixed(2)}
                    </span>
                    <button
                      type="button"
                      className="hud-btn"
                      style={{ padding: '5px 11px', fontSize: 12 }}
                      onClick={() => addToCart(item)}
                    >
                      <Plus size={13} /> Add
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Right: Order Cart & Live Barista Prep Tracker */}
            <div
              style={{
                border: '1px solid rgba(15,23,42,0.09)',
                borderRadius: 18,
                padding: 16,
                background: '#f8f9fa',
                position: 'sticky',
                top: 0,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 14.5 }}>
                  <ShoppingBag size={16} color="#1a73e8" />
                  Your Café Order
                </div>
                <span className="badge badge-neutral">Simulated</span>
              </div>

              {orderStage !== null ? (
                <div
                  style={{
                    background: '#ffffff',
                    borderRadius: 14,
                    padding: 14,
                    border: '1px solid rgba(52, 168, 83, 0.25)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <span style={{ fontWeight: 700, fontSize: 14 }}>Order #{orderNumber}</span>
                    <span className="badge badge-green">
                      <Sparkles size={11} />
                      {orderStage === PREP_STEPS.length - 1 ? 'Ready!' : 'Preparing'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                    {PREP_STEPS.map((step, idx) => {
                      const done = idx <= orderStage;
                      return (
                        <div
                          key={step}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            fontSize: 12.5,
                            color: done ? '#137333' : '#9aa0a6',
                            fontWeight: idx === orderStage ? 600 : 400,
                          }}
                        >
                          <CheckCircle2
                            size={15}
                            color={done ? '#34a853' : '#dadce0'}
                          />
                          <span>{step}</span>
                        </div>
                      );
                    })}
                  </div>
                  {orderStage === PREP_STEPS.length - 1 && (
                    <button
                      type="button"
                      className="hud-btn primary"
                      style={{ width: '100%', marginTop: 14 }}
                      onClick={() => {
                        setOrderStage(null);
                        setCart([]);
                      }}
                    >
                      Start New Order
                    </button>
                  )}
                </div>
              ) : cart.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 10px', color: '#5f6368', fontSize: 13 }}>
                  Tap <strong>+ Add</strong> on any California fare or espresso drink to build your order.
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 240, overflowY: 'auto' }}>
                    {cart.map((entry) => (
                      <div
                        key={entry.key}
                        style={{
                          background: '#ffffff',
                          padding: 10,
                          borderRadius: 12,
                          border: '1px solid rgba(15,23,42,0.06)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{entry.item.name}</div>
                          {(entry.size || entry.milk) && (
                            <div style={{ fontSize: 11, color: '#5f6368' }}>
                              {[entry.size, entry.milk ? `${entry.milk} milk` : null]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          )}
                          <div style={{ fontSize: 12, fontWeight: 600, color: '#1a73e8', marginTop: 2 }}>
                            ${(entry.unitPrice * entry.qty).toFixed(2)}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <button
                            type="button"
                            className="modal-close-btn"
                            style={{ width: 26, height: 26 }}
                            onClick={() => updateQty(entry.key, -1)}
                          >
                            <Minus size={13} />
                          </button>
                          <span style={{ fontSize: 13, fontWeight: 600, minWidth: 16, textAlign: 'center' }}>
                            {entry.qty}
                          </span>
                          <button
                            type="button"
                            className="modal-close-btn"
                            style={{ width: 26, height: 26 }}
                            onClick={() => updateQty(entry.key, 1)}
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: 14,
                      paddingTop: 12,
                      borderTop: '1px solid rgba(15,23,42,0.08)',
                      fontWeight: 700,
                      fontSize: 15,
                    }}
                  >
                    <span>Total</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>

                  <button
                    type="button"
                    className="hud-btn primary"
                    style={{ width: '100%', marginTop: 12, padding: '10px 14px' }}
                    onClick={handlePlaceOrder}
                  >
                    Place Simulated Order
                  </button>
                </>
              )}

              <div
                style={{
                  marginTop: 14,
                  padding: 10,
                  borderRadius: 12,
                  background: '#e6f4ea',
                  color: '#137333',
                  fontSize: 11.5,
                  display: 'flex',
                  gap: 8,
                  alignItems: 'flex-start',
                }}
              >
                <Leaf size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>
                  Served on reusable dishware & compostables, sourced from Acme Bread and local
                  California growers.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
