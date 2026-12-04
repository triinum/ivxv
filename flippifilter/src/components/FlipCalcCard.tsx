"use client";

import type { UnderwriteResult } from "@/lib/underwrite";

function fmt(n?: number, digits = 0) {
  if (n == null || !Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("et-EE", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: digits,
  }).format(n);
}

type Props = {
  underwrite: UnderwriteResult;
};

export function FlipCalcCard({ underwrite }: Props) {
  const b = underwrite.flipBase;
  if (!b) return null;

  return (
    <section className="flip-card" aria-label="Flip Calc base case">
      <header className="flip-card-head">
        <div>
          <p className="eyebrow">Base case</p>
          <h3>Flip Calc</h3>
        </div>
        <div className="flip-highlights">
          <div>
            <span>Total profit</span>
            <strong className="good">{fmt(b.profit, 2)}</strong>
          </div>
          <div>
            <span>MAO</span>
            <strong className="good">{fmt(b.moa)}</strong>
          </div>
        </div>
      </header>

      <div className="flip-grid">
        <div>
          <p className="flip-section">Costs</p>
          <ul>
            <li>
              <span>Purchase price</span>
              <span className="neg">−{fmt(b.purchase, 2)}</span>
            </li>
            <li>
              <span>Rehab</span>
              <span className="neg">−{fmt(b.rehab, 2)}</span>
            </li>
            <li>
              <span>Holding costs &amp; fees</span>
              <span className="neg">−{fmt(b.holdingCostsAndFees, 2)}</span>
            </li>
            <li className="total">
              <span>Total costs</span>
              <span className="neg">−{fmt(b.totalCosts, 2)}</span>
            </li>
          </ul>
        </div>

        <div>
          <p className="flip-section">ARV &amp; sale</p>
          <ul>
            <li>
              <span>Expected ARV</span>
              <span>{fmt(b.arv, 2)}</span>
            </li>
            <li>
              <span>Gross profit</span>
              <span>{fmt(b.grossProfit, 2)}</span>
            </li>
            <li>
              <span>Selling commission</span>
              <span className="neg">−{fmt(b.sellingCommissionAmount, 2)}</span>
            </li>
            <li>
              <span>Closing + staging</span>
              <span className="neg">−{fmt(b.sellingClosingAndStaging, 2)}</span>
            </li>
            <li>
              <span>TRR buffer</span>
              <span className="neg">−{fmt(b.trrBufferAmount, 2)}</span>
            </li>
            <li className="total">
              <span>Total selling costs</span>
              <span className="neg">−{fmt(b.saleCostsTotal, 2)}</span>
            </li>
          </ul>
        </div>
      </div>

      {underwrite.flipBest && (
        <p className="flip-best">
          Best case profit {fmt(underwrite.flipBest.profit, 2)} · holding{" "}
          {b.holdingDays} päeva
        </p>
      )}
    </section>
  );
}
