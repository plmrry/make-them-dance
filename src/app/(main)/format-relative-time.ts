const timeUnits = [
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
  ["second", 1],
] as const;
const relativeTime = new Intl.RelativeTimeFormat(undefined, {
  numeric: "always",
  style: "short",
});

export function formatRelativeTime(timestamp: number, now: number) {
  const seconds = (timestamp - now) / 1_000;
  if (Number.isNaN(seconds)) return "Time unavailable";

  const age = Math.abs(seconds);
  const [unit, secondsPerUnit] = timeUnits.find(([, size]) => age >= size) ?? [
    "second",
    1,
  ];
  return relativeTime.format(Math.trunc(seconds / secondsPerUnit), unit);
}
