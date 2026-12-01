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
          <strong>One-time setup needed.</strong> This account has no post-quantum key yet. In QoreX, open your
          account and choose <em>Use Ethereum account</em> (coin 60). Send some QOR to the address it shows, then send a
          transaction from it. That activates your ML-DSA-87 key. After that, open an EVM access window.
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
