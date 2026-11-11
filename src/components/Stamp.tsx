import { useId } from 'react';

/**
 * Stamp images live in src/assets/stamps/, named by ISO country code (NZ.png, JP.svg…).
 * Any country without an image gets a generated placeholder stamp.
 */
const files = import.meta.glob('../assets/stamps/*.{png,jpg,jpeg,webp,svg}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const STAMP_URLS: Record<string, string> = {};
for (const [path, url] of Object.entries(files)) {
  const code = path.split('/').pop()!.split('.')[0].toUpperCase();
  STAMP_URLS[code] = url;
}

function hash(s: string): number {
  let h = 7;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

interface Props {
  code: string;
  name: string;
  date?: string;
  size?: number;
}

export function Stamp({ code, name, date, size = 120 }: Props) {
  const url = STAMP_URLS[code];
  const tilt = (hash(code + 'tilt') % 15) - 7;
  if (url) {
    return (
      <img className="stamp" src={url} alt={`${name} stamp`} width={size} height={size} style={{ transform: `rotate(${tilt}deg)` }} />
    );
  }
  return <PlaceholderStamp code={code} name={name} date={date} size={size} tilt={tilt} />;
}

function PlaceholderStamp({ code, name, date, size, tilt }: Required<Omit<Props, 'date'>> & { date?: string; tilt: number }) {
  const id = useId();
  const h = hash(code);
  const color = `hsl(${h % 360} 55% 36%)`;
  const shape = h % 3;
  const label = name.toUpperCase();
  const fontSize = Math.max(6, Math.min(11, 170 / label.length));
  const dateText = date ? new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase() : '';

  return (
    <svg className="stamp" viewBox="0 0 120 120" width={size} height={size} style={{ transform: `rotate(${tilt}deg)` }} role="img" aria-label={`${name} stamp`}>
      <g fill="none" stroke={color} opacity={0.9}>
        {shape === 0 && (
          <>
            <circle cx="60" cy="60" r="55" strokeWidth="3" />
            <circle cx="60" cy="60" r="47" strokeWidth="1" strokeDasharray="3 2" />
          </>
        )}
        {shape === 1 && (
          <>
            <rect x="6" y="14" width="108" height="92" rx="10" strokeWidth="3" />
            <rect x="13" y="21" width="94" height="78" rx="6" strokeWidth="1" strokeDasharray="3 2" />
          </>
        )}
        {shape === 2 && (
          <>
            <polygon points="38,5 82,5 115,38 115,82 82,115 38,115 5,82 5,38" strokeWidth="3" />
            <polygon points="41,13 79,13 107,41 107,79 79,107 41,107 13,79 13,41" strokeWidth="1" strokeDasharray="3 2" />
          </>
        )}
      </g>
      <g fill={color} fontFamily="'Courier New', monospace" fontWeight="700" textAnchor="middle" opacity={0.9}>
        {shape === 0 ? (
          <>
            <path id={`${id}-arc`} d="M 22 60 A 38 38 0 0 1 98 60" fill="none" />
            <text fontSize={fontSize} letterSpacing="1">
              <textPath href={`#${id}-arc`} startOffset="50%">{label}</textPath>
            </text>
          </>
        ) : (
          <text x="60" y="40" fontSize={fontSize} letterSpacing="1">{label}</text>
        )}
        <text x="60" y="72" fontSize="26" letterSpacing="2">{code}</text>
        <text x="60" y="88" fontSize="7" letterSpacing="0.5">{dateText}</text>
      </g>
    </svg>
  );
}
