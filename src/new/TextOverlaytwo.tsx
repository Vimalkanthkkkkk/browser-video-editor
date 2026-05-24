import { useEffect, useRef, useState, useCallback } from "react";
import "../editor.css";
import { easingFunctions } from "../helpers";
import { useTimeline } from "./TimelineContext";
import { useLayerById, useLayers } from "./LayersContext";

export type Textprops = {
    layerId  : string;
    videoRef   : React.RefObject<HTMLVideoElement | null>;
    canvasRef  : React.RefObject<HTMLDivElement | null>;
    bgImageURL : string | null;
};

function TextOverlay({ layerId, videoRef, canvasRef, bgImageURL }: Textprops) {
    const layer = useLayerById(layerId);
    const {updateLayer} = useLayers();

    if(!layer) return null;

    const { subscribe, unsubscribe } = useTimeline();
    const overlayRef       = useRef<HTMLDivElement>(null);
    const textOverlayRef   = useRef<HTMLSpanElement>(null);
    const BackgroundBoxRef = useRef<HTMLDivElement>(null);

    const dragStartRef  = useRef({ x: 0, y: 0 });
    const hasMovedRef   = useRef(false);
    const isDraggingRef = useRef(false);

    const positionRef = useRef({
        x: (videoRef.current?.getBoundingClientRect().left ?? 0) + 10,
        y: (videoRef.current?.getBoundingClientRect().top  ?? 0) + 10,
    });

    const [isDragging, setIsDragging] = useState(false);

    const applyPosition = useCallback((x: number, y: number) => {
        positionRef.current = { x, y };
        if (overlayRef.current && videoRef.current) {
            const vr = videoRef.current.getBoundingClientRect();
            // translate from canvas top-left
            overlayRef.current.style.left      = "0px";
            overlayRef.current.style.top       = "0px";
            overlayRef.current.style.translate = `${x}px ${y}px`;
        }
    }, [videoRef]);

    useEffect(() => {
        applyPosition(positionRef.current.x, positionRef.current.y);
    }, []); 

    useEffect(() => {
        const snapshots = layer.snapshots;

        const onTick = (currentTime: number) => {
            if (snapshots.length < 2) return;
            for (let i = 0; i < snapshots.length - 1; i++) {
                const t0 = snapshots[i].time;
                const t1 = snapshots[i + 1].time;
                if (currentTime < t0 || currentTime > t1) continue;

                const raw    = (currentTime - t0) / (t1 - t0);
                const eased  = (easingFunctions[snapshots[i].ease] ?? ((x: number) => x))(
                    Math.min(Math.max(raw, 0), 1)
                );
                applyPosition(
                    snapshots[i].x + (snapshots[i + 1].x - snapshots[i].x) * eased,
                    snapshots[i].y + (snapshots[i + 1].y - snapshots[i].y) * eased,
                );
                return;
            }
        };

        subscribe(onTick);
        return () => unsubscribe(onTick);
    }, [layer.snapshots, subscribe, unsubscribe, applyPosition]);
    /*
    const handleMouseDown = (e: React.MouseEvent) => {
        e.preventDefault();
        hasMovedRef.current   = false;
        isDraggingRef.current = true;
        setIsDragging(true);
        //const r = textOverlayRef.current!.getBoundingClientRect();
        //dragStartRef.current = { x: e.clientX - r.left, y: e.clientY - r.top };
        const r = overlayRef.current!.getBoundingClientRect();
        dragStartRef.current = { x: e.clientX - r.left, y: e.clientY - r.top };
    };*/
    const handleMouseDown = (e: React.MouseEvent) => {
        e.preventDefault();
        hasMovedRef.current   = false;
        isDraggingRef.current = true;
        setIsDragging(true);
        const or = overlayRef.current!.getBoundingClientRect();
        const vr = videoRef.current!.getBoundingClientRect();
        // offset within the overlay element itself
        dragStartRef.current = {
            x: e.clientX - or.left,
            y: e.clientY - or.top,
        };
    };

    useEffect(() => {
        const onMove = (e: MouseEvent) => {
            if (!isDraggingRef.current || !videoRef.current || !textOverlayRef.current) return;
            hasMovedRef.current = true;
            const vr = videoRef.current.getBoundingClientRect();
            //const tr = textOverlayRef.current.getBoundingClientRect();
            const x = e.clientX - dragStartRef.current.x - vr.left;
            const y = e.clientY - dragStartRef.current.y - vr.top;
            applyPosition(
                Math.max(-overlayRef.current!.offsetWidth,  Math.min(x, vr.width)),
                Math.max(-overlayRef.current!.offsetHeight, Math.min(y, vr.height)),
            );
        };

        /*
        const onUp = () => {
            if (!isDraggingRef.current) return;
            isDraggingRef.current = false;
            setIsDragging(false);
            if (!hasMovedRef.current) return;
            const { x, y } = positionRef.current;
            setLayers(prev => prev.map(l =>
                l.id === textLayer.id ? { ...l, x, y } : l
            ));
        };
        */

        const handleMouseUp = () => {
            if (!isDraggingRef.current || !hasMovedRef.current) return;
            isDraggingRef.current = false;
            setIsDragging(false);
            if (!videoRef.current) return;
            const vr = videoRef.current.getBoundingClientRect();
            const or = overlayRef.current!.getBoundingClientRect();
            // position relative to video canvas top-left
            const x = or.left - vr.left;
            const y = or.top  - vr.top;
            updateLayer(layer.id, { x, y });
            applyPosition(x, y);
            //applyPosition(x + layer.x, y + layer.y);
        };
        
        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup",   handleMouseUp);
        return () => {
            window.removeEventListener("mousemove", onMove);
            window.removeEventListener("mouseup",   handleMouseUp);
        };
    }, [layer.id, applyPosition, videoRef]);

useEffect(() => {
    if (!layer) return;
    applyPosition(layer.x, layer.y);
}, [layer?.x, layer?.y]);
    const videoRect = videoRef.current?.getBoundingClientRect();
    const absX   = positionRef.current.x + layer.x;
    const absY   = positionRef.current.y + layer.y;
    const bgPosX = videoRect ? -(absX - videoRect.left) : 0;
    const bgPosY = videoRect ? -(absY - videoRect.top)  : 0;
    const isMidLeft      = layer.box.align === "mid-left";
    const isMidCenter    = layer.box.align === "mid-center";
    const isMidRight     = layer.box.align === "mid-right";
    const isTopCenter    = layer.box.align === "top-center";
    const isBottomCenter = layer.box.align === "bot-center";
    let translateValue   = "none";
    if (isMidLeft || isMidCenter || isMidRight || isTopCenter || isBottomCenter) {
        const bgW  = BackgroundBoxRef.current?.clientWidth  ?? 0;
        const bgH  = BackgroundBoxRef.current?.clientHeight ?? 0;
        const txtW = textOverlayRef.current?.clientWidth    ?? 0;
        const txtH = textOverlayRef.current?.clientHeight   ?? 0;
        let x = 0, y = 0;
        if (isMidCenter || isTopCenter || isBottomCenter) x = bgW / 2 - txtW / 2;
        else if (isMidRight) x = bgW - txtW;
        if (isMidLeft || isMidCenter || isMidRight) y = bgH / 2 - txtH / 2;
        else if (isBottomCenter) y = bgH - txtH;
        translateValue = `${x}px ${y}px`;
    }

    const hasMaskFile  = !!layer.makeKFs[0]?.file;
    const clipClass    = { "L → R": "Clip_lr", "R → L": "Clip_rl", "T → B": "Clip_tb", "B → T": "Clip_bt" }[layer.clipDir] ?? "";
    const alignClass   = { "top-right": "TopRight", "bot-left": "BottomLeft", "bot-right": "BottomRight" }[layer.box.align] ?? "TopLeft";
    const boxClipClass = { "L → R": "Clip_lr", "R → L": "Clip_rl", "T → B": "Clip_tb", "B → T": "Clip_bt" }[layer.box.clip] ?? "";

    return (
        <div
            ref={overlayRef}
            onMouseDown={handleMouseDown}
            className="Overlay"
            style={{
                willChange : "translate",
                opacity    : layer.opacity,
            }}
        >
            <div
                ref={BackgroundBoxRef}
                className={`Text_box ${layer.bgBox ? boxClipClass : ""}`}
                style={{
                    width          : `${layer.bgBox ? layer.box.w : 0}px`,
                    height         : `${layer.bgBox ? layer.box.h : 0}px`,
                    backgroundColor: layer.bgBox ? layer.box.boxColor : '',
                    opacity        : layer.box.boxOpacity,
                    borderRadius   : `${layer.box.radius}px`,
                }}
            />
            <span
                className={`strokeText ${isDragging && !layer.bgBox ? "Textdragging" : ""} ${alignClass} ${clipClass}`}
                style={{
                    fontSize             : `${layer.sizeKFs[0]?.size}px`,
                    translate            : translateValue,
                    WebkitTextStrokeWidth: `${layer.border.size}px`,
                    WebkitTextStrokeColor: typeof layer.border.ColororMask[0] === "string"
                        ? String(layer.border.ColororMask[0]) : "transparent",
                    color      : "transparent",
                    textShadow : `${layer.shadow.x}px ${layer.shadow.y}px 0px #${layer.shadow.color}`,
                    whiteSpace : layer.isMulti ? "pre" : "nowrap",
                }}
            >
                {layer.text}
            </span>
            <span
                ref={textOverlayRef}
                className={`fillText ${isDragging && !layer.bgBox ? "Textdragging" : ""} ${alignClass} ${clipClass}`}
                style={{
                    translate            : translateValue,
                    fontSize             : `${layer.sizeKFs[0].size}px`,
                    fontFamily           : layer.font,
                    color                : hasMaskFile ? "transparent" : layer.colorKFs[0].color,
                    WebkitTextFillColor  : hasMaskFile ? "transparent" : layer.colorKFs[0].color,
                    backgroundImage      : hasMaskFile && bgImageURL ? `url(${bgImageURL})` : "none",
                    backgroundSize       : hasMaskFile ? `${videoRect?.width}px ${videoRect?.height}px` : "auto",
                    backgroundPosition   : hasMaskFile ? `${bgPosX}px ${bgPosY}px` : "0 0",
                    WebkitBackgroundClip : hasMaskFile ? "text" : "unset",
                    backgroundClip       : hasMaskFile ? "text" : "unset",
                    whiteSpace           : layer.isMulti ? "pre" : "nowrap",
                }}
            >
                {layer.text}
            </span>
        </div>
    );
}

export default TextOverlay;