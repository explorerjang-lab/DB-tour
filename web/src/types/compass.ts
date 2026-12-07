export type NavTab =
  | 'home'
  | 'nearby'
  | 'compare'
  | 'custom-radius'
  | 'recommend'
  | 'course'
  | 'about';

export interface HealthResponse {
  connected: boolean;
  configured: boolean;
  count: number | null;
  source?: string;
  checkedAt?: string;
  message?: string;
}

export interface Spot {
  source_id: string;
  spot_name: string;
  region: string;
  district: string | null;
  tourism_type: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface RegionCount {
  region: string;
  count: number;
}

export interface SpotsResponse {
  totalCount: number;
  regions: string[];
  regionCounts: RegionCount[];
  tourismTypes: string[];
  spots: Spot[];
}

export interface NearbySpot extends Spot {
  distance_km: number | null;
}

export interface TypeDistributionItem {
  type: string;
  count: number;
}

export interface NearbyResponse {
  anchor: Spot;
  radiusKm: number;
  type: string;
  totalCount: number;
  typeDistribution: TypeDistributionItem[];
  items: NearbySpot[];
}

export interface CompareRow {
  source_id: string;
  spot_name: string;
  radius_km: number;
  nearby_count: number;
}

export interface CompareResponse {
  type: string;
  anchorA: Spot;
  anchorB: Spot;
  results: CompareRow[];
}

export interface CustomRadiusSummary {
  anchor_name: string;
  available_count: number;
  min_radius_km: number | null;
  status: string;
}

export interface CustomRadiusCandidate {
  distance_rank: number;
  source_id: string;
  spot_name: string;
  tourism_type: string;
  region: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  distance_km: number | null;
}

export interface CustomRadiusResponse {
  anchor: Spot;
  type: string;
  requestedCount: number;
  summary: CustomRadiusSummary;
  candidates: CustomRadiusCandidate[];
}

export interface AnchorRecommendation {
  rank: number;
  source_id: string;
  spot_name: string;
  region: string;
  available_count: number;
  min_radius_km: number | null;
  status: string;
}

export interface RecommendAnchorsResponse {
  region: string;
  type: string;
  requestedCount: number;
  recommendations: AnchorRecommendation[];
}

export interface LocalCourseItem {
  source_id: string;
  spot_name: string;
  region: string;
  district: string | null;
  tourism_type: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  addedAt: string;
}

export interface LocalCourseDraft {
  courseName: string;
  travelDate: string;
  items: LocalCourseItem[];
}
