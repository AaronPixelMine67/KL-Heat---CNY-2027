import { Gift, Heart, Shield, ShoppingBag, Sparkles, X, Zap } from 'lucide-react';
import type { ActiveShopState } from '../game/types';

interface ShopModalProps {
  shop: ActiveShopState;
  cash: number;
  ownedItems: Record<string, number>;
  onBuy: (itemId: string) => void;
  onClose: () => void;
}

export function ShopModal({ shop, cash, ownedItems, onBuy, onClose }: ShopModalProps) {
  const totalOwned = Object.values(ownedItems).reduce((sum, n) => sum + n, 0);

  return (
    <div
      className="fixed right-4 top-20 z-30 w-[330px] max-w-[calc(100vw-2rem)] border border-amber-400/55 shadow-2xl text-white pointer-events-auto"
      style={{ backgroundColor: 'rgba(18, 11, 13, 0.94)' }}
    >
      {/* Festive Red & Gold Store Header */}
      <div
        className="flex items-start justify-between gap-2 px-4 py-3 border-b border-amber-400/35"
        style={{ background: 'linear-gradient(90deg, rgba(127,29,29,0.95) 0%, rgba(185,28,28,0.85) 100%)' }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-widest uppercase text-amber-300">
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{shop.mallName} · {shop.floorLabel}</span>
          </div>
          <h2 className="font-display text-xl font-bold leading-tight text-white truncate mt-0.5">
            {shop.name}
          </h2>
          <div className="text-[11px] text-amber-100/80 mt-0.5">
            {shop.mallName === 'KL Football Field CNY Bazaar'
              ? '恭喜发财 · CNY 2027 Festival Bazaar'
              : '恭喜发财 · CNY 2027 Festive Counter'}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 text-amber-200 hover:text-white hover:bg-black/25 cursor-pointer shrink-0"
          aria-label="Close shop"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Wallet Balance Strip */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/10 bg-black/30 text-xs">
        <span className="text-slate-300 uppercase tracking-wide font-semibold text-[10px]">Wallet Balance</span>
        <span className="font-mono-num font-bold text-emerald-400 text-sm">
          RM {cash.toLocaleString()}
        </span>
      </div>

      {/* Buyable Items List */}
      <div className="p-3 flex flex-col gap-2 max-h-[52vh] overflow-y-auto">
        {shop.items.map((item) => {
          const canAfford = cash >= item.price;
          const ownedCount = ownedItems[item.id] ?? 0;
          const swatchHex = `#${item.colorHex.toString(16).padStart(6, '0')}`;
          const EffectIcon =
            item.effect === 'heal'
              ? Heart
              : item.effect === 'armor'
                ? Shield
                : item.effect === 'ammo'
                  ? Zap
                  : Gift;
          const effectColor =
            item.effect === 'heal'
              ? 'text-rose-300'
              : item.effect === 'armor'
                ? 'text-sky-300'
                : item.effect === 'ammo'
                  ? 'text-amber-300'
                  : 'text-emerald-300';

          return (
            <div
              key={item.id}
              className="flex items-start gap-2.5 p-2.5 border border-white/10 bg-white/[0.03] hover:border-amber-400/40 transition-colors"
            >
              {/* Product Color Swatch */}
              <div
                className="w-10 h-10 shrink-0 border border-amber-300/60 flex items-center justify-center relative"
                style={{ backgroundColor: swatchHex }}
              >
                <span className="w-full h-1.5 bg-amber-300/90 absolute top-1/2 -translate-y-1/2" />
                <EffectIcon className="w-4 h-4 text-white drop-shadow relative z-10" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white truncate">{item.name}</span>
                  {ownedCount > 0 && (
                    <span className="text-[10px] font-bold text-amber-300 shrink-0">
                      x{ownedCount}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-300/85 leading-snug mt-0.5">
                  {item.description}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className={`flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide ${effectColor}`}>
                    <EffectIcon className="w-3 h-3" />
                    <span>{item.effectLabel}</span>
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuy(item.id)}
                    className={`px-3 py-1 text-[11px] font-bold font-mono-num border transition-colors ${
                      canAfford
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-200 cursor-pointer'
                        : 'bg-white/5 text-slate-500 border-white/10 cursor-not-allowed'
                    }`}
                  >
                    Buy RM {item.price}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Shopping Bag Footer */}
      <div className="flex items-center justify-between px-4 py-2 border-t border-white/10 bg-black/35 text-[11px] text-slate-300">
        <span className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Items in bag: <strong className="text-amber-300">{totalOwned}</strong></span>
        </span>
        <span className="text-[10px] text-slate-400 uppercase tracking-wide">
          Press E or Esc to close
        </span>
      </div>
    </div>
  );
}
