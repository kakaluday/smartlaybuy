import { money, weeklyOptionsFor } from "@/lib/money";
import { getPaymentLinkUrl, WEEKLY_PAY_AMOUNTS } from "@/lib/payment-links";

type Props = {
  priceCents: number;
  productName: string;
  compact?: boolean;
};

export function WeeklyPayButtons({ priceCents, productName, compact }: Props) {
  const options = weeklyOptionsFor(priceCents).filter((o) =>
    WEEKLY_PAY_AMOUNTS.includes((o.weeklyCents / 100) as 20 | 50 | 80),
  );

  if (!options.length) {
    return (
      <p className="text-xs text-[var(--muted)]">
        This item is under $20 total — contact us to arrange payment.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {!compact && <p className="text-sm font-bold">Pay weekly with Airwallex</p>}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const dollars = o.weeklyCents / 100;
          const url = getPaymentLinkUrl(dollars);
          const label = `${money(o.weeklyCents)}/wk`;
          const sub = `${o.weeks} wks`;

          if (!url) {
            return (
              <span
                key={o.weeklyCents}
                title="Payment link not created yet — add Airwallex API keys and run create script"
                className="inline-flex h-10 items-center rounded-full border border-dashed border-[var(--line)] px-3.5 text-xs font-bold uppercase tracking-wide text-[var(--muted)]"
              >
                {label}
              </span>
            );
          }

          return (
            <a
              key={o.weeklyCents}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center justify-center rounded-full bg-[var(--primary)] font-bold uppercase tracking-wide text-white transition hover:bg-[var(--primary-hover)] ${
                compact ? "h-9 px-3 text-[10px]" : "h-11 px-4 text-xs"
              }`}
              title={`Pay ${label} toward ${productName}. Put product name in the reference field.`}
            >
              Pay {label}
              {!compact && <span className="ml-1.5 font-semibold normal-case opacity-90">· {sub}</span>}
            </a>
          );
        })}
      </div>
      {!compact && (
        <p className="text-xs text-[var(--muted)]">
          Opens Airwallex secure checkout. Enter this product in the reference field:{" "}
          <strong className="text-[var(--ink)]">{productName}</strong>
        </p>
      )}
    </div>
  );
}
