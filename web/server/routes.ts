import { Router } from 'express';
import type { Request, Response } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { DbNotConfiguredError, executeReadQuery, isDbConfigured } from './db.ts';
import { SQL_QUERIES } from './queries.ts';
import {
  ValidationError,
  parseAnchorId,
  parseRadiusKm,
  parseRegion,
  parseTargetCount,
  parseTourismType,
  toNullableNumber,
} from './validation.ts';

interface HealthRow extends RowDataPacket {
  count: number | string;
}

interface SpotRow extends RowDataPacket {
  source_id: string;
  spot_name: string;
  region: string;
  district: string | null;
  tourism_type: string;
  address: string | null;
  latitude: number | string | null;
  longitude: number | string | null;
}

interface NearbyRow extends SpotRow {
  distance_km: number | string;
}

interface CompareRow extends RowDataPacket {
  source_id: string;
  spot_name: string;
  radius_km: number | string;
  nearby_count: number | string;
}

interface CustomRadiusSummaryRow extends RowDataPacket {
  anchor_name: string;
  available_count: number | string;
  min_radius_km: number | string | null;
  status: string;
}

interface CustomRadiusCandidateRow extends RowDataPacket {
  distance_rank: number | string;
  source_id: string;
  spot_name: string;
  tourism_type: string;
  region: string;
  address: string | null;
  latitude: number | string | null;
  longitude: number | string | null;
  distance_km: number | string;
}

interface RecommendAnchorRow extends RowDataPacket {
  source_id: string;
  spot_name: string;
  region: string;
  available_count: number | string;
  min_radius_km: number | string | null;
  status: string;
}

function serializeSpot(row: SpotRow) {
  return {
    source_id: String(row.source_id),
    spot_name: String(row.spot_name),
    region: String(row.region),
    district: row.district === null ? null : String(row.district),
    tourism_type: String(row.tourism_type),
    address: row.address === null ? null : String(row.address),
    latitude: toNullableNumber(row.latitude),
    longitude: toNullableNumber(row.longitude),
  };
}

function handleApiError(res: Response, err: unknown): void {
  if (err instanceof ValidationError) {
    res.status(400).json({
      error: err.message,
      code: 'INVALID_PARAMETER',
    });
    return;
  }

  if (err instanceof DbNotConfiguredError) {
    res.status(503).json({
      error: 'DB 연결 설정 필요: 서버 환경 변수에 TiDB Cloud 접속 정보를 등록해 주세요.',
      code: 'DB_NOT_CONFIGURED',
    });
    return;
  }

  // Never expose database credentials, SQL text, or raw internal errors to the browser
  const errCode =
    typeof err === 'object' && err !== null && 'code' in err && typeof err.code === 'string'
      ? err.code
      : 'DB_ERROR';
  console.error(`[TRIP COMPASS API] Database request failed (${errCode})`);

  res.status(503).json({
    error: '데이터베이스 조회 중 오류가 발생했습니다. 잠시 후 다시 시도하거나 DB 연결 상태를 확인해 주세요.',
    code: 'DB_UNAVAILABLE',
  });
}

async function findTourApiSpot(sourceId: string) {
  const rows = await executeReadQuery<SpotRow>(SQL_QUERIES.spotExists, [sourceId]);
  if (rows.length === 0) {
    return null;
  }
  return serializeSpot(rows[0]);
}

export function createApiRouter(): Router {
  const router = Router();

  // Prevent caching of live database diagnostic and query responses
  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // A-1. Connection health check (real SELECT COUNT(*) WHERE source='TourAPI')
  router.get('/health', async (_req: Request, res: Response) => {
    if (!isDbConfigured()) {
      res.status(503).json({
        connected: false,
        configured: false,
        count: null,
        message: 'DB 연결 설정 필요',
      });
      return;
    }

    try {
      const rows = await executeReadQuery<HealthRow>(SQL_QUERIES.health);
      const count = rows.length > 0 ? Number(rows[0].count) : 0;
      res.json({
        connected: true,
        configured: true,
        count,
        source: 'TourAPI',
        checkedAt: new Date().toISOString(),
      });
    } catch (err) {
      const errCode =
        typeof err === 'object' && err !== null && 'code' in err && typeof err.code === 'string'
          ? err.code
          : 'DB_ERROR';
      console.error(`[TRIP COMPASS API] Health check failed (${errCode})`);
      res.status(503).json({
        connected: false,
        configured: true,
        count: null,
        message: '데이터베이스에 연결할 수 없습니다. TLS 연결 설정과 접근 권한을 확인해 주세요.',
      });
    }
  });

  // A-2. Public TourAPI spots list
  router.get('/spots', async (_req: Request, res: Response) => {
    try {
      const rows = await executeReadQuery<SpotRow>(SQL_QUERIES.spots);
      const spots = rows.map(serializeSpot);

      const regionCountMap = new Map<string, number>();
      const typeSet = new Set<string>();

      for (const spot of spots) {
        regionCountMap.set(spot.region, (regionCountMap.get(spot.region) ?? 0) + 1);
        typeSet.add(spot.tourism_type);
      }

      const preferredTypeOrder = ['자연관광', '역사관광', '문화관광', '레저·체험', '기타 관광지'];
      const tourismTypes = [
        ...preferredTypeOrder.filter((t) => typeSet.has(t)),
        ...Array.from(typeSet).filter((t) => !preferredTypeOrder.includes(t)),
      ];

      const preferredRegionOrder = ['서울', '부산', '제주'];
      const regions = [
        ...preferredRegionOrder.filter((r) => regionCountMap.has(r)),
        ...Array.from(regionCountMap.keys()).filter((r) => !preferredRegionOrder.includes(r)),
      ];

      const regionCounts = regions.map((region) => ({
        region,
        count: regionCountMap.get(region) ?? 0,
      }));

      res.json({
        totalCount: spots.length,
        regions,
        regionCounts,
        tourismTypes,
        spots,
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // B. Nearby search within straight-line radius
  router.get('/nearby', async (req: Request, res: Response) => {
    try {
      const anchorId = parseAnchorId(req.query.anchor, '기준 관광지 ID');
      const radiusKm = parseRadiusKm(req.query.radius, 3);
      const tourismType = parseTourismType(req.query.type, true);

      const anchorSpot = await findTourApiSpot(anchorId);
      if (!anchorSpot) {
        res.status(404).json({
          error: '요청한 기준 관광지를 TourAPI 데이터에서 찾을 수 없습니다.',
          code: 'ANCHOR_NOT_FOUND',
        });
        return;
      }

      const rows = await executeReadQuery<NearbyRow>(SQL_QUERIES.nearby, [
        anchorId,
        radiusKm,
        tourismType,
        tourismType,
      ]);

      const items = rows.map((row) => ({
        ...serializeSpot(row),
        distance_km: toNullableNumber(row.distance_km),
      }));

      const distMap = new Map<string, number>();
      for (const item of items) {
        distMap.set(item.tourism_type, (distMap.get(item.tourism_type) ?? 0) + 1);
      }
      const typeDistribution = Array.from(distMap.entries())
        .map(([type, count]) => ({ type, count }))
        .sort((a, b) => b.count - a.count || a.type.localeCompare(b.type, 'ko'));

      res.json({
        anchor: anchorSpot,
        radiusKm,
        type: tourismType,
        totalCount: items.length,
        typeDistribution,
        items,
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // C. Compare two anchors across 1 / 3 / 5 km
  router.get('/compare', async (req: Request, res: Response) => {
    try {
      const anchorA = parseAnchorId(req.query.anchorA, '기준 관광지 A');
      const anchorB = parseAnchorId(req.query.anchorB, '기준 관광지 B');
      const tourismType = parseTourismType(req.query.type, true);

      if (anchorA === anchorB) {
        throw new ValidationError('서로 다른 두 기준 관광지를 선택해 주세요.');
      }

      const [spotA, spotB] = await Promise.all([
        findTourApiSpot(anchorA),
        findTourApiSpot(anchorB),
      ]);

      if (!spotA || !spotB) {
        res.status(404).json({
          error: '비교 대상 기준 관광지를 TourAPI 데이터에서 찾을 수 없습니다.',
          code: 'ANCHOR_NOT_FOUND',
        });
        return;
      }

      const rows = await executeReadQuery<CompareRow>(SQL_QUERIES.compare, [
        tourismType,
        tourismType,
        anchorA,
        anchorB,
      ]);

      const results = rows.map((row) => ({
        source_id: String(row.source_id),
        spot_name: String(row.spot_name),
        radius_km: Number(row.radius_km),
        nearby_count: Number(row.nearby_count),
      }));

      res.json({
        type: tourismType,
        anchorA: spotA,
        anchorB: spotB,
        results,
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // D. Custom exploration radius (reverse-calculate minimum radius for N spots)
  router.get('/custom-radius', async (req: Request, res: Response) => {
    try {
      const anchorId = parseAnchorId(req.query.anchor, '기준 관광지 ID');
      const tourismType = parseTourismType(req.query.type, true);
      const rawN = req.query.n !== undefined ? req.query.n : req.query.count;
      const targetCount = parseTargetCount(rawN, 3);

      const anchorSpot = await findTourApiSpot(anchorId);
      if (!anchorSpot) {
        res.status(404).json({
          error: '요청한 기준 관광지를 TourAPI 데이터에서 찾을 수 없습니다.',
          code: 'ANCHOR_NOT_FOUND',
        });
        return;
      }

      const [summaryRows, candidateRows] = await Promise.all([
        executeReadQuery<CustomRadiusSummaryRow>(SQL_QUERIES.customRadiusSummary, [
          anchorId,
          tourismType,
          tourismType,
          targetCount,
          targetCount,
          anchorId,
        ]),
        executeReadQuery<CustomRadiusCandidateRow>(SQL_QUERIES.customRadiusCandidates, [
          anchorId,
          tourismType,
          tourismType,
          targetCount,
        ]),
      ]);

      if (summaryRows.length === 0) {
        res.status(404).json({
          error: '요청한 기준 관광지를 TourAPI 데이터에서 찾을 수 없습니다.',
          code: 'ANCHOR_NOT_FOUND',
        });
        return;
      }

      const summaryRow = summaryRows[0];
      const candidates = candidateRows.map((row) => ({
        distance_rank: Number(row.distance_rank),
        source_id: String(row.source_id),
        spot_name: String(row.spot_name),
        tourism_type: String(row.tourism_type),
        region: String(row.region),
        address: row.address === null ? null : String(row.address),
        latitude: toNullableNumber(row.latitude),
        longitude: toNullableNumber(row.longitude),
        distance_km: toNullableNumber(row.distance_km),
      }));

      res.json({
        anchor: anchorSpot,
        type: tourismType,
        requestedCount: targetCount,
        summary: {
          anchor_name: String(summaryRow.anchor_name),
          available_count: Number(summaryRow.available_count),
          min_radius_km: toNullableNumber(summaryRow.min_radius_km),
          status: String(summaryRow.status),
        },
        candidates,
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // E. Anchor recommendation by region, preferred type, and desired additional count
  router.get('/recommend-anchors', async (req: Request, res: Response) => {
    try {
      const region = parseRegion(req.query.region);
      const tourismType = parseTourismType(req.query.type, true);
      const rawN = req.query.n !== undefined ? req.query.n : req.query.count;
      const targetCount = parseTargetCount(rawN, 3);

      const rows = await executeReadQuery<RecommendAnchorRow>(SQL_QUERIES.recommendAnchors, [
        region,
        tourismType,
        tourismType,
        targetCount,
        targetCount,
      ]);

      const recommendations = rows.map((row, index) => ({
        rank: index + 1,
        source_id: String(row.source_id),
        spot_name: String(row.spot_name),
        region: String(row.region),
        available_count: Number(row.available_count),
        min_radius_km: toNullableNumber(row.min_radius_km),
        status: String(row.status),
      }));

      res.json({
        region,
        type: tourismType,
        requestedCount: targetCount,
        recommendations,
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // Catch-all for unknown /api routes (strict read-only surface)
  router.use((_req: Request, res: Response) => {
    res.status(404).json({
      error: '지원하지 않는 API 경로입니다.',
      code: 'NOT_FOUND',
    });
  });

  return router;
}
