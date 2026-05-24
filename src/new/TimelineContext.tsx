import {
    createContext, useContext, useRef, useCallback,
    useEffect, type ReactNode
} from "react";

type Subscriber = (currentTime: number, playheadX: number) => void;

type TimelineContextType = {
    currentTimeRef  : React.RefObject<number>;
    playheadXRef    : React.RefObject<number>;
    pixelsPerSecRef : React.RefObject<number>;
    registerRefs: (
        videoRefs      : React.RefObject<(HTMLVideoElement | null)[]>,
        activeIdxRef   : React.RefObject<number>,
        clipStartsRef  : React.RefObject<number[]>,
    ) => void;
    syncVideoElements: () => void;
    notify: (currentTime: number, playheadX: number) => void;
    subscribe   : (fn: Subscriber) => void;
    unsubscribe : (fn: Subscriber) => void;
};

const TimelineContext = createContext<TimelineContextType | null>(null);

export function TimelineProvider({ children }: { children: ReactNode }) {
    const currentTimeRef  = useRef(0);
    const playheadXRef    = useRef(0);
    const pixelsPerSecRef = useRef(0);
    const subscribers     = useRef<Set<Subscriber>>(new Set());
    const rafIdRef        = useRef<number>(0);

    const videoRefsRef    = useRef<React.RefObject<(HTMLVideoElement | null)[]> | null>(null);
    const activeIdxRef    = useRef<React.RefObject<number> | null>(null);
    const clipStartsRef   = useRef<React.RefObject<number[]> | null>(null);
    const listenerFns     = useRef<Map<HTMLVideoElement, () => void>>(new Map());

    const notifyAll = (currentTime: number, playheadX: number) => {
        currentTimeRef.current = currentTime;
        playheadXRef.current   = playheadX;
        subscribers.current.forEach(fn => fn(currentTime, playheadX));
    };

    const notify = useCallback((currentTime: number, playheadX: number) => {
        notifyAll(currentTime, playheadX);
    }, []);

    const stopRAF = useCallback(() => {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
    }, []);

    const startRAF = useCallback(() => {
        if (rafIdRef.current) return;

        const tick = () => {
            const idx  = activeIdxRef.current?.current ?? 0;
            const vid  = videoRefsRef.current?.current[idx];

            if (!vid || vid.paused || vid.ended) {
                rafIdRef.current = 0;
                return;
            }
            const clipStart   = clipStartsRef.current?.current[idx] ?? 0;
            const currentTime = clipStart + vid.currentTime;
            const playheadX   = currentTime * pixelsPerSecRef.current;

            notifyAll(currentTime, playheadX);
            rafIdRef.current = requestAnimationFrame(tick);
        };

        rafIdRef.current = requestAnimationFrame(tick);
    }, []);

    const registerRefs = useCallback((
        vRefs  : React.RefObject<(HTMLVideoElement | null)[]>,
        aIdx   : React.RefObject<number>,
        cStarts: React.RefObject<number[]>,
    ) => {
        videoRefsRef.current  = vRefs;
        activeIdxRef.current  = aIdx;
        clipStartsRef.current = cStarts;
    }, []);

    const syncVideoElements = useCallback(() => {
        const vids = videoRefsRef.current?.current ?? [];
        listenerFns.current.forEach((cleanup, vid) => {
            if (!vids.includes(vid)) {
                cleanup();
                listenerFns.current.delete(vid);
            }
        });

        vids.forEach(vid => {
            if (!vid || listenerFns.current.has(vid)) return;
            const onPlay  = () => startRAF();
            const onPause = () => stopRAF();
            const onEnded = () => stopRAF();
            vid.addEventListener("play",  onPlay);
            vid.addEventListener("pause", onPause);
            vid.addEventListener("ended", onEnded);
            listenerFns.current.set(vid, () => {
                vid.removeEventListener("play",  onPlay);
                vid.removeEventListener("pause", onPause);
                vid.removeEventListener("ended", onEnded);
            });
        });
    }, [startRAF, stopRAF]);

    const subscribe   = useCallback((fn: Subscriber) => { subscribers.current.add(fn); }, []);
    const unsubscribe = useCallback((fn: Subscriber) => { subscribers.current.delete(fn); }, []);

    useEffect(() => () => {
        stopRAF();
        listenerFns.current.forEach(fn => fn());
    }, [stopRAF]);

    return (
        <TimelineContext.Provider value={{
            currentTimeRef, playheadXRef, pixelsPerSecRef,
            registerRefs, syncVideoElements,
            notify, subscribe, unsubscribe,
        }}>
            {children}
        </TimelineContext.Provider>
    );
}

export function useTimeline() {
    const ctx = useContext(TimelineContext);
    if (!ctx) throw new Error("useTimeline must be inside TimelineProvider");
    return ctx;
}