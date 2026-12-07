import type {
  CompareResponse,
  CustomRadiusResponse,
  HealthResponse,
  NearbyResponse,
  RecommendAnchorsResponse,
  SpotsResponse,
} from '../types/compass';

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

function toFriendlyErrorMessage(status: number, rawMessage?: string): string {
  if (status === 400 && rawMessage) {
    return rawMessage;
  }
  if (status === 404) {
    return '선택하신 관광지 정보를 찾을 수 없습니다. 다른 장소를 선택해 주세요.';
  }
  if (status >= 500 || status === 0) {
    return '관광정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
  }
  return rawMessage || '관광정보를 불러오지 못했습니다. 다시 시도해 주세요.';
}

async function fetchApiJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(
      '관광정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
      0,
      'NETWORK_ERROR',
    );
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const rawMessage =
      typeof data === 'object' &&
      data !== null &&
      'error' in data &&
      typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : typeof data === 'object' &&
            data !== null &&
            'message' in data &&
            typeof (data as { message?: unknown }).message === 'string'
          ? (data as { message: string }).message
          : undefined;
    const code =
      typeof data === 'object' &&
      data !== null &&
      'code' in data &&
      typeof (data as { code?: unknown }).code === 'string'
        ? (data as { code: string }).code
        : 'API_ERROR';
    throw new ApiError(toFriendlyErrorMessage(response.status, rawMessage), response.status, code);
  }

  return data as T;
}

export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  try {
    const response = await fetch('/api/health', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
    const data = (await response.json()) as HealthResponse;
    return {
      connected: Boolean(data.connected && response.ok),
      configured: Boolean(data.configured),
      count: typeof data.count === 'number' ? data.count : null,
      source: data.source,
      checkedAt: data.checkedAt,
      message: response.ok
        ? undefined
        : '관광정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return {
      connected: false,
      configured: false,
      count: null,
      message: '관광정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
    };
  }
}

export function fetchSpots(signal?: AbortSignal): Promise<SpotsResponse> {
  return fetchApiJson<SpotsResponse>('/api/spots', signal);
}

export function fetchNearby(
  params: { anchor: string; radius: string | number; type: string },
  signal?: AbortSignal,
): Promise<NearbyResponse> {
  const qs = new URLSearchParams({
    anchor: params.anchor,
    radius: String(params.radius),
    type: params.type,
  });
  return fetchApiJson<NearbyResponse>(`/api/nearby?${qs.toString()}`, signal);
}

export function fetchCompare(
  params: { anchorA: string; anchorB: string; type: string },
  signal?: AbortSignal,
): Promise<CompareResponse> {
  const qs = new URLSearchParams({
    anchorA: params.anchorA,
    anchorB: params.anchorB,
    type: params.type,
  });
  return fetchApiJson<CompareResponse>(`/api/compare?${qs.toString()}`, signal);
}

export function fetchCustomRadius(
  params: { anchor: string; type: string; n: string | number },
  signal?: AbortSignal,
): Promise<CustomRadiusResponse> {
  const qs = new URLSearchParams({
    anchor: params.anchor,
    type: params.type,
    n: String(params.n),
  });
  return fetchApiJson<CustomRadiusResponse>(`/api/custom-radius?${qs.toString()}`, signal);
}

export function fetchRecommendAnchors(
  params: { region: string; type: string; n: string | number },
  signal?: AbortSignal,
): Promise<RecommendAnchorsResponse> {
  const qs = new URLSearchParams({
    region: params.region,
    type: params.type,
    n: String(params.n),
  });
  return fetchApiJson<RecommendAnchorsResponse>(`/api/recommend-anchors?${qs.toString()}`, signal);
}
