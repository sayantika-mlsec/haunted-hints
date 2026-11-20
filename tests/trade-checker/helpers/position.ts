export interface Position {
  readonly profile: unknown;
  readonly shares: unknown;
  readonly buyPrice: unknown;
  readonly sellPrice: unknown;
}

export function makePosition(args: {
  profile: unknown;
  shares: unknown;
  buyPrice: unknown;
  sellPrice: unknown;
}): Position {
  return {
    profile: args.profile,
    shares: args.shares,
    buyPrice: args.buyPrice,
    sellPrice: args.sellPrice,
  };
}
