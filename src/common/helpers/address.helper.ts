export const compactAddressLines = (...lines: Array<string | undefined>): string[] =>
  lines.filter((line): line is string => Boolean(line));