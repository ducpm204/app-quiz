export function apiTimeout(value: string | undefined): number {
  const timeout = Number(value);
  return Number.isInteger(timeout) && timeout > 0 && timeout <= 120000 ? timeout : 15000;
}
