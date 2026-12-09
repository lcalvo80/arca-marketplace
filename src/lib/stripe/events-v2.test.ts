import { describe, expect, it, vi } from "vitest";
import { handleV2Notification } from "./events-v2";

describe("handleV2Notification (VEN-01)", () => {
  it("vuelve a leer la cuenta cuando cambia una capacidad", async () => {
    const sync = vi.fn().mockResolvedValue(undefined);
    const out = await handleV2Notification(
      {
        id: "evt_1",
        type: "v2.core.account[configuration.recipient].capability_status_updated",
        related_object: { id: "acct_9", type: "v2.core.account" },
      },
      sync,
    );
    expect(sync).toHaveBeenCalledWith("acct_9");
    expect(out.status).toBe("synced");
  });

  it("ignora otros avisos o los que no traen cuenta", async () => {
    const sync = vi.fn();
    expect(
      (
        await handleV2Notification(
          { id: "e", type: "v2.money_management.x" },
          sync,
        )
      ).status,
    ).toBe("ignored");
    expect(
      (
        await handleV2Notification(
          {
            id: "e",
            type: "v2.core.account.updated",
            related_object: { id: "pi_1", type: "x" },
          },
          sync,
        )
      ).status,
    ).toBe("ignored");
    expect(sync).not.toHaveBeenCalled();
  });

  it("si falla la lectura, el error sube para que Stripe reintente", async () => {
    const sync = vi.fn().mockRejectedValue(new Error("caído"));
    await expect(
      handleV2Notification(
        {
          id: "e",
          type: "v2.core.account.updated",
          related_object: { id: "acct_1", type: "v2.core.account" },
        },
        sync,
      ),
    ).rejects.toThrow("caído");
  });
});
