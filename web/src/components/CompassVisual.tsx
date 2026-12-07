interface CompassVisualProps {
  totalCount?: number | null;
  regionSummary?: string;
}

export function CompassVisual({ totalCount, regionSummary }: CompassVisualProps) {
  return (
    <div className="relative flex h-full min-h-[260px] flex-col justify-between overflow-hidden rounded-lg border border-[#E4E0D8] bg-[#F2EFE8] p-6">
      {/* Minimalist Cartographic Concentric Radius Illustration */}
      <div className="relative flex flex-1 items-center justify-center py-2">
        <svg
          viewBox="0 0 320 240"
          className="h-52 w-full max-w-[320px]"
          role="img"
          aria-label="기준 관광지에서 거리에 따라 확장되는 탐색 반경 일러스트"
        >
          {/* Subtle coordinate hairlines */}
          <line x1="160" y1="16" x2="160" y2="224" stroke="#D5D0C5" strokeWidth="1" />
          <line x1="32" y1="120" x2="288" y2="120" stroke="#D5D0C5" strokeWidth="1" />

          {/* Concentric exploration rings */}
          <circle
            cx="160"
            cy="120"
            r="96"
            fill="none"
            stroke="#C7C2B6"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
          <circle
            cx="160"
            cy="120"
            r="64"
            fill="#0E6F68"
            fillOpacity="0.06"
            stroke="#0E6F68"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <circle
            cx="160"
            cy="120"
            r="34"
            fill="#1B4332"
            fillOpacity="0.07"
            stroke="#1B4332"
            strokeOpacity="0.35"
            strokeWidth="1"
          />

          {/* Distance ticks */}
          <text x="198" y="116" fill="#67726B" fontSize="9" fontFamily="monospace">
            1km
          </text>
          <text x="228" y="116" fill="#0E6F68" fontSize="9" fontFamily="monospace" fontWeight="600">
            3km
          </text>
          <text x="260" y="116" fill="#7A847E" fontSize="9" fontFamily="monospace">
            5km
          </text>

          {/* Subtle cardinal markers */}
          <text x="157" y="14" fill="#8B867A" fontSize="8" fontFamily="monospace">
            N
          </text>
          <text x="157" y="234" fill="#8B867A" fontSize="8" fontFamily="monospace">
            S
          </text>

          {/* Connecting rays to discovered spots */}
          <line
            x1="160"
            y1="120"
            x2="206"
            y2="78"
            stroke="#0E6F68"
            strokeOpacity="0.5"
            strokeWidth="1"
            strokeDasharray="2 3"
          />
          <line
            x1="160"
            y1="120"
            x2="112"
            y2="86"
            stroke="#0E6F68"
            strokeOpacity="0.5"
            strokeWidth="1"
            strokeDasharray="2 3"
          />
          <line
            x1="160"
            y1="120"
            x2="196"
            y2="166"
            stroke="#0E6F68"
            strokeOpacity="0.5"
            strokeWidth="1"
            strokeDasharray="2 3"
          />

          {/* Discovered candidate points */}
          <circle cx="206" cy="78" r="5" fill="#0E6F68" stroke="#F2EFE8" strokeWidth="2" />
          <circle cx="112" cy="86" r="5" fill="#0E6F68" stroke="#F2EFE8" strokeWidth="2" />
          <circle cx="196" cy="166" r="5" fill="#0E6F68" stroke="#F2EFE8" strokeWidth="2" />
          <circle cx="96" cy="162" r="4" fill="#7A847E" stroke="#F2EFE8" strokeWidth="1.5" />
          <circle cx="238" cy="140" r="4" fill="#7A847E" stroke="#F2EFE8" strokeWidth="1.5" />

          {/* Central anchor marker */}
          <circle cx="160" cy="120" r="12" fill="#1B4332" fillOpacity="0.16" />
          <circle cx="160" cy="120" r="6.5" fill="#1B4332" stroke="#FFFFFF" strokeWidth="2.5" />
        </svg>
      </div>

      {/* Quiet caption anchored to real API data */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#DED9CE] pt-3 text-xs text-[#525E58]">
        <span>기준점에서 확장되는 맞춤 탐색 반경</span>
        {typeof totalCount === 'number' && regionSummary ? (
          <span className="font-mono-num text-[#1B4332]">
            {regionSummary} · 총 {totalCount}곳
          </span>
        ) : (
          <span>서울 · 부산 · 제주</span>
        )}
      </div>
    </div>
  );
}
