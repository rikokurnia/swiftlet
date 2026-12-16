export const explorer = "https://pudge.explorer.nervos.org";
export const faucet = "https://faucet.nervos.org/";
export const short = (value: string) =>
  value.slice(0, 8) + "…" + value.slice(-5);
export const looksLikePudge = (value: string) =>
  /^ckt1[a-z0-9]{40,490}$/.test(value);

export function shannons(value: string) {
  if (!/^\d{1,12}(?:\.\d{1,8})?$/.test(value))
    throw Error("Use a CKB amount with up to eight decimal places.");
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole + fraction.padEnd(8, "0"));
}

export function decimal(value: bigint) {
  return (
    (value / 100000000n).toString() +
    ("." + (value % 100000000n).toString().padStart(8, "0")).replace(
      /\.?0+$/,
      "",
    )
  );
}
