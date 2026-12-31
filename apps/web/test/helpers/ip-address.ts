export function createIpAddress(): string {
  const [a, b, c] = crypto.getRandomValues(new Uint8Array(3));

  return `10.${a}.${b}.${c}`;
}
