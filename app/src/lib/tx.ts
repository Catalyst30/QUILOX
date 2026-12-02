"use client";

import { useCallback, useState } from "react";
import type { Abi, Address, Hash } from "viem";
import { publicClient, walletClient } from "./clients";
import { friendlyError } from "./format";
import { useWallet } from "./wallet";

export type TxState = { status: "idle" | "signing" | "confirming" | "done" | "error"; message?: string; hash?: Hash };

/** Send a contract write, wait for the receipt, and surface a readable result. */
export function useTx() {
  const { account, connect } = useWallet();
  const [state, setState] = useState<TxState>({ status: "idle" });

  const send = useCallback(
    async (req: {
      address: Address;
      abi: Abi;
      functionName: string;
      args?: readonly unknown[];
      value?: bigint;
      done?: string;
    }) => {
      try {
        if (!account) {
          await connect();
          throw new Error("Connect your wallet, then try again.");
        }
        setState({ status: "signing" });
        const wc = walletClient(account);
        // Simulating first surfaces custom-error names before the wallet prompt.
        await publicClient.simulateContract({ ...req, account } as never);
        const hash = await wc.writeContract({ ...req, account, chain: wc.chain } as never);
        setState({ status: "confirming", hash });
        const receipt = await publicClient.waitForTransactionReceipt({ hash });
        if (receipt.status !== "success") throw new Error("The transaction was included but reverted.");
        setState({ status: "done", hash, message: req.done ?? "Confirmed." });
        return hash;
      } catch (e) {
        console.error("Quilox transaction error:", e);
        setState({ status: "error", message: friendlyError(e) });
        return undefined;
      }
    },
    [account, connect],
  );

  return { state, send, busy: state.status === "signing" || state.status === "confirming" };
}
