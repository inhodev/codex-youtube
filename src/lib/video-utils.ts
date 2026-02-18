export function formatViews(value: number) {
  return new Intl.NumberFormat("ko-KR", { notation: "compact" }).format(value);
}

export function formatDate(value: string | null) {
  if (!value) return "날짜 정보 없음";
  const date = new Date(value);
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatDuration(totalSec: number | null) {
  if (!totalSec) return "길이 정보 없음";
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
