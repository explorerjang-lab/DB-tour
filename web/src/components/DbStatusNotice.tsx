import { RefreshCw } from 'lucide-react';
import type { HealthResponse } from '../types/compass';

interface DbStatusNoticeProps {
  health: HealthResponse | null;
  loading: boolean;
  onRetry: () => void;
}

export function DbStatusNotice({ health, loading, onRetry }: DbStatusNoticeProps) {
  if (loading && !health) {
    return (
      <div className="rounded-lg border border-[#E4E0D8] bg-white px-5 py-4 text-sm text-[#525E58]">
        관광정보를 불러오는 중입니다...
      </div>
    );
  }

  if (health?.connected) {
    return null;
  }

  return (
    <section
      aria-live="polite"
      className="flex flex-col gap-4 rounded-lg border border-[#E5CECE] bg-[#FDF8F8] px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="space-y-1">
        <p className="text-sm font-semibold text-[#7F2323]">
          관광정보를 불러오지 못했습니다.
        </p>
        <p className="text-xs leading-relaxed text-[#6E4444]">
          일시적인 연결 지연이거나 서비스 준비 중일 수 있습니다. 잠시 후 다시 시도해 주세요.
        </p>
      </div>

      <button
        type="button"
        onClick={onRetry}
        disabled={loading}
        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-[#1B4332] bg-white px-3.5 py-2 text-xs font-medium text-[#1B4332] transition-colors hover:bg-[#1B4332] hover:text-white disabled:opacity-50 whitespace-nowrap"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
        다시 시도
      </button>
    </section>
  );
}
