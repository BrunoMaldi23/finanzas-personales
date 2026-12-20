export type LedgerEffect = { type: "income" | "expense" | "transfer" | "adjustment"; amount: number; from: string; to?: string };
export function accountDeltas(effect: LedgerEffect): Map<string, number> {
  const result = new Map<string, number>();
  const fromDelta = effect.type === "income" || effect.type === "adjustment" ? effect.amount : -effect.amount;
  result.set(effect.from, fromDelta);
  if (effect.type === "transfer" && effect.to) result.set(effect.to, effect.amount);
  return result;
}
export function reverseDeltas(effect: LedgerEffect): Map<string, number> { return new Map([...accountDeltas(effect)].map(([id, amount]) => [id, -amount])); }
