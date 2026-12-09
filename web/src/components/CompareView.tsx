import { ArrowLeftRight, ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ApiError, fetchCompare } from '../lib/api';
import type { CompareResponse, Spot } from '../types/compass';
import { SpotPicker } from './SpotPicker';

interface CompareViewProps {
  spots: Spot[];
  regions: string[];
  tourismTypes: string[];
  connected: boolean;
  onOpenNearby: (anchorId: string) => void;
  onOpenCustomRadius: (anchorId: string, type: string) => void;
}

export function CompareView({
  spots,
  regions,
  tourismTypes,
  connected,
  onOpenNearby,
  onOpenCustomRadius,
}: CompareViewProps) {
  const [anchorA, setAnchorA] = useState<string>('');
  const [anchorB, setAnchorB] = useState<string>('');
  const [tourismType, setTourismType] = useState<string>('전체');
  const [data, setData] = useState<CompareResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (spots.length >= 2 && !anchorA && !anchorB) {
      setAnchorA(spots[0].source_id);
      setAnchorB(spots[1].source_id);
    }
  }, [spots, anchorA, anchorB]);

  useEffect(() => {
    if (!connected || !anchorA || !anchorB) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchCompare(
          { anchorA, anchorB, type: tourismType },
          controller.signal,
        );
        setData(result);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setData(null);
        setError(
          err instanceof ApiError
            ? err.message
            : '관광정보를 불러오지 못했습니다. 다시 시도해 주세요.',
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 150);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [connected, anchorA, anchorB, tourismType]);

  const chartData = useMemo(() => {
    if (!data) return [];
    const radii = [1, 3, 5];
    return radii.map((r) => {
      const rowA = data.results.find(
        (item) => item.source_id === data.anchorA.source_id && item.radius_km === r,
      );
      const rowB = data.results.find(
        (item) => item.source_id === data.anchorB.source_id && item.radius_km === r,
      );
      return {
        radiusLabel: `${r} km`,
        radiusKm: r,
        countA: rowA ? rowA.nearby_count : 0,
        countB: rowB ? rowB.nearby_count : 0,
      };
    });
  }, [data]);

  const handleSwap = () => {
    setAnchorA(anchorB);
    setAnchorB(anchorA);
  };

  const typeOptions = ['전체', ...tourismTypes];

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold text-[#0E6F68]">1·3·5km 주변 밀도 비교</p>
        <h1 className="font-editorial text-2xl font-semibold tracking-tight text-[#17221D] sm:text-3xl">
          여행 기준점 비교
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#525E58]">
          두 여행지를 출발 기준으로 삼았을 때 1km, 3km, 5km 안에 얼마나 많은 여행지가 분포해 있는지
          나란히 비교해 보세요.
        </p>
      </header>

      {/* Dual Anchor Controls */}
      <section className="rounded-lg border border-[#E4E0D8] bg-white p-5 sm:p-6">
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:items-center">
            <SpotPicker
              id="compare-anchor-a"
              label="첫 번째 기준지 (A)"
              spots={spots}
              regions={regions}
              value={anchorA}
              onChange={setAnchorA}
              disabled={!connected || spots.length === 0}
              excludeSourceId={anchorB}
            />

            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleSwap}
                disabled={!connected || !anchorA || !anchorB}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D4CA] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#45524C] transition-colors hover:bg-[#EFECE6] disabled:opacity-40 whitespace-nowrap"
                aria-label="두 기준지 위치 바꾸기"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                바꾸기
              </button>
            </div>

            <SpotPicker
              id="compare-anchor-b"
              label="두 번째 기준지 (B)"
              spots={spots}
              regions={regions}
              value={anchorB}
              onChange={setAnchorB}
              disabled={!connected || spots.length === 0}
              excludeSourceId={anchorA}
            />
          </div>

          <div className="space-y-2 border-t border-[#EFECE6] pt-5">
            <span className="block text-sm font-semibold text-[#17221D]">비교할 관광 유형</span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="비교 유형 선택">
              {typeOptions.map((type) => {
                const active = tourismType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    disabled={!connected}
                    onClick={() => setTourismType(type)}
                    className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#1B4332] text-white'
                        : 'border border-[#DDD8CE] bg-white text-[#45524C] hover:bg-[#F5F3EE]'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#E5CECE] bg-[#FDF8F8] px-5 py-4 text-sm text-[#7F2323]"
        >
          {error}
        </div>
      )}

      {loading && !data && !error && (
        <div className="rounded-lg border border-[#E4E0D8] bg-white px-6 py-8 text-sm text-[#6B756F]">
          두 기준지의 탐색 결과를 비교하는 중입니다...
        </div>
      )}

      {data && (
        <div className={`space-y-6 transition-opacity ${loading ? 'opacity-65' : 'opacity-100'}`}>
          {loading && (
            <p className="text-xs font-medium text-[#0E6F68]">비교 결과를 새로 불러오는 중입니다...</p>
          )}
          {/* Selected pair summary strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-4 rounded-lg border border-[#D4DDD7] bg-[#F2F6F4] px-5 py-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#1B4332]">기준지 A</p>
                <h2 className="truncate text-base font-semibold text-[#17221D]">
                  {data.anchorA.spot_name}
                </h2>
                <p className="text-xs text-[#525E58]">
                  {data.anchorA.region} · {data.anchorA.tourism_type}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => onOpenCustomRadius(data.anchorA.source_id, data.type)}
                  className="inline-flex items-center gap-1 text-[#1B4332] hover:underline"
                >
                  맞춤 반경 <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenNearby(data.anchorA.source_id)}
                  className="text-[#525E58] hover:text-[#17221D] hover:underline"
                >
                  주변 탐색
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-lg border border-[#D3E3E0] bg-[#F2F8F7] px-5 py-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0E6F68]">기준지 B</p>
                <h2 className="truncate text-base font-semibold text-[#17221D]">
                  {data.anchorB.spot_name}
                </h2>
                <p className="text-xs text-[#525E58]">
                  {data.anchorB.region} · {data.anchorB.tourism_type}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => onOpenCustomRadius(data.anchorB.source_id, data.type)}
                  className="inline-flex items-center gap-1 text-[#0E6F68] hover:underline"
                >
                  맞춤 반경 <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenNearby(data.anchorB.source_id)}
                  className="text-[#525E58] hover:text-[#17221D] hover:underline"
                >
                  주변 탐색
                </button>
              </div>
            </div>
          </div>

          {/* Chart + Exact Numeric Table */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <section className="rounded-lg border border-[#E4E0D8] bg-white p-6">
              <div className="mb-5 space-y-1">
                <h2 className="text-base font-semibold text-[#17221D]">반경별 주변 여행지 수</h2>
                <p className="text-xs text-[#6B756F]">
                  유형: {data.type} · 직선거리 1km · 3km · 5km 기준
                </p>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 20, right: 20, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAE6DF" vertical={false} />
                    <XAxis dataKey="radiusLabel" tick={{ fontSize: 12, fill: '#3C4842' }} />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: '#6B756F' }}
                      width={32}
                    />
                    <Tooltip
                      formatter={(value: unknown, name: unknown) => [
                        `${String(value)}곳`,
                        String(name),
                      ]}
                      contentStyle={{
                        borderRadius: '8px',
                        borderColor: '#E4E0D8',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                    <Bar
                      dataKey="countA"
                      name={`A · ${data.anchorA.spot_name}`}
                      fill="#1B4332"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={48}
                    >
                      <LabelList
                        dataKey="countA"
                        position="top"
                        style={{ fill: '#1B4332', fontSize: 12, fontWeight: 600 }}
                      />
                    </Bar>
                    <Bar
                      dataKey="countB"
                      name={`B · ${data.anchorB.spot_name}`}
                      fill="#0E6F68"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={48}
                    >
                      <LabelList
                        dataKey="countB"
                        position="top"
                        style={{ fill: '#0E6F68', fontSize: 12, fontWeight: 600 }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="flex flex-col justify-between rounded-lg border border-[#E4E0D8] bg-white p-6">
              <div className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-[#17221D]">반경별 상세 수치</h2>
                  <p className="text-xs text-[#6B756F]">
                    후보가 없는 구간(0곳)도 그대로 비교합니다.
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E9E5DD] text-xs font-semibold text-[#525E58]">
                        <th className="py-2.5 pr-3">반경</th>
                        <th className="px-3 py-2.5 text-right">{data.anchorA.spot_name}</th>
                        <th className="px-3 py-2.5 text-right">{data.anchorB.spot_name}</th>
                        <th className="py-2.5 pl-3 text-right">차이</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0EDE7]">
                      {chartData.map((row) => {
                        const diff = row.countA - row.countB;
                        return (
                          <tr key={row.radiusKm}>
                            <td className="py-3.5 pr-3 font-mono-num font-semibold text-[#17221D]">
                              {row.radiusLabel}
                            </td>
                            <td className="px-3 py-3.5 text-right font-mono-num font-semibold text-[#1B4332]">
                              {row.countA}곳
                            </td>
                            <td className="px-3 py-3.5 text-right font-mono-num font-semibold text-[#0E6F68]">
                              {row.countB}곳
                            </td>
                            <td className="py-3.5 pl-3 text-right font-mono-num text-xs text-[#6B756F]">
                              {diff > 0 ? `+${diff}` : String(diff)}곳
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <p className="mt-6 border-t border-[#EFECE6] pt-4 text-xs leading-relaxed text-[#6B756F]">
                주변 여행지 수는 지역별 분포 밀도를 보여주는 참고 수치입니다. 후보 수가 많다고 해서
                더 좋은 여행지를 의미하지 않으며, 자연 중심지나 한적한 여행지는 밀도가 낮게 나타날
                수 있습니다. 모든 거리는 직선거리 기준입니다.
              </p>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
