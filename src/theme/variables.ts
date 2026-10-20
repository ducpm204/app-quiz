export function themeVariables(colors: Record<string, string>): Record<`--${string}`, string> {
  return Object.fromEntries(
    Object.entries(colors).map(([name, hex]) => [
      `--c-${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`,
      [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16)).join(' '),
    ]),
  );
}
