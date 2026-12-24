export interface Bar { label: string; value: number; sub?: string; color?: string }

/** Bars that grow from the baseline. Scrolls sideways when there are too many to fit. */
export default function BarChart({ bars, color = "#3e7dfc", max, height = 200 }: {
  bars: Bar[]; color?: string; max?: number; height?: number;
}) {
  if (bars.length === 0) return <p className="text-sm text-gray-400 text-center py-10">No data yet</p>;
  const top = Math.max(max ?? 0, ...bars.map((b) => b.value), 1);

  return (
    <div className="overflow-x-auto">
      <ul className="flex gap-2 sm:gap-4">
        {bars.map((b, i) => {
          const fill = b.color ?? color;
          return (
            <li key={i} className="group flex-1 min-w-[36px] sm:min-w-[52px] text-center">
              <div className="flex flex-col justify-end items-center border-b border-gray-200" style={{ height: height + 28 }}>
                <span className="text-sm font-semibold tabular-nums text-gray-800 mb-1.5">{b.value}</span>
                <div
                  className="bar w-full max-w-[72px] rounded-t-lg transition-[filter] duration-200 group-hover:brightness-125"
                  style={{
                    height: Math.max(3, (b.value / top) * height),
                    background: `linear-gradient(${fill}, ${fill}66)`,
                    animationDelay: `${i * 50}ms`,
                  }}
                />
              </div>
              <p className="mt-2 text-xs font-medium text-gray-700 truncate" title={b.label}>{b.label}</p>
              {b.sub && <p className="text-xs text-gray-400 truncate" title={b.sub}>{b.sub}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
