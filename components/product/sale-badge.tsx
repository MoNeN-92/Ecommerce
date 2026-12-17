export function SaleBadge({
  price,
  compareAtPrice,
  className = ""
}: {
  price: number;
  compareAtPrice?: number | null;
  className?: string;
}) {
  if (!compareAtPrice || compareAtPrice <= price) {
    return null;
  }

  const percent = Math.round(((compareAtPrice - price) / compareAtPrice) * 100);

  if (percent <= 0) {
    return null;
  }

  return (
    <div className={`absolute left-2.5 top-2.5 z-10 rounded-md bg-red-600 px-2 py-1 text-xs font-bold text-white ${className}`}>
      -{percent}%
    </div>
  );
}
