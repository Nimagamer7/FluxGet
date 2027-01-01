import { useId } from 'react';
import type { Translations } from '../i18n/translations';
import { formatSpeed } from '../utils/downloadHelpers';

interface SpeedSparklineProps {
  samples: number[];
  t: Translations;
  className?: string;
}

export function SpeedSparkline({ samples, t, className = '' }: SpeedSparklineProps) {
  const gradientId = useId();
  const width = 260;
  const height = 44;
  const padY = 4;

  const data = samples.length >= 2 ? samples : [0, 0];
  const maxVal = Math.max(...data, 128 * 1024);
  const stepX = width / (data.length - 1);

  const points = data.map((val, idx) => {
    const x = idx * stepX;
    const ratio = Math.max(0, Math.min(1, val / maxVal));
    const y = height - padY - ratio * (height - padY * 2);
    return { x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${width.toFixed(1)} ${height} L 0 ${height} Z`;
  const peak = Math.max(...data, 0);

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <div className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <span>{t.speedChartLabel}</span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
          {peak > 0 ? (
            <>
              <span>{t.peakLabel}</span>
              <span dir="ltr" className="inline-block font-mono tabular-nums">
                {formatSpeed(peak)}
              </span>
            </>
          ) : (
            <span>{t.readyToReceive}</span>
          )}
        </span>
      </div>
      <div className="w-full h-11 overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="w-full h-full"
          role="img"
          aria-label={t.speedChartAria}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0D9488" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0D9488" stopOpacity="0.01" />
            </linearGradient>
          </defs>
          <line
            x1="0"
            y1={height - padY}
            x2={width}
            y2={height - padY}
            stroke="currentColor"
            strokeOpacity="0.12"
            strokeWidth="1"
          />
          <path d={areaPath} fill={`url(#${gradientId})`} />
          <path
            d={linePath}
            fill="none"
            stroke="#0D9488"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}
