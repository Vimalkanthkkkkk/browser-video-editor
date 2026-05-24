import { useCallback, useEffect, useRef, useState, memo } from "react";
import type { field } from "../types";
import { MultipleCapsuleLeft, MultipleCapsuleRight, SingleCapsuleLeft, SingleCapsuleRight } from "../helpers";
import { useLayerById, useLayers } from "./LayersContext";

export function GripHandle({ side }: { side: "L" | "R" }) {
    return (
        <svg width="10" height="28" viewBox="0 0 10 28" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: "block" }}>
            {side === "L"
                ? <path d="M8 2 Q2 2 2 8 L2 20 Q2 26 8 26" stroke="rgba(255,255,255,0.9)" strokeWidth="1.5" fill="rgba(0,0,0,0.55)" strokeLinecap="round"/>
                : <path d="M2 2 Q8 2 8 8 L8 20 Q8 26 2 26" stroke="rgba(255,255,255,0.9)" strokeWidth="1.5" fill="rgba(0,0,0,0.55)" strokeLinecap="round"/>
            }
            <circle cx="5" cy="10" r="1.2" fill="rgba(255,255,255,0.85)"/>
            <circle cx="5" cy="14" r="1.2" fill="rgba(255,255,255,0.85)"/>
            <circle cx="5" cy="18" r="1.2" fill="rgba(255,255,255,0.85)"/>
        </svg>
    );
}

type RowProps = {
    translateX : number;
    scaleX     : number;
    baseWidth  : number;
    top        : string;
    children  ?: React.ReactNode;
    style     ?: React.CSSProperties;
    onLeftDown : (e: React.MouseEvent<HTMLDivElement>) => void;
    onRightDown: (e: React.MouseEvent<HTMLDivElement>) => void;
};

export const CapsuleRow = memo(function CapsuleRow({
    translateX, scaleX, baseWidth, top, children, style, onLeftDown, onRightDown
}: RowProps) {
    const HANDLE_W  = 10;
    const barLeft   = translateX + 4;
    const barWidth  = scaleX * baseWidth;
    const handleTop = `calc(${top} + 1px)`;
    return (
        <>
            <div style={{
                position: "absolute", width: `${baseWidth}px`, height: "5vh",
                borderRadius: "2px", top, left: 0,
                translate: `${translateX}px 0px`, scale: `${scaleX} 1`,
                transformOrigin: "left center", display: "flex",
                alignItems: "center", justifyContent: "center",
                overflow: "hidden", ...style,
            }}>
                {children}
            </div>
            <div onMouseDown={onLeftDown} style={{
                position: "absolute", translate: `${barLeft - HANDLE_W / 2 + 4}px`,
                top: handleTop, width: `${HANDLE_W}px`, height: "5vh",
                display: "flex", alignItems: "center", cursor: "ew-resize",
                zIndex: 20, userSelect: "none",
            }}>
                <GripHandle side="L"/>
            </div>
            <div onMouseDown={onRightDown} style={{
                position: "absolute", translate: `${barLeft + barWidth - HANDLE_W - 6}px`,
                top: handleTop, width: `${HANDLE_W}px`, height: "5vh",
                display: "flex", alignItems: "center", cursor: "ew-resize",
                zIndex: 20, userSelect: "none",
            }}>
                <GripHandle side="R"/>
            </div>
        </>
    );
});

type CapsuleProps = {
    layerId       : string;
    //setLayers    : React.Dispatch<React.SetStateAction<TextLayer[]>>;
    id           : number;
    selectedLayer: string | null;
    AnotherRef   : React.RefObject<HTMLDivElement | null>;
    FullpanelW   : { TotalDur: number; PixelPerSec: number };
};

function CapsuleTwo({ layerId, AnotherRef, selectedLayer, FullpanelW }: CapsuleProps) {
    const layers = useLayerById(layerId);  
    const { updateLayer } = useLayers(); 
    if(!layers) return null;
    const abortRef     = useRef<AbortController | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const [Text,      setTextobj]  = useState<{id : number , scaleX: number; translateX: number }>({id : 0 , scaleX: 1, translateX: 0 });
    const [Color,    setColorobj]  = useState<Array<field>>([]);
    const [Mask,      setMaskobj]  = useState<Array<field>>([]);
    const [Size,      setSizeobj]  = useState<Array<field>>([{ id: 0, scaleX: 1, translateX: 0 }]);
    const [Border,  setBorderobj]  = useState<Array<field>>([{ id: 0, scaleX: 1, translateX: 0 }]);

    const TextRef       = useRef(Text);  TextRef.current  = Text;
    const ColorRef      = useRef(Color); ColorRef.current = Color;
    const MaskRef       = useRef(Mask);  MaskRef.current  = Mask;
    const SizeRef       = useRef(Size);  SizeRef.current  = Size;
    const BrdRef       = useRef(Border);  BrdRef.current  = Border;
    const FullpanelWRef = useRef(FullpanelW); FullpanelWRef.current = FullpanelW;
    const layersRef     = useRef(layers);     layersRef.current     = layers;

    const BASE_WIDTH = 200;

    const TimeUpdate = useCallback((type: string, id: number) => {
        const fw          = FullpanelWRef.current;
        const parentWidth = fw.PixelPerSec * fw.TotalDur;
        const totalDur    = fw.TotalDur;
        const lyr         = layersRef.current;
        if (!lyr || !parentWidth) return;
        const toTime = (translateX: number, scaleX: number) => ({
            start: (translateX / parentWidth) * totalDur,
            end  : ((translateX + scaleX * BASE_WIDTH) / parentWidth) * totalDur,
        });

        if (type === "Text") {
            const times = toTime(TextRef.current.translateX, TextRef.current.scaleX);
            console.log(`Text : start = ${times.start} , end = ${times.end}`);
            //setLayers(prev => prev.map(item =>item.id === lyr.id ? { ...item, ...times } : item));
            updateLayer(layers.id, { start: times.start, end: times.end });
        }
        if (type === "Color") {
            const c     = ColorRef.current[id];
            const times = toTime(c.translateX, c.scaleX);
            console.log(`Color : start = ${times.start} , end = ${times.end}`);
            //setLayers(prev => prev.map(item =>item.id !== lyr.id ? item : {...item,colorKFs: item.colorKFs.map((k, i) => i === id ? { ...k, ...times } : k),}));
            //updateLayer(layers.id , {...times});
            updateLayer(layers.id, {
                colorKFs: layersRef.current.colorKFs.map((k, i) =>
                    i === id ? { ...k, ...times } : k
                ),
            });
        }
        if (type === "Mask") {
            const m     = MaskRef.current[id];
            const times = toTime(m.translateX, m.scaleX);
            console.log(`Mask : start = ${times.start} , end = ${times.end}`);
            //setLayers(prev => prev.map(item =>item.id !== lyr.id ? item : {...item,makeKFs: item.makeKFs.map((k, i) => i === id ? { ...k, ...times } : k),}));
            //updateLayer(layers.id , {...times});
            updateLayer(layers.id, {
                makeKFs: layersRef.current.makeKFs.map((k, i) =>
                    i === id ? { ...k, ...times } : k
                ),
            });
        }
        if (type === "Size") {
            const s     = SizeRef.current[id];
            const times = toTime(s.translateX, s.scaleX);
            console.log(`Size : start = ${times.start} , end = ${times.end}`);
            //setLayers(prev => prev.map(item =>item.id !== lyr.id ? item : {...item,sizeKFs: item.sizeKFs.map((k, i) => i === id ? { ...k, ...times } : k), // fixed: was sizeKFS}));
            //updateLayer(layers.id , {...times});
            updateLayer(layers.id, {
                sizeKFs: layersRef.current.sizeKFs.map((k, i) =>
                    i === id ? { ...k, ...times } : k
                ),
            });
        }
        if (type === "Brd") {
            const b     = BrdRef.current[id];
            const times = toTime(b.translateX, b.scaleX);
            console.log(`Border : start = ${times.start} , end = ${times.end}`);
            //setLayers(prev => prev.map(item =>item.id !== lyr.id ? item : {...item,sizeKFs: item.sizeKFs.map((k, i) => i === id ? { ...k, ...times } : k), // fixed: was sizeKFS}));
            //updateLayer(layers.id , {...times});
            updateLayer(layers.id, {
                border: {
                    ...layersRef.current.border,
                    ...times
                },
            });
        }
    }, [updateLayer , layers]);

    useEffect(() => {
        if (!layers?.colorKFs) return;
        setColorobj(prev => layers.colorKFs.map((_, i) => {
            if (prev[i]) return prev[i];
            return { id: i, scaleX: 1, translateX: (prev[i-1]?.translateX ?? 0) + BASE_WIDTH * (prev[i-1]?.scaleX ?? 0) };
        }));
    }, [layers?.colorKFs]);

    useEffect(() => {
        if (!layers?.sizeKFs) return;
        setSizeobj(prev => layers.sizeKFs.map((_, i) => {
            if (prev[i]) return prev[i];
            return { id: i, scaleX: 1, translateX: (prev[i-1]?.translateX ?? 0) + BASE_WIDTH * (prev[i-1]?.scaleX ?? 0) };
        }));
    }, [layers?.sizeKFs]);

    useEffect(() => {
        if (!layers?.makeKFs) return;
        setMaskobj(prev => layers.makeKFs.map((_, i) => {
            if (prev[i]) return prev[i];
            return { id: i, scaleX: 1, translateX: (prev[i-1]?.translateX ?? 0) + BASE_WIDTH * (prev[i-1]?.scaleX ?? 0) };
        }));
    }, [layers?.makeKFs]);

    useEffect(() => {
        if (!layers?.border.ColororMask) return;
        setBorderobj(prev => layers.border.ColororMask.map((_, i) => {
            if (prev[i]) return prev[i];
            return { id: i, scaleX: 1, translateX: (prev[i-1]?.translateX ?? 0) + BASE_WIDTH * (prev[i-1]?.scaleX ?? 0) };
        }));
    }, [layers?.makeKFs]);

    const panelW   = FullpanelW.PixelPerSec * FullpanelW.TotalDur;
    const totalDur = FullpanelW.TotalDur;
    const hasColor = (layers?.colorKFs?.length ?? 0) > 0;
    const hasMask  = (layers?.makeKFs?.length  ?? 0) > 0;

    const onTextLeft = useCallback((e: React.MouseEvent<HTMLDivElement>) =>
        SingleCapsuleLeft({ e, abortRef, obj: Text, setobj: setTextobj, containerRef, AnotherRef,
            baseWidth: BASE_WIDTH, type: "Text", FullpanelW: panelW, duration: totalDur, TimeUpdate }),
    [Text, panelW, totalDur, TimeUpdate, AnotherRef]);

    const onTextRight = useCallback((e: React.MouseEvent<HTMLDivElement>) =>
        SingleCapsuleRight({ e, abortRef, obj: Text, setobj: setTextobj, containerRef, AnotherRef,
            baseWidth: BASE_WIDTH, type: "Text", FullpanelW: panelW, duration: totalDur, TimeUpdate }),
    [Text, panelW, totalDur, TimeUpdate, AnotherRef]);

    if (selectedLayer !== layers?.id) return null;

    return (
        <div className="Parent" ref={containerRef} style={{ position: "relative", top: "16px" }}>

            <CapsuleRow
                translateX  = {Text.translateX}
                scaleX      = {Text.scaleX}
                baseWidth   = {BASE_WIDTH}
                top         = "0px"
                style       = {{ backgroundColor: "aqua", zIndex: 10 }}
                onLeftDown  = {onTextLeft}
                onRightDown = {onTextRight}
            />

            {layers?.colorKFs && Color.length === layers.colorKFs.length &&
                layers.colorKFs.map((clr, id) => {
                    const onL = (e: React.MouseEvent<HTMLDivElement>) =>
                        MultipleCapsuleRight({ e, id, abortRef, obj: Color, setobj: setColorobj,
                            containerRef, AnotherRef, baseWidth: BASE_WIDTH, type: "Color",
                            FullpanelW: panelW, TimeUpdate });
                    const onR = (e: React.MouseEvent<HTMLDivElement>) =>
                        MultipleCapsuleLeft({ e, id, abortRef, obj: Color, setobj: setColorobj,
                            containerRef, AnotherRef, baseWidth: BASE_WIDTH, type: "Color",
                            FullpanelW: panelW, TimeUpdate });
                    return (
                        <CapsuleRow
                            key         = {id}
                            translateX  = {Color[id].translateX}
                            scaleX      = {Color[id].scaleX}
                            baseWidth   = {BASE_WIDTH}
                            top         = "calc(1 * 6vh)"
                            style       = {{ backgroundColor: clr.color }}
                            onLeftDown  = {onL}
                            onRightDown = {onR}
                        />
                    );
                })
            }

            {layers?.makeKFs && Mask.length === layers.makeKFs.length &&
                layers.makeKFs.map((_, id) => {
                    const row = hasColor ? 2 : 1;
                    const onL = (e: React.MouseEvent<HTMLDivElement>) =>
                        MultipleCapsuleRight({ e, id, abortRef, obj: Mask, setobj: setMaskobj,
                            containerRef, baseWidth: BASE_WIDTH, type: "Mask",
                            FullpanelW: panelW, TimeUpdate });
                    const onR = (e: React.MouseEvent<HTMLDivElement>) =>
                        MultipleCapsuleLeft({ e, id, abortRef, obj: Mask, setobj: setMaskobj,
                            containerRef, baseWidth: BASE_WIDTH, type: "Mask",
                            FullpanelW: panelW, TimeUpdate });
                    return (
                        <CapsuleRow
                            key         = {id}
                            translateX  = {Mask[id].translateX}
                            scaleX      = {Mask[id].scaleX}
                            baseWidth   = {BASE_WIDTH}
                            top         = {`calc(${row} * 6vh)`}
                            style       = {{ backgroundColor: "green" }}
                            onLeftDown  = {onL}
                            onRightDown = {onR}
                        />
                    );
                })
            }

            {layers?.sizeKFs?.map((siz, id) => {
                if (!Size[id]) return null;
                const row = (hasColor ? 1 : 0) + (hasMask ? 1 : 0) + 1;
                const onL = (e: React.MouseEvent<HTMLDivElement>) =>
                    MultipleCapsuleRight({ e, id, abortRef, obj: Size, setobj: setSizeobj,
                        containerRef, baseWidth: BASE_WIDTH, type: "Size",
                        FullpanelW: panelW, TimeUpdate });
                const onR = (e: React.MouseEvent<HTMLDivElement>) =>
                    MultipleCapsuleLeft({ e, id, abortRef, obj: Size, setobj: setSizeobj,
                        containerRef, baseWidth: BASE_WIDTH, type: "Size",
                        FullpanelW: panelW, TimeUpdate });
                return (
                    <CapsuleRow
                        key         = {id}
                        translateX  = {Size[id].translateX}
                        scaleX      = {Size[id].scaleX}
                        baseWidth   = {BASE_WIDTH}
                        top         = {`calc(${row} * 6vh)`}
                        style       = {{ backgroundColor: "yellow" }}
                        onLeftDown  = {onL}
                        onRightDown = {onR}
                    >
                        <h2 className="field_text">{siz.size}</h2>
                    </CapsuleRow>
                );
            })}

            {layers?.border?.ColororMask.map((brd, id) => {
                if (!Border[id]) return null;
                const isColor = typeof brd === "string";
                const onL = (e: React.MouseEvent<HTMLDivElement>) =>
                    MultipleCapsuleRight({ e, id, abortRef, obj: Border, setobj: setBorderobj,
                        containerRef, baseWidth: BASE_WIDTH, type: "Brd",
                        FullpanelW: panelW, TimeUpdate });
                const onR = (e: React.MouseEvent<HTMLDivElement>) =>
                    MultipleCapsuleLeft({ e, id, abortRef, obj: Border, setobj: setBorderobj,
                        containerRef, baseWidth: BASE_WIDTH, type: "Brd",
                        FullpanelW: panelW, TimeUpdate });
                return (
                    <CapsuleRow
                        key         = {id}
                        translateX  = {Border[id].translateX}
                        scaleX      = {Border[id].scaleX}
                        baseWidth   = {BASE_WIDTH}
                        top         = {`calc(${3} * 6vh)`}
                        style       = {{ backgroundColor: `${isColor ? brd : 'purple'}` }}
                        onLeftDown  = {onL}
                        onRightDown = {onR}
                    >
                        <h2 className="field_text">{isColor ? brd : brd.name}</h2>
                    </CapsuleRow>
                );
            })}


        </div>
    );
}

export default CapsuleTwo;