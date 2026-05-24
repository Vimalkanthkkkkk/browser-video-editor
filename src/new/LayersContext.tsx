import {
    createContext, useContext, useRef, useCallback,
    useState, useEffect,
} from "react";
import type { TextLayer } from "../types";
import { createEmptyTextLayer } from "../helpers";

type LayersCtx = {
    getLayers     : () => TextLayer[];
    getLayer      : (id: string) => TextLayer | null;
    addLayer      : () => string;
    updateLayer   : (id: string, patch: Partial<TextLayer>) => void;
    removeLayer   : (id: string) => void;
    subscribe     : (fn: () => void) => void;
    unsubscribe   : (fn: () => void) => void;
    subscribeOne  : (id: string, fn: (l: TextLayer) => void) => void;
    unsubscribeOne: (id: string, fn: (l: TextLayer) => void) => void;
};


const Ctx = createContext<LayersCtx | null>(null);

export function LayersProvider({ children }: { children: React.ReactNode }) {
    const layersRef    = useRef<TextLayer[]>([]);
    const globalSubs   = useRef<Set<() => void>>(new Set());
    const perLayerSubs = useRef<Map<string, Set<(l: TextLayer) => void>>>(new Map());

    const notifyGlobal = () => globalSubs.current.forEach(fn => fn());

    const notifyLayer = (id: string) => {
        const layer = layersRef.current.find(l => l.id === id);
        if (!layer) return;
        perLayerSubs.current.get(id)?.forEach(fn => fn(layer));
    };

    const getLayers = useCallback(() => layersRef.current, []);
    const getLayer  = useCallback((id: string) =>
        layersRef.current.find(l => l.id === id) ?? null, []);

    const addLayer = useCallback((): string => {
        const layer = createEmptyTextLayer();
        layersRef.current = [...layersRef.current, layer];
        notifyGlobal();
        return layer.id;
    }, []);

    const updateLayer = useCallback((id: string, patch: Partial<TextLayer>) => {
        layersRef.current = layersRef.current.map(l =>
            l.id === id ? { ...l, ...patch } : l
        );
        notifyGlobal(); 
        notifyLayer(id);
    }, []);

    const removeLayer = useCallback((id: string) => {
        layersRef.current = layersRef.current.filter(l => l.id !== id);
        perLayerSubs.current.delete(id);
        notifyGlobal();
    }, []);

    const subscribe     = useCallback((fn: () => void) => { globalSubs.current.add(fn); }, []);
    const unsubscribe   = useCallback((fn: () => void) => { globalSubs.current.delete(fn); }, []);
    const subscribeOne  = useCallback((id: string, fn: (l: TextLayer) => void) => {
        if (!perLayerSubs.current.has(id)) perLayerSubs.current.set(id, new Set());
        perLayerSubs.current.get(id)!.add(fn);
    }, []);
    const unsubscribeOne = useCallback((id: string, fn: (l: TextLayer) => void) => {
        perLayerSubs.current.get(id)?.delete(fn);
    }, []);

    return (
        <Ctx.Provider value={{
            getLayers, getLayer,
            addLayer, updateLayer, removeLayer,
            subscribe, unsubscribe,
            subscribeOne, unsubscribeOne,
        }}>
            {children}
        </Ctx.Provider>
    );
}

export function useLayers() {
    const ctx = useContext(Ctx);
    if (!ctx) throw new Error("useLayers must be inside LayersProvider");
    return ctx;
}

export function useLayersState(): TextLayer[] {
    const { getLayers, subscribe, unsubscribe } = useLayers();
    const [, tick] = useState(0);

    useEffect(() => {
        const fn = () => tick(n => n + 1);
        subscribe(fn);
        return () => unsubscribe(fn);
    }, [subscribe, unsubscribe]);

    return getLayers();
}

export function useLayerById(id: string): TextLayer | null {
    const { getLayer, subscribeOne, unsubscribeOne } = useLayers();
    const [layer, setLayer] = useState<TextLayer | null>(() => getLayer(id));

    useEffect(() => {
        setLayer(getLayer(id));
        const fn = (l: TextLayer) => setLayer(l);
        subscribeOne(id, fn);
        return () => unsubscribeOne(id, fn);
    }, [id, getLayer, subscribeOne, unsubscribeOne]);

    return layer;
}

export function useSelectedLayer(selectedId: string | null): TextLayer | null {
    const { getLayer, subscribeOne, unsubscribeOne } = useLayers();
    const [layer, setLayer] = useState<TextLayer | null>(
        () => selectedId ? getLayer(selectedId) : null
    );
    const selectedIdRef = useRef(selectedId);
    selectedIdRef.current = selectedId;

    useEffect(() => {
        setLayer(selectedId ? getLayer(selectedId) : null);
    }, [selectedId, getLayer]);

    useEffect(() => {
        if (!selectedId) return;
        const fn = (l: TextLayer) => setLayer(l);
        subscribeOne(selectedId, fn);
        return () => unsubscribeOne(selectedId, fn);
    }, [selectedId, subscribeOne, unsubscribeOne]);
    return layer;
}