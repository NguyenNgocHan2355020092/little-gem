import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";

export function useRemote<T>(path: string, initial: T) {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const revision = useRef(0);
  const load = useCallback(async () => {
    const current = ++revision.current;
    setLoading(true); setError("");
    try { const result = await api<T>(path); if (current === revision.current) setData(result); }
    catch (e) { if (current === revision.current) setError((e as Error).message); }
    finally { if (current === revision.current) setLoading(false); }
  }, [path]);
  useEffect(() => { void load(); return () => { revision.current++; }; }, [load]);
  return { data, loading, error, load };
}
export function RemoteState({ loading, error, empty, retry }: { loading: boolean; error: string; empty?: boolean; retry: () => void }) {
  if (loading) return <p role="status">Đang tải dữ liệu…</p>;
  if (error) return <div className="request-state" role="alert"><p>{error}</p><button onClick={retry}>Thử lại</button></div>;
  if (empty) return <p role="status">Chưa có dữ liệu.</p>;
  return null;
}
