import { ccc } from "@ckb-ccc/core";
import { decimal, looksLikePudge } from "../../../../shared/pudge";

export async function POST(req: Request) {
  const reply = (body: object, status = 200) =>
    Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  const address = (await req.json().catch(() => null))?.address;
  if (typeof address !== "string" || !looksLikePudge(address))
    return reply(
      { error: "Enter a Pudge testnet address starting with ckt1." },
      400,
    );
  const client = ccc.ClientPublicTestnet.open({
    urls: ["https://testnet.ckb.dev/rpc"],
  });
  try {
    const parsed = await ccc.Address.fromString(address, client.value).catch(
      () => null,
    );
    if (!parsed || parsed.prefix !== "ckt")
      return reply(
        { error: "Invalid Pudge address. Check the checksum." },
        400,
      );
    const balance = await client.value.getBalance([parsed.script]);
    return reply({ balance: decimal(balance) });
  } catch {
    return reply({ error: "Could not reach Pudge. Refresh to retry." }, 503);
  } finally {
    await client.dispose();
  }
}
