import * as d3 from "d3";

const timeUnits = [
  ["second", 1],
  ["minute", 60],
  ["hour", 3_600],
  ["day", 86_400],
] as const;
const timeUnitForAge = d3.scaleThreshold<number, (typeof timeUnits)[number]>(
  timeUnits.slice(1).map(([, seconds]) => seconds),
  timeUnits,
);
const relativeTime = new Intl.RelativeTimeFormat(undefined, {
  numeric: "always",
  style: "short",
});

export function formatRelativeTime(timestamp: number, now: number) {
  const seconds = (timestamp - now) / 1_000;
  if (Number.isNaN(seconds)) return "Time unavailable";

  const [unit, secondsPerUnit] = timeUnitForAge(Math.abs(seconds));
  return relativeTime.format(Math.trunc(seconds / secondsPerUnit), unit);
}
