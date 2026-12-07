export const ALLOWED_REGIONS = ['서울', '부산', '제주'] as const;
export type AllowedRegion = (typeof ALLOWED_REGIONS)[number];

export const ALLOWED_TOURISM_TYPES = [
  '전체',
  '자연관광',
  '역사관광',
  '문화관광',
  '레저·체험',
  '기타 관광지',
] as const;
export type AllowedTourismType = (typeof ALLOWED_TOURISM_TYPES)[number];

export const RADIUS_MIN_KM = 1;
export const RADIUS_MAX_KM = 500;
export const TARGET_COUNT_MIN = 1;
export const TARGET_COUNT_MAX = 120;

const ANCHOR_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const POSITIVE_NUMBER_PATTERN = /^\d+(\.\d{1,6})?$/;
const POSITIVE_INT_PATTERN = /^[1-9]\d*$/;

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

function extractSingleString(raw: unknown): string | undefined {
  if (raw === undefined || raw === null) {
    return undefined;
  }
  if (typeof raw !== 'string') {
    throw new ValidationError('요청 파라미터 형식이 올바르지 않습니다.');
  }
  return raw.trim();
}

export function parseAnchorId(raw: unknown, fieldLabel = '기준 관광지 ID'): string {
  const value = extractSingleString(raw);
  if (!value) {
    throw new ValidationError(`${fieldLabel}를 입력해 주세요.`);
  }
  if (!ANCHOR_ID_PATTERN.test(value)) {
    throw new ValidationError(`${fieldLabel} 형식이 올바르지 않습니다.`);
  }
  return value;
}

export function parseTourismType(raw: unknown, defaultToAll = true): AllowedTourismType {
  const value = extractSingleString(raw);
  if (value === undefined) {
    if (defaultToAll) {
      return '전체';
    }
    throw new ValidationError('관광 유형을 선택해 주세요.');
  }
  if (value === '') {
    throw new ValidationError('유효하지 않은 관광 유형입니다.');
  }
  if (!(ALLOWED_TOURISM_TYPES as readonly string[]).includes(value)) {
    throw new ValidationError(
      `허용되지 않은 관광 유형입니다. (${ALLOWED_TOURISM_TYPES.join(', ')} 중에서 선택해 주세요.)`,
    );
  }
  return value as AllowedTourismType;
}

export function parseRegion(raw: unknown): AllowedRegion {
  const value = extractSingleString(raw);
  if (!value) {
    throw new ValidationError('지역을 선택해 주세요.');
  }
  if (!(ALLOWED_REGIONS as readonly string[]).includes(value)) {
    throw new ValidationError(
      `허용되지 않은 지역입니다. (${ALLOWED_REGIONS.join(', ')} 중에서 선택해 주세요.)`,
    );
  }
  return value as AllowedRegion;
}

export function parseRadiusKm(raw: unknown, defaultValue = 3): number {
  const value = extractSingleString(raw);
  if (value === undefined) {
    return defaultValue;
  }
  if (!POSITIVE_NUMBER_PATTERN.test(value)) {
    throw new ValidationError(
      `탐색 반경은 ${RADIUS_MIN_KM}km 이상 ${RADIUS_MAX_KM}km 이하의 양수여야 합니다.`,
    );
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < RADIUS_MIN_KM || num > RADIUS_MAX_KM) {
    throw new ValidationError(
      `탐색 반경은 ${RADIUS_MIN_KM}km 이상 ${RADIUS_MAX_KM}km 이하 범위로 입력해 주세요.`,
    );
  }
  return num;
}

export function parseTargetCount(raw: unknown, defaultValue = 3): number {
  const value = extractSingleString(raw);
  if (value === undefined) {
    return defaultValue;
  }
  if (!POSITIVE_INT_PATTERN.test(value)) {
    throw new ValidationError(
      `희망 추가 방문지 수는 ${TARGET_COUNT_MIN} 이상 ${TARGET_COUNT_MAX} 이하의 정수로 입력해 주세요.`,
    );
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num < TARGET_COUNT_MIN || num > TARGET_COUNT_MAX) {
    throw new ValidationError(
      `희망 추가 방문지 수는 ${TARGET_COUNT_MIN} 이상 ${TARGET_COUNT_MAX} 이하의 정수로 입력해 주세요.`,
    );
  }
  return num;
}

export function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}
