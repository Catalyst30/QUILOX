import type { TxState } from "@/lib/tx";
import { EXPLORER_URL } from "@/lib/config";

export default function TxNote({ state }: { state: TxState }) {
  if (state.status === "idle") return null;
  const link = state.hash ? (
    <>
      {" "}
      <a href={`${EXPLORER_URL}/tx/${state.hash}`} target="_blank" rel="noreferrer">View transaction</a>
    </>
  ) : null;
  if (state.status === "signing") return <div className="note" role="status">Confirm the transaction in your wallet…</div>;
  if (state.status === "confirming") return <div className="note" role="status">Waiting for the chain to confirm…{link}</div>;
  if (state.status === "done") return <div className="note ok" role="status">{state.message}{link}</div>;
  return <div className="note" role="alert">{state.message}</div>;
}
