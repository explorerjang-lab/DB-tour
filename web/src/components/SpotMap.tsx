import L from 'leaflet';
import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export interface MapMarkerPoint {
  source_id: string;
  spot_name: string;
  tourism_type: string;
  region: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  distance_km?: number | null;
  distance_rank?: number;
}

interface SpotMapProps {
  anchor: MapMarkerPoint | null;
  points: MapMarkerPoint[];
  radiusKm?: number | null;
  selectedSpotId?: string | null;
  onSelectSpot?: (sourceId: string) => void;
  title?: string;
  heightClass?: string;
}

function buildSafePopupElement(point: MapMarkerPoint, isAnchor: boolean): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.style.minWidth = '180px';
  wrapper.style.fontFamily = 'inherit';

  const role = document.createElement('div');
  role.style.fontSize = '11px';
  role.style.fontWeight = '600';
  role.style.color = isAnchor ? '#1B4332' : '#0E6F68';
  role.textContent = isAnchor
    ? '기준 여행지'
    : point.distance_rank !== undefined
      ? `가까운 순 ${point.distance_rank}위`
      : '주변 여행지';
  wrapper.appendChild(role);

  const name = document.createElement('div');
  name.style.fontSize = '14px';
  name.style.fontWeight = '700';
  name.style.color = '#17221D';
  name.style.marginTop = '2px';
  name.textContent = point.spot_name;
  wrapper.appendChild(name);

  const meta = document.createElement('div');
  meta.style.fontSize = '12px';
  meta.style.color = '#525E58';
  meta.style.marginTop = '3px';
  const parts = [point.region, point.tourism_type];
  if (!isAnchor && typeof point.distance_km === 'number') {
    parts.push(`직선 ${point.distance_km.toFixed(3)} km`);
  }
  meta.textContent = parts.join(' · ');
  wrapper.appendChild(meta);

  if (point.address) {
    const addr = document.createElement('div');
    addr.style.fontSize = '11px';
    addr.style.color = '#6D7772';
    addr.style.marginTop = '5px';
    addr.textContent = point.address;
    wrapper.appendChild(addr);
  }

  return wrapper;
}

export function SpotMap({
  anchor,
  points,
  radiusKm,
  selectedSpotId = null,
  onSelectSpot,
  title = '지도에서 보기',
  heightClass = 'h-80 sm:h-[420px]',
}: SpotMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Map<string, L.CircleMarker>>(new Map());
  const onSelectRef = useRef(onSelectSpot);
  onSelectRef.current = onSelectSpot;

  const [visible, setVisible] = useState(true);
  const [mapError, setMapError] = useState<string | null>(null);
  const [tileWarning, setTileWarning] = useState(false);

  const hasAnchorCoords =
    anchor !== null &&
    typeof anchor.latitude === 'number' &&
    typeof anchor.longitude === 'number' &&
    Number.isFinite(anchor.latitude) &&
    Number.isFinite(anchor.longitude);

  const validPoints = points.filter(
    (p): p is MapMarkerPoint & { latitude: number; longitude: number } =>
      typeof p.latitude === 'number' &&
      typeof p.longitude === 'number' &&
      Number.isFinite(p.latitude) &&
      Number.isFinite(p.longitude),
  );

  const canRenderMap = visible && !mapError && (hasAnchorCoords || validPoints.length > 0);

  // Build map & markers whenever anchor, points, or radius changes
  useEffect(() => {
    if (!canRenderMap || !containerRef.current) {
      return;
    }

    let tileErrorCount = 0;

    try {
      if (!mapRef.current) {
        const defaultLat = hasAnchorCoords ? anchor!.latitude! : validPoints[0].latitude;
        const defaultLng = hasAnchorCoords ? anchor!.longitude! : validPoints[0].longitude;

        const map = L.map(containerRef.current, {
          center: [defaultLat, defaultLng],
          zoom: 12,
          scrollWheelZoom: false,
        });

        const tileLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        });

        tileLayer.on('tileerror', () => {
          tileErrorCount += 1;
          if (tileErrorCount >= 4) {
            setTileWarning(true);
          }
        });

        tileLayer.on('tileload', () => {
          setTileWarning(false);
        });

        tileLayer.addTo(map);
        layerGroupRef.current = L.layerGroup().addTo(map);
        mapRef.current = map;
      }

      const map = mapRef.current;
      const layerGroup = layerGroupRef.current;
      if (!map || !layerGroup) return;

      layerGroup.clearLayers();
      markerMapRef.current.clear();
      const bounds = L.latLngBounds([]);

      // Draw radius circle first so markers stay clickable on top
      if (hasAnchorCoords && anchor) {
        const anchorLatLng: L.LatLngExpression = [anchor.latitude!, anchor.longitude!];
        bounds.extend(anchorLatLng);

        if (typeof radiusKm === 'number' && Number.isFinite(radiusKm) && radiusKm > 0) {
          const circle = L.circle(anchorLatLng, {
            radius: radiusKm * 1000,
            color: '#0E6F68',
            weight: 1.5,
            fillColor: '#0E6F68',
            fillOpacity: 0.08,
            dashArray: '5 5',
            interactive: false,
          }).addTo(layerGroup);
          bounds.extend(circle.getBounds());
        }

        // Subtle halo around anchor for clear visual distinction
        L.circleMarker(anchorLatLng, {
          radius: 15,
          color: '#1B4332',
          weight: 1,
          opacity: 0.35,
          fillColor: '#1B4332',
          fillOpacity: 0.12,
          interactive: false,
        }).addTo(layerGroup);

        const anchorMarker = L.circleMarker(anchorLatLng, {
          radius: 9,
          color: '#FFFFFF',
          weight: 2.5,
          fillColor: '#1B4332',
          fillOpacity: 1,
        }).addTo(layerGroup);
        anchorMarker.bindPopup(buildSafePopupElement(anchor, true));
      }

      // Draw candidate markers
      for (const pt of validPoints) {
        const ptLatLng: L.LatLngExpression = [pt.latitude, pt.longitude];
        bounds.extend(ptLatLng);

        const marker = L.circleMarker(ptLatLng, {
          radius: 7,
          color: '#FFFFFF',
          weight: 2,
          fillColor: '#0E6F68',
          fillOpacity: 0.92,
        }).addTo(layerGroup);

        marker.bindPopup(buildSafePopupElement(pt, false));
        marker.on('click', () => {
          onSelectRef.current?.(pt.source_id);
        });
        markerMapRef.current.set(pt.source_id, marker);
      }

      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
      }
      setTimeout(() => {
        mapRef.current?.invalidateSize();
      }, 60);
      setMapError(null);
    } catch {
      setMapError('지도를 표시하지 못했습니다. 옆 목록에서 여행지 정보를 확인해 주세요.');
    }
  }, [canRenderMap, anchor, points, radiusKm, hasAnchorCoords, validPoints.length]);

  // Synchronize selected highlight & open popup when list selection changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !canRenderMap) return;

    markerMapRef.current.forEach((marker, id) => {
      const isSelected = selectedSpotId === id;
      marker.setStyle({
        radius: isSelected ? 10 : 7,
        fillColor: isSelected ? '#B45309' : '#0E6F68',
        color: '#FFFFFF',
        weight: isSelected ? 3 : 2,
        fillOpacity: 1,
      });
      if (isSelected) {
        marker.bringToFront();
        marker.openPopup();
        map.panTo(marker.getLatLng(), { animate: true, duration: 0.35 });
      }
    });
  }, [selectedSpotId, canRenderMap]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
        markerMapRef.current.clear();
      }
    };
  }, [canRenderMap]);

  return (
    <div className="overflow-hidden rounded-lg border border-[#E4E0D8] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE9E2] px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="text-sm font-semibold text-[#17221D]">{title}</h3>
          <span className="text-xs text-[#6B756F]">
            진녹색 기준지 · 청록색 주변 여행지
            {selectedSpotId ? ' · 황토색 선택됨' : ''}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#525E58] transition-colors hover:text-[#17221D] whitespace-nowrap shrink-0"
        >
          {visible ? (
            <>
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              지도 숨기기
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              지도 보기
            </>
          )}
        </button>
      </div>

      {visible && (
        <div>
          {!hasAnchorCoords && validPoints.length === 0 ? (
            <div className="flex h-60 items-center justify-center px-4 text-center text-sm text-[#6B756F]">
              표시할 위치 정보가 없습니다.
            </div>
          ) : mapError ? (
            <div className="flex h-60 items-center justify-center px-4 text-center text-sm text-[#7F2323]">
              {mapError}
            </div>
          ) : (
            <>
              {tileWarning && (
                <p className="border-b border-[#EFE6D2] bg-[#FCF8EE] px-4 py-2 text-xs text-[#8A5A12]">
                  배경 지도가 느리게 불러와지고 있습니다. 위치 마커와 여행지 목록은 정상 이용할 수
                  있습니다.
                </p>
              )}
              <div
                ref={containerRef}
                className={`${heightClass} w-full`}
                role="region"
                aria-label="여행지 위치 및 직선 반경 지도"
              />
              <p className="border-t border-[#ECE9E2] bg-[#FAF8F4] px-4 py-2 text-[11px] text-[#6B756F]">
                지도 © OpenStreetMap contributors · 표시된 반경은 실제 이동거리가 아닌 직선거리입니다.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
