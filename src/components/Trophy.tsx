/** Placeholder trophy: a generic cup with the milestone number on it. */
export function Trophy({ milestone, earned, size = 96 }: { milestone: number; earned: boolean; size?: number }) {
  const body = earned ? '#d9a21b' : '#cfc8b8';
  const shade = earned ? '#b07f0c' : '#b3ab99';
  return (
    <svg className={`trophy${earned ? ' is-earned' : ''}`} viewBox="0 0 100 110" width={size} height={size * 1.1} role="img" aria-label={`${milestone} countries trophy${earned ? '' : ' (not yet earned)'}`}>
      <path d="M24 16 H8 v8 c0 14 9 22 20 24" fill="none" stroke={shade} strokeWidth="6" strokeLinecap="round" />
      <path d="M76 16 H92 v8 c0 14 -9 22 -20 24" fill="none" stroke={shade} strokeWidth="6" strokeLinecap="round" />
      <path d="M22 8 H78 V36 C78 56 66 68 50 68 C34 68 22 56 22 36 Z" fill={body} />
      <rect x="44" y="66" width="12" height="16" fill={shade} />
      <rect x="28" y="82" width="44" height="10" rx="2" fill={body} />
      <rect x="22" y="92" width="56" height="12" rx="3" fill={shade} />
      <text x="50" y="44" textAnchor="middle" fontSize={milestone >= 100 ? 20 : 24} fontWeight="800" fill="#fff" fontFamily="Georgia, serif">
        {milestone}
      </text>
    </svg>
  );
}
