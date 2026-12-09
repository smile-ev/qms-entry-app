import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { EntryStore, FlowDoc, MachDoc, StructDoc } from "../types";
import { loadStore, saveStore } from "../storage/seed";

interface StoreContextValue {
  ready: boolean;
  store: EntryStore;
  updateFlow: (doc: FlowDoc) => void;
  updateStruct: (doc: StructDoc) => void;
  updateMach: (doc: MachDoc) => void;
  getFlow: (id: string) => FlowDoc | undefined;
  getStruct: (id: string) => StructDoc | undefined;
  getMach: (id: string) => MachDoc | undefined;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [store, setStore] = useState<EntryStore>({ flows: [], structs: [], machs: [] });

  useEffect(() => {
    setStore(loadStore());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    saveStore(store);
  }, [store, ready]);

  const stamp = () => new Date().toISOString();

  const updateFlow = useCallback((doc: FlowDoc) => {
    setStore((s) => ({
      ...s,
      flows: s.flows.map((f) => (f.id === doc.id ? { ...doc, updatedAt: stamp() } : f)),
    }));
  }, []);

  const updateStruct = useCallback((doc: StructDoc) => {
    setStore((s) => ({
      ...s,
      structs: s.structs.map((f) => (f.id === doc.id ? { ...doc, updatedAt: stamp() } : f)),
    }));
  }, []);

  const updateMach = useCallback((doc: MachDoc) => {
    setStore((s) => ({
      ...s,
      machs: s.machs.map((f) => (f.id === doc.id ? { ...doc, updatedAt: stamp() } : f)),
    }));
  }, []);

  const value = useMemo(
    () => ({
      ready,
      store,
      updateFlow,
      updateStruct,
      updateMach,
      getFlow: (id: string) => store.flows.find((f) => f.id === id),
      getStruct: (id: string) => store.structs.find((f) => f.id === id),
      getMach: (id: string) => store.machs.find((f) => f.id === id),
    }),
    [ready, store, updateFlow, updateStruct, updateMach],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore outside StoreProvider");
  return ctx;
}