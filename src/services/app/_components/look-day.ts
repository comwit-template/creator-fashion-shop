import { weekday } from "@/lib/commerce";

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
/** '2026-12-25' 를 큰 숫자, 달, 요일로 나눈다. 날짜를 적지 않은 사진이면 null. */
export function lookDay(day: string | undefined) {
  if (!day) return null;
  const [, month, date] = day.split("-").map(Number);
  return {
    date: String(date),
    month: MONTHS[month - 1],
    label: `${month}월 ${date}일 ${weekday(day)}요일`,
  };
}
