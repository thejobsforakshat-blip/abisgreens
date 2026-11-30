"use client";

import ClickSpark from "../reactbits/ClickSpark";
import Counter from "../reactbits/Counter";

// Leaf greens plus a touch of turmeric, so the burst reads as herbs and spice rather than confetti.
const SPARKS = ["#64bc1f", "#b1e28c", "#3d7a16", "#f2c14e"];

function Spark({ big, children }: { big?: boolean; children: React.ReactNode }) {
  return (
    <ClickSpark sparkColor={SPARKS} shape="dot" ring sparkCount={big ? 12 : 9} sparkSize={big ? 7 : 5} sparkRadius={big ? 46 : 30} duration={560} className="h-auto! w-auto!">
      {children}
    </ClickSpark>
  );
}

const minus = "grid h-9 w-9 shrink-0 place-items-center rounded-full text-lg font-semibold transition-colors";

type Props = {
  name: string;
  quantity: number;
  onAdd: (from: HTMLElement) => void;
  onRemove: () => void;
};

// Used on each menu row: a round "+" that turns into a stepper once the dish is in the order.
export function RowAdd({ name, quantity, onAdd, onRemove }: Props) {
  if (!quantity) {
    return (
      <Spark>
        <button
          type="button"
          aria-label={`Add ${name} to your order`}
          onClick={(event) => onAdd(event.currentTarget)}
          className="grid h-11 w-11 place-items-center rounded-full bg-foreground text-xl font-semibold text-background transition-transform hover:scale-105 hover:bg-brand-deep active:scale-95"
        >
          +
        </button>
      </Spark>
    );
  }
  return (
    <div className="flex h-11 animate-[pop_0.35s_ease-out_both] items-center gap-0.5 rounded-full bg-foreground p-1 text-background">
      <button type="button" aria-label={`Remove one ${name}`} onClick={onRemove} className={`${minus} hover:bg-white/15`}>
        −
      </button>
      <span className="w-5 text-center" aria-live="polite">
        <Counter value={quantity} fontSize={15} fontWeight={700} />
      </span>
      <Spark>
        <button type="button" aria-label={`Add one more ${name}`} onClick={(event) => onAdd(event.currentTarget)} className={`${minus} bg-brand text-foreground hover:bg-brand-light`}>
          +
        </button>
      </Spark>
    </div>
  );
}

// Used beside the platter: the main button, with the quantity shown next to it once added.
export function FeatureAdd({ name, quantity, price, onAdd, onRemove }: Props & { price: number }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 xl:justify-start">
      <Spark big>
        <button
          type="button"
          onClick={(event) => onAdd(event.currentTarget)}
          className="bg-leaf-button flex min-h-12 items-center gap-3 rounded-full py-2 pr-2 pl-6 text-sm font-semibold shadow-lg transition-transform active:scale-95"
        >
          {quantity ? "Add one more" : "Add to order"}
          <span className="rounded-full bg-white/70 px-3 py-1.5 font-display text-base">₹{price}</span>
        </button>
      </Spark>
      {quantity > 0 && (
        <div className="flex min-h-12 animate-[pop_0.35s_ease-out_both] items-center gap-1 rounded-full bg-white py-1 pr-4 pl-1 shadow-md">
          <button type="button" aria-label={`Remove one ${name}`} onClick={onRemove} className={`${minus} hover:bg-surface`}>
            −
          </button>
          <span aria-live="polite" className="flex items-center gap-1">
            <Counter value={quantity} fontSize={18} fontWeight={700} className="text-brand-deep" />
            <span className="text-xs font-medium text-muted">in your order</span>
          </span>
        </div>
      )}
    </div>
  );
}
