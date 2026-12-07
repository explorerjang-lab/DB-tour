import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { haversineStraightKm } from '../lib/geo';
import type { LocalCourseDraft, NavTab, Spot } from '../types/compass';
import { SpotMap } from './SpotMap';
import { SpotPicker } from './SpotPicker';

interface CourseViewProps {
  draft: LocalCourseDraft;
  spots: Spot[];
  regions: string[];
  connected: boolean;
  onUpdateMeta: (courseName: string, travelDate: string) => void;
  onAddSpot: (spot: Spot) => void;
  onMoveSpot: (index: number, direction: 'up' | 'down') => void;
  onRemoveSpot: (sourceId: string) => void;
  onClearAll: () => void;
  onNavigate: (tab: NavTab) => void;
}

export function CourseView({
  draft,
  spots,
  regions,
  connected,
  onUpdateMeta,
  onAddSpot,
  onMoveSpot,
  onRemoveSpot,
  onClearAll,
  onNavigate,
}: CourseViewProps) {
  const [selectedSpotId, setSelectedSpotId] = useState<string>('');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const addedIdSet = useMemo(
    () => new Set(draft.items.map((item) => item.source_id)),
    [draft.items],
  );

  const segmentDistances = useMemo(() => {
    return draft.items.map((item, idx) => {
      if (idx === 0) return null;
      const prev = draft.items[idx - 1];
      return haversineStraightKm(prev.latitude, prev.longitude, item.latitude, item.longitude);
    });
  }, [draft.items]);

  const totalStraightKm = useMemo(() => {
    let sum = 0;
    let hasAny = false;
    for (const d of segmentDistances) {
      if (typeof d === 'number' && Number.isFinite(d)) {
        sum += d;
        hasAny = true;
      }
    }
    return hasAny ? sum : null;
  }, [segmentDistances]);

  const handleManualAdd = () => {
    if (!selectedSpotId) return;
    const found = spots.find((s) => s.source_id === selectedSpotId);
    if (found) {
      onAddSpot(found);
      setSelectedSpotId('');
    }
  };

  const mapAnchor = draft.items.length > 0 ? draft.items[0] : null;
  const mapStops = useMemo(
    () =>
      draft.items.slice(1).map((item, idx) => ({
        ...item,
        distance_rank: idx + 2,
      })),
    [draft.items],
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#0E6F68]">여행 일정 정리</p>
          <h1 className="font-editorial text-2xl font-semibold tracking-tight text-[#17221D] sm:text-3xl">
            나의 여행 코스
          </h1>
          <p className="text-sm text-[#525E58]">
            마음에 드는 여행지를 담고 방문 순서를 자유롭게 정리해 보세요.
          </p>
        </div>

        <p className="text-xs font-medium text-[#525E58]">이 기기에 저장됩니다.</p>
      </header>

      {/* Course Meta & Quick Add */}
      <section className="rounded-lg border border-[#E4E0D8] bg-white p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="local-course-name" className="text-sm font-semibold text-[#17221D]">
              코스 이름
            </label>
            <input
              id="local-course-name"
              type="text"
              maxLength={80}
              value={draft.courseName}
              onChange={(e) => onUpdateMeta(e.target.value, draft.travelDate)}
              placeholder="예: 주말 서울 문화 산책"
              className="w-full rounded-md border border-[#D8D4CA] bg-white px-3 py-2 text-sm text-[#17221D] focus:border-[#1B4332] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="local-course-date" className="text-sm font-semibold text-[#17221D]">
              여행 날짜 (선택)
            </label>
            <input
              id="local-course-date"
              type="date"
              value={draft.travelDate}
              onChange={(e) => onUpdateMeta(draft.courseName, e.target.value)}
              className="w-full rounded-md border border-[#D8D4CA] bg-white px-3 py-2 font-mono-num text-sm text-[#17221D] focus:border-[#1B4332] focus:outline-none"
            />
          </div>
        </div>

        {connected && spots.length > 0 && (
          <div className="mt-5 border-t border-[#EFECE6] pt-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <SpotPicker
                  id="course-add-spot"
                  label="여행지 직접 추가"
                  spots={spots}
                  regions={regions}
                  value={selectedSpotId}
                  onChange={setSelectedSpotId}
                />
              </div>
              <button
                type="button"
                onClick={handleManualAdd}
                disabled={!selectedSpotId || addedIdSet.has(selectedSpotId)}
                className="inline-flex h-[42px] items-center justify-center gap-1.5 rounded-md bg-[#1B4332] px-4 text-xs font-medium text-white transition-colors hover:bg-[#143326] disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {selectedSpotId && addedIdSet.has(selectedSpotId) ? '이미 담김' : '코스 추가'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Course Itinerary + Map Preview */}
      {draft.items.length === 0 ? (
        <section className="rounded-lg border border-[#E4E0D8] bg-white px-6 py-14 text-center">
          <p className="text-base font-medium text-[#17221D]">아직 담은 여행지가 없습니다.</p>
          <p className="mt-1.5 text-sm text-[#6B756F]">
            맞춤 탐색 반경이나 주변 여행지 탐색에서 가고 싶은 장소를 담아 보세요.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('custom-radius')}
              className="rounded-md bg-[#1B4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143326]"
            >
              맞춤 탐색 반경 열기
            </button>
            <button
              type="button"
              onClick={() => onNavigate('nearby')}
              className="rounded-md border border-[#D8D4CA] bg-white px-4 py-2 text-xs font-medium text-[#17221D] hover:bg-[#F3F0EA]"
            >
              주변 여행지 탐색
            </button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start">
          <section className="rounded-lg border border-[#E4E0D8] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECE9E2] px-5 py-4">
              <div className="space-y-0.5">
                <h2 className="text-base font-semibold text-[#17221D]">
                  방문 목록 ({draft.items.length}곳)
                </h2>
                <p className="text-xs text-[#6B756F]">
                  {totalStraightKm !== null
                    ? `구간 직선거리 합계 약 ${totalStraightKm.toFixed(2)}km · 방문 순서는 직접 조정할 수 있습니다.`
                    : '위·아래 버튼으로 방문 순서를 직접 조정할 수 있습니다.'}
                </p>
              </div>

              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#7F2323] hover:underline whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                전체 비우기
              </button>
            </div>

            <ol className="divide-y divide-[#EFECE6]">
              {draft.items.map((item, index) => {
                const segDist = segmentDistances[index];
                const isHighlighted = highlightedId === item.source_id;
                return (
                  <li
                    key={item.source_id}
                    className={`flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                      isHighlighted ? 'bg-[#F3F7F5]' : 'hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setHighlightedId(item.source_id)}
                      className="flex min-w-0 flex-1 items-start gap-3.5 text-left"
                    >
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#F0EDE7] font-mono-num text-xs font-bold text-[#1B4332]">
                        {index + 1}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <h3 className="text-sm font-semibold text-[#17221D]">{item.spot_name}</h3>
                        <p className="text-xs text-[#525E58]">
                          {item.tourism_type} · {item.region}
                          {item.district ? ` ${item.district}` : ''}
                        </p>
                        {item.address && (
                          <p className="truncate text-xs text-[#7A847E]">{item.address}</p>
                        )}
                        {segDist !== null && (
                          <p className="font-mono-num text-xs text-[#0E6F68]">
                            이전 장소에서 직선 {segDist.toFixed(3)} km
                          </p>
                        )}
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => onMoveSpot(index, 'up')}
                        disabled={index === 0}
                        aria-label={`${item.spot_name} 위로 이동`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#DDD8CE] bg-white text-[#45524C] transition-colors hover:bg-[#F3F0EA] disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onMoveSpot(index, 'down')}
                        disabled={index === draft.items.length - 1}
                        aria-label={`${item.spot_name} 아래로 이동`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#DDD8CE] bg-white text-[#45524C] transition-colors hover:bg-[#F3F0EA] disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoveSpot(item.source_id)}
                        aria-label={`${item.spot_name} 삭제`}
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E5CECE] bg-white px-2.5 text-xs font-medium text-[#7F2323] transition-colors hover:bg-[#FDF8F8] whitespace-nowrap"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        삭제
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>

            <p className="border-t border-[#EFECE6] bg-[#FAF8F4] px-5 py-3 text-xs text-[#6B756F]">
              이 기기에 저장됩니다. 표시된 거리는 직선거리이며, 실제 최적 이동 경로를 자동 계산하지
              않습니다.
            </p>
          </section>

          <div className="lg:sticky lg:top-20">
            <SpotMap
              anchor={mapAnchor}
              points={mapStops}
              selectedSpotId={highlightedId}
              onSelectSpot={setHighlightedId}
              title="코스 위치 미리보기"
              heightClass="h-80 lg:h-[420px]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
