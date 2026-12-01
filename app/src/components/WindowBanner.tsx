"use client";

import { useWallet } from "@/lib/wallet";
import { usePqStatus } from "@/lib/pqStatus";

/** Tells a connected person what to do in QoreX when the chain would refuse their transactions. */
export default function WindowBanner() {
  const { account } = useWallet();
  const status = usePqStatus(account);

  if (!account || !status || status === "error") return null;
  if (status.registered && status.live) return null;

  return (
    <div className="note" role="status">
      {!status.registered ? (
        <>
          <strong>One-time setup needed.</strong> This account has no post-quantum key yet. In QoreX, send a small
          transfer from this account to register one, then open an EVM access window.
        </>
      ) : (
        <>
          <strong>Open your window in QoreX.</strong> QoreChain only admits transactions while an EVM access window is
          live for your account. Open one in QoreX (Security settings), then come back. This banner clears by itself
          within about 30 seconds.
        </>
      )}
    </div>
  );
}
