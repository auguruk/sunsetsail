interface Props {
  seconds: number | null;
  onChange: (seconds: number | null) => void;
  disabled?: boolean;
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function TimeInput({ seconds, onChange, disabled }: Props) {
  const h = seconds != null ? Math.floor(seconds / 3600) : 0;
  const m = seconds != null ? Math.floor((seconds % 3600) / 60) : 0;
  const s = seconds != null ? seconds % 60 : 0;
  const hasValue = seconds != null;

  function update(part: 'h' | 'm' | 's', raw: string) {
    const n = raw === '' ? 0 : parseInt(raw, 10) || 0;
    const hh = part === 'h' ? clamp(n, 0, 99) : h;
    const mm = part === 'm' ? clamp(n, 0, 59) : m;
    const ss = part === 's' ? clamp(n, 0, 59) : s;
    onChange(hh * 3600 + mm * 60 + ss);
  }

  const box =
    'w-12 rounded-md border border-white/10 bg-navy-800 px-1.5 py-1 text-center text-sm text-white outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 disabled:opacity-40';

  return (
    <div className="flex items-center gap-1">
      <input
        type="number"
        min={0}
        max={99}
        disabled={disabled}
        value={hasValue ? h : ''}
        onChange={(e) => update('h', e.target.value)}
        placeholder="HH"
        className={box}
      />
      <span className="text-white/30">:</span>
      <input
        type="number"
        min={0}
        max={59}
        disabled={disabled}
        value={hasValue ? m : ''}
        onChange={(e) => update('m', e.target.value)}
        placeholder="MM"
        className={box}
      />
      <span className="text-white/30">:</span>
      <input
        type="number"
        min={0}
        max={59}
        disabled={disabled}
        value={hasValue ? s : ''}
        onChange={(e) => update('s', e.target.value)}
        placeholder="SS"
        className={box}
      />
    </div>
  );
}
