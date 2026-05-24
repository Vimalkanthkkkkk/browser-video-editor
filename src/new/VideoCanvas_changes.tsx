import React, { useCallback, useEffect, useMemo, useRef, useState, memo } from "react"
import "../editor.css"
import { GripHandle } from "./Capsuletwo";
import TextEditPanel from "../Panel";
import { SingleCapsuleLeft, SingleCapsuleRight } from "../helpers";
import TextOverlayTwo from "./TextOverlaytwo";
import { useTimeline } from "./TimelineContext";
import CapsuleTwo, { CapsuleRow } from "./Capsuletwo";
import { useLayers } from "./LayersContext";
import {  type ClipEntry } from "../types";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";
import type { field, ImageLayer, TextLayer } from "../types";
import ImageOverlay from "./ImageOverlay";
export type files = {
    id : number  ,
    scaleX : number,
    translateX : number,
    duration : number,
    hasAudio : boolean,
}
export function TimelineDragger() {
    return (
        <svg width="20" height="200" viewBox="0 250 60 100">
            <rect x="5" y="0" width="30" height="30" rx="6" fill="white" stroke="black" strokeWidth="2"/>
            <line x1="20" y1="30" x2="20" y2="790" stroke="white" strokeWidth="3"/>
        </svg>
    );
}
export function AddClipButton({ onFile, style }: {
    onFile: (file: File, url: string, duration: number , hasAudio : boolean) => void;
    style?: React.CSSProperties;
}) {
    return (
        <label className="vc-add-clip-btn" style={style}>
            Add clip
            <input type="file" accept="video/*" hidden onChange={e => {
                const file = e.target.files?.[0];
                if (!file) return;
                const url = URL.createObjectURL(file);
                const vid = document.createElement("video");
                vid.src = url;
                vid.onloadedmetadata = () => {
                    const hasAudio = ((vid as any).audioTracks?.length ?? 0) > 0 || (vid as any).mozHasAudio || Boolean((vid as any).webkitAudioDecodedByteCount);
                    onFile(file, url, vid.duration , hasAudio);
                }
                e.target.value = "";
            }}/>
        </label>
    );
}
const VideoLayer = memo(function VideoLayer({
    src, videoRef, onLoadedMetadata, style,
}: {
    src: string;
    videoRef: (el: HTMLVideoElement | null) => void;
    onLoadedMetadata?: () => void;
    style?: React.CSSProperties;
}) {
    return <video ref={videoRef} src={src} onLoadedMetadata={onLoadedMetadata} style={style}/>;
});
function VideoCanvasTwo() {
    const { registerRefs, syncVideoElements, notify, pixelsPerSecRef } = useTimeline();
    const { getLayers, addLayer } = useLayers();
    const abortRef          = useRef<AbortController | null>(null);
    const PanelRef          = useRef<HTMLDivElement>(null);
    const canvasRef         = useRef<HTMLDivElement>(null);
    const ClipsRef          = useRef<HTMLDivElement>(null);
    const clipStartsRef     = useRef<number[]>([0]);
    const videoRefs         = useRef<(HTMLVideoElement | null)[]>([]);
    const activeVideoRef    = useRef<HTMLVideoElement | null>(null);
    const inputVideoFileRef = useRef<File | null>(null);
    const mainVideoUrlRef   = useRef<string | null>(null);
    const currentClipIndexRef = useRef(0);
    const grabOffset        = useRef(0);
    const isDragging        = useRef(false);
    const playheadXRef      = useRef(0);
    const ffmpegRef = useRef(new FFmpeg());
    const [Files,         setFilesobj]    = useState<files[]>([]);
    const [type,          setType]        = useState<string>("");
    const [selectedId,    setSelectedId]  = useState<string | null>(null);
    const [tick,          setTick]        = useState(0);
    const [duration,      setDuration]    = useState(0);
    const [currentTime,   setCurrentTime] = useState(0);
    const [playheadX,     setPlayheadX]   = useState(10);
    const [zoom,          setZoom]        = useState(1);
    const [extraClips,    setExtraClips]  = useState<{ url: string; duration: number; file: File }[]>([]);
    const [activeClipIdx, setActiveClipIdx] = useState(0);
    const [bgImageURL,    setBgImageURL]  = useState<string | null>(null);
    const [mainVideoUrl,  setMainVideoUrl] = useState<string | null>(null);
    const [layerIds, setLayerIds] = useState<string[]>([]);
    const [imageLayers, setImageLayers] = useState<ImageLayer[]>([]);
    const [Img,    setImgobj]  = useState<Array<field>>([{id :0 , scaleX : 1 ,  translateX : 0}]);
    const imageLayersRef = useRef<ImageLayer[]>([]);
    const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
    const [isExporting, setIsExporting] = useState(false);
    const tickInterval   = 0.5;
    const panelWidth     = PanelRef.current?.clientWidth ?? 0;
    const totalDuration  = duration + extraClips.reduce((acc, c) => acc + c.duration, 0);
    const panelWidthZoomed = panelWidth * zoom;
    const pixelsPerSecond  = totalDuration ? panelWidthZoomed / totalDuration : 0;
    pixelsPerSecRef.current = pixelsPerSecond;
    const [ffmpegLoaded, setFfmpegLoaded] = useState(false);
    useEffect(() => {
        async function loadFFmpeg() {
            const ffmpeg = ffmpegRef.current;
            const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
            ffmpeg.on('log', ({ message }) => {
                console.log(`[FFmpeg Native Core] ${message}`);
            });

            console.log("[App] Initializing and downloading FFmpeg WASM Core layers...");
            
            try {
                await ffmpeg.load({
                    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
                    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
                });
                setFfmpegLoaded(true);
                console.log("[App] FFmpeg successfully loaded and armed.");
            } catch (err) {
                console.error("[App Error] FFmpeg core initialization failed:", err);
            }
        }
        loadFFmpeg();
    }, []);
    const Details = useMemo(() => ({
        TotalDur   : totalDuration,
        PixelPerSec: pixelsPerSecond,
    }), [totalDuration, pixelsPerSecond]);
    const onAdd = useCallback(() => {
        const id = addLayer();      
        setSelectedId(id);
        setType("Text");
        setLayerIds(prev => [...prev, id]);
    }, [addLayer]);
    useEffect(() => { imageLayersRef.current = imageLayers; }, [imageLayers ]);
    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        const newLayer: ImageLayer = {
            id: crypto.randomUUID(),
            file,
            url,
            x: 500, y: 200,
            width: 200, height: 150,
            start: 0, end: totalDuration,
            opacity: 1,
            snapshots: [],
        };
        setImageLayers(prev => {
            const updated = [...prev, newLayer];
            imageLayersRef.current = updated; 
            return updated;
        });
        setImgobj(prev => [
            ...prev,
            { id: prev.length, scaleX: 1, translateX: 0 }
        ]);
    };
    const formatTime = useCallback((s: number) => {
        const m   = Math.floor(s / 60);
        const sec = Math.floor(s % 60);
        return `${m}:${sec.toString().padStart(2, "0")}`;
    }, []);

    const switchToClip = useCallback((idx: number, seekTime: number) => {
        currentClipIndexRef.current = idx;
        setActiveClipIdx(idx);
        const vid = videoRefs.current[idx];
        if (vid) { activeVideoRef.current = vid; vid.currentTime = seekTime; }
    }, []);

    const handleVideoUploadFixed = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        inputVideoFileRef.current = file;
        const url = URL.createObjectURL(file);
        mainVideoUrlRef.current = url;
        setMainVideoUrl(url);
        const probe = document.createElement("video");
        probe.preload = "metadata";
        probe.onloadedmetadata = () => {
            const dur = probe.duration;
            console.log(`first video duration - ${dur}`);
            const hasAudio = ((probe as any).audioTracks?.length ?? 0) > 0 || (probe as any).mozHasAudio || Boolean((probe as any).webkitAudioDecodedByteCount);
            probe.pause();
            probe.removeAttribute("src");
            probe.load();
            setFilesobj(prev => [...prev, { id: 0, scaleX: 1, translateX: 0, duration: dur, hasAudio }]);
        };
        probe.onerror = () => {
            probe.pause();
            probe.removeAttribute("src");
            probe.load();
            setFilesobj(prev => [...prev, { id: 0, scaleX: 1, translateX: 0, duration: 0, hasAudio: false }]);
        };
        probe.src = url;
    }, []);

    const allUrlsFixed = useMemo(() => [
        mainVideoUrl ?? "",
        ...extraClips.map(c => c.url),
    ].filter(Boolean), [mainVideoUrl, extraClips]);

    const handleMetadata = useCallback(() => {
        const vid = videoRefs.current[0];
        if (!vid || duration !== 0) return;
        const d = vid.duration;
        setDuration(d);
        setTick(Math.floor(d / 0.5) + 1);
        setFilesobj(prev => prev.map((f, i) => i === 0 ? { ...f, duration: d } : f));
    }, [duration]);
    const buildClipEntries = useCallback((): ClipEntry[] => {
        const entries: ClipEntry[] = [];
        if (inputVideoFileRef.current && Files[0]) {
            entries.push({
                file      : inputVideoFileRef.current,
                duration  : Files[0].duration,
                scaleX    : Files[0].scaleX,
                translateX: Files[0].translateX,
                hasAudio  : Files[0].hasAudio ?? false,
            });
        }
        extraClips.forEach((clip, i) => {
            const f = Files[i + 1];
            if (!f || !clip.file) return;
            entries.push({
                file      : clip.file,
                duration  : clip.duration,
                scaleX    : f.scaleX,
                translateX: f.translateX,
                hasAudio  : f.hasAudio ?? false,  // ← was Files[0], should be f
            });
        });
        return entries;
    }, [Files, extraClips]);

    const FONT_PATHS: Record<string, string> = {
        "Arial"                : "/fonts/Arial.ttf",
        "AbrilFatface"         : "/fonts/AbrilFatface.ttf",
        "AlexBrush"            : "/fonts/AlexBrush.ttf",
        "Aller"                : "/fonts/Aller.ttf",
        "Allura"               : "/fonts/Allura.ttf",
        "AmaticSC"             : "/fonts/AmaticSC.ttf",
        "Antonio"              : "/fonts/Antonio.ttf",
        "Arizonia"             : "/fonts/Arizonia.ttf",
        "Bebas"                : "/fonts/Bebas.ttf",
        "blackjack"            : "/fonts/blackjack.ttf",
        "CaviarDreams"         : "/fonts/CaviarDreams.ttf",
        "ChunkFive"            : "/fonts/ChunkFive.ttf",
        "CooperHewitt"         : "/fonts/CooperHewitt.ttf",
        "Courier-Prime"        : "/fonts/Courier-Prime.ttf",
        "DancingScript"        : "/fonts/DancingScript.ttf",
        "Exo"                  : "/fonts/Exo.ttf",
        "FiraSans"             : "/fonts/FiraSans.ttf",
        "GrandHotel"           : "/fonts/GrandHotel.ttf",
        "GreatVibes"           : "/fonts/GreatVibes.ttf",
        "JosefinSans"          : "/fonts/JosefinSans.ttf",
        "KaushanScript"        : "/fonts/KaushanScript.ttf",
        "Lato"                 : "/fonts/Lato.ttf",
        "LeagueGothic"         : "/fonts/LeagueGothic.ttf",
        "LeagueSpartan"        : "/fonts/LeagueSpartan.ttf",
        "Lobster"              : "/fonts/Lobster.ttf",
        "LobsterTwo"           : "/fonts/LobsterTwo.ttf",
        "MonsterratAlternates" : "/fonts/MonsterratAlternates.ttf",
        "norwester"            : "/fonts/norwester.ttf",
        "OpenSans"             : "/fonts/OpenSans.ttf",
        "ostrich"              : "/fonts/ostrich.ttf",
        "Oswald"               : "/fonts/Oswald.ttf",
        "Pacifico"             : "/fonts/Pacifico.ttf",
        "PlayfairDisplay"      : "/fonts/PlayfairDisplay.ttf",
        "Poppins"              : "/fonts/Poppins.ttf",
        "PTC55F"               : "/fonts/PTC55F.ttf",
        "Quicksand"            : "/fonts/Quicksand.ttf",
        "Raleway"              : "/fonts/Raleway.ttf",
        "Sansation"            : "/fonts/Sansation.ttf",
        "Sofia"                : "/fonts/Sofia.ttf",
        "SourceSansPro"        : "/fonts/SourceSansPro.ttf",
        "Titillium"            : "/fonts/Titillium.ttf",
        "Windsong"             : "/fonts/Windsong.ttf",
        "Roboto"               : "/fonts/Roboto.ttf",
    };
    
    useEffect(() => {
        const layer = getLayers().find(l => l.id === selectedId);
        const file  = layer?.makeKFs?.[0]?.file;
        if (!file) { setBgImageURL(null); return; }
        const url = URL.createObjectURL(file);
        setBgImageURL(url);
        return () => URL.revokeObjectURL(url);
    }, [selectedId, getLayers]);

    useEffect(() => {
        registerRefs(videoRefs, currentClipIndexRef, clipStartsRef);
    }, []);

    useEffect(() => {
        const id = setTimeout(() => syncVideoElements(), 0);
        return () => clearTimeout(id);
    }, [allUrlsFixed, syncVideoElements]);

    useEffect(() => {
        const starts: number[] = [0];
        let offset = (Files[0]?.scaleX ?? 1) * duration;
        extraClips.forEach((clip, i) => {
            starts.push(offset);
            offset += (Files[i + 1]?.scaleX ?? 1) * clip.duration;
        });
        clipStartsRef.current = starts;
    }, [Files, duration, extraClips]);

    useEffect(() => {
        let rafId: number;
        const move = (e: MouseEvent) => {
            if (!isDragging.current) return;
            cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(() => {
                const panelRect  = PanelRef.current?.getBoundingClientRect();
                if (!panelRect) return;
                const scrollLeft = PanelRef.current?.scrollLeft ?? 0;
                const mouseX     = e.clientX - panelRect.left + scrollLeft;
                const pps        = pixelsPerSecond;
                const totalClipWidth =
                    (Files[0]?.scaleX ?? 1) * (duration * pps)
                    + (extraClips.length === 0 ? 0 :
                        Files.slice(1).reduce((acc, f, i) =>
                            acc + f.scaleX * ((extraClips[i]?.duration ?? 0) * pps), 0));
                const x    = Math.max(10, Math.min(mouseX + grabOffset.current, totalClipWidth));
                const time = x / pps;
                playheadXRef.current = x;
                setPlayheadX(x);
                notify(time, x);
                setCurrentTime(time);
                const mainTrimmed = (Files[0]?.scaleX ?? 1) * duration;
                if (time <= mainTrimmed) {
                    if (currentClipIndexRef.current !== 0) switchToClip(0, time);
                    else { const v = videoRefs.current[0]; if (v) v.currentTime = Math.min(time, v.duration); }
                    return;
                }
                let remaining = time - mainTrimmed;
                for (let i = 0; i < extraClips.length; i++) {
                    const trimmed = (Files[i + 1]?.scaleX ?? 1) * extraClips[i].duration;
                    if (remaining <= trimmed) {
                        if (currentClipIndexRef.current !== i + 1) switchToClip(i + 1, remaining);
                        else { const v = videoRefs.current[i + 1]; if (v) v.currentTime = remaining; }
                        return;
                    }
                    remaining -= trimmed;
                }
            });
        };
        const up = () => { isDragging.current = false; cancelAnimationFrame(rafId); };
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup",   up);
        return () => {
            window.removeEventListener("mousemove", move);
            window.removeEventListener("mouseup",   up);
            cancelAnimationFrame(rafId);
        };
    }, [duration, extraClips, pixelsPerSecond, Files, notify, switchToClip]);

    useEffect(() => {
        const handlers: (() => void)[] = [];
        allUrlsFixed.forEach((_, idx) => {
            const vid = videoRefs.current[idx];
            if (!vid) return;
            const update = () => {
                if (isDragging.current) return;
                if (currentClipIndexRef.current !== idx) return;
                let clipStart = 0;
                if (idx > 0) {
                    clipStart = (Files[0]?.scaleX ?? 1) * duration;
                    for (let i = 0; i < idx - 1; i++) {
                        clipStart += (Files[i + 1]?.scaleX ?? 1) * (extraClips[i]?.duration ?? 0);
                    }
                }
                const timeInTimeline = clipStart + vid.currentTime;
                const x = timeInTimeline * pixelsPerSecond;
                playheadXRef.current = x;
                setPlayheadX(x);
                setCurrentTime(timeInTimeline);
                const trimmed = idx === 0
                    ? (Files[0]?.scaleX ?? 1) * duration
                    : (Files[idx]?.scaleX ?? 1) * (extraClips[idx - 1]?.duration ?? 0);
                if (vid.currentTime < trimmed - 0.1) return;
                const nextIdx = idx + 1;
                if (nextIdx >= allUrlsFixed.length) { vid.pause(); return; }
                switchToClip(nextIdx, 0);
                const nextVid = videoRefs.current[nextIdx];
                if (nextVid) { nextVid.currentTime = 0; nextVid.play(); }
            };
            vid.addEventListener("timeupdate", update);
            handlers.push(() => vid.removeEventListener("timeupdate", update));
        });
        return () => handlers.forEach(h => h());
    }, [pixelsPerSecond, duration, extraClips, Files, allUrlsFixed, switchToClip]);


function hex(hexStr: string): string {
    return hexStr.replace("#", "0x");
}

function hexA(hexStr: string, opacity: number): string {
    const rawHex = hexStr.replace("#", "");
    const alphaChannel = Math.round(opacity * 255).toString(16).padStart(2, "0");
    return `0x${rawHex}${alphaChannel}`;
}

function esc(text: string): string {
    return text
        .replace(/\\/g, "\\\\")
        .replace(/'/g, "'\\\\''")
        .replace(/:/g, "\\:")
        .replace(/%/g, "\\%");
}

function ffmpegEaseExpr(easeName: string, p: string): string {
    switch (easeName) {
        case "linear":            return p;
        case "easeInQuad":        return `(${p})*(${p})`;
        case "easeOutQuad":       return `1-(1-(${p}))*(1-(${p}))`;
        case "easeInOutQuad":     return `if(lt(${p},0.5),2*(${p})*(${p}),1-pow(-2*(${p})+2,2)/2)`;
        case "easeInCubic":       return `pow(${p},3)`;
        case "easeOutCubic":      return `1-pow(1-(${p}),3)`;
        case "easeInOutCubic":    return `if(lt(${p},0.5),4*pow(${p},3),1-pow(-2*(${p})+2,3)/2)`;
        case "easeInQuart":       return `pow(${p},4)`;
        case "easeOutQuart":      return `1-pow(1-(${p}),4)`;
        case "easeInOutQuart":    return `if(lt(${p},0.5),8*pow(${p},4),1-pow(-2*(${p})+2,4)/2)`;
        case "easeInQuint":       return `pow(${p},5)`;
        case "easeOutQuint":      return `1-pow(1-(${p}),5)`;
        case "easeInOutQuint":    return `if(lt(${p},0.5),16*pow(${p},5),1-pow(-2*(${p})+2,5)/2)`;
        case "easeInSine":        return `1-cos((${p})*PI/2)`;
        case "easeOutSine":       return `sin((${p})*PI/2)`;
        case "easeInOutSine":     return `-(cos(PI*(${p}))-1)/2`;
        case "easeInExpo":        return `if(eq(${p},0),0,pow(2,10*(${p})-10))`;
        case "easeOutExpo":       return `if(eq(${p},1),1,1-pow(2,-10*(${p})))`;
        case "easeInCirc":        return `1-sqrt(if(gt(1-(${p})*(${p}),0),1-(${p})*(${p}),0))`;
        case "easeOutCirc":       return `sqrt(if(gt(1-(${p}-1)*(${p}-1),0),1-(${p}-1)*(${p}-1),0))`;
        case "easeInBack":        return `2.70158*(${p})*(${p})*(${p})-1.70158*(${p})*(${p})`;
        case "easeOutBack":       return `1+2.70158*pow((${p})-1,3)+1.70158*pow((${p})-1,2)`;
        case "easeInElastic":
            return `if(eq(${p},0),0,if(eq(${p},1),1,` +
                   `-(pow(2,10*(${p})-10)*sin(((${p})*10-10.75)*(2*PI/3)))))`;

        case "easeOutElastic":
            return `if(eq(${p},0),0,if(eq(${p},1),1,` +
                   `pow(2,-10*(${p}))*sin(((${p})*10-0.75)*(2*PI/3))+1))`;

        case "easeInOutElastic":
            return `if(eq(${p},0),0,if(eq(${p},1),1,` +
                   `if(lt(${p},0.5),` +
                     `-(pow(2,20*(${p})-10)*sin((20*(${p})-11.125)*(2*PI/4.5)))/2,` +
                     `(pow(2,-20*(${p})+10)*sin((20*(${p})-11.125)*(2*PI/4.5)))/2+1)))`;

        case "easeOutBounce":
            return `if(lt(${p},1/2.75),` +
                     `7.5625*(${p})*(${p}),` +
                   `if(lt(${p},2/2.75),` +
                     `7.5625*((${p})-1.5/2.75)*((${p})-1.5/2.75)+0.75,` +
                   `if(lt(${p},2.5/2.75),` +
                     `7.5625*((${p})-2.25/2.75)*((${p})-2.25/2.75)+0.9375,` +
                     `7.5625*((${p})-2.625/2.75)*((${p})-2.625/2.75)+0.984375)))`;

        case "easeInBounce": {
            const q = `(1-(${p}))`;
            return `1-if(lt(${q},1/2.75),` +
                     `7.5625*(${q})*(${q}),` +
                   `if(lt(${q},2/2.75),` +
                     `7.5625*((${q})-1.5/2.75)*((${q})-1.5/2.75)+0.75,` +
                   `if(lt(${q},2.5/2.75),` +
                     `7.5625*((${q})-2.25/2.75)*((${q})-2.25/2.75)+0.9375,` +
                     `7.5625*((${q})-2.625/2.75)*((${q})-2.625/2.75)+0.984375)))`;
        }

        case "easeInOutBounce": {
            const h1p = `(1-2*(${p}))`;  
            const h2p = `(2*(${p})-1)`; 
            const ob1 = `if(lt(${h1p},1/2.75),7.5625*(${h1p})*(${h1p}),if(lt(${h1p},2/2.75),7.5625*((${h1p})-1.5/2.75)*((${h1p})-1.5/2.75)+0.75,if(lt(${h1p},2.5/2.75),7.5625*((${h1p})-2.25/2.75)*((${h1p})-2.25/2.75)+0.9375,7.5625*((${h1p})-2.625/2.75)*((${h1p})-2.625/2.75)+0.984375)))`;
            const ob2 = `if(lt(${h2p},1/2.75),7.5625*(${h2p})*(${h2p}),if(lt(${h2p},2/2.75),7.5625*((${h2p})-1.5/2.75)*((${h2p})-1.5/2.75)+0.75,if(lt(${h2p},2.5/2.75),7.5625*((${h2p})-2.25/2.75)*((${h2p})-2.25/2.75)+0.9375,7.5625*((${h2p})-2.625/2.75)*((${h2p})-2.625/2.75)+0.984375)))`;
            return `if(lt(${p},0.5),(1-(${ob1}))/2,(1+(${ob2}))/2)`;
        }

        default: return p;
    }
}

async function writeFontToFStwo(ffmpeg: FFmpeg, fontName: string): Promise<void> {
    const path = FONT_PATHS[fontName] || FONT_PATHS["Arial"];
    const filename = `${fontName}.ttf`;
    try {
        await ffmpeg.readFile(filename);
        return;
    } catch {}
    const res = await fetch(path);
    if (!res.ok) throw new Error(`Font fetch failed: ${path}`);
    const buf = await res.arrayBuffer();
    await ffmpeg.writeFile(filename, new Uint8Array(buf));
}
interface ProcessVideoOptions {
    ffmpegInstance: FFmpeg;
    clips: ClipEntry[];
    layers: TextLayer[];
    imageLayers : ImageLayer[];
    activeVideoElement: HTMLVideoElement | null;
    pixelsPerSecond: number; 
    targetWidth?: number;  
    targetHeight?: number; 
    outputFileName?: string;
    previewWidth: number;  
    previewHeight: number; 
}
async function processAndDownloadVideo(options: ProcessVideoOptions): Promise<void> {
    console.log("[Video Engine] processAndDownloadVideo invoked.");
    const {
        ffmpegInstance: ffmpeg,
        clips,
        layers,
        imageLayers = [],         
        activeVideoElement,
        pixelsPerSecond,
        targetWidth = 1920,
        targetHeight = 1080,
        outputFileName = "edited_video.mp4",
        previewWidth,
        previewHeight
    } = options;

    if (!clips || clips.length === 0) throw new Error("No clips available.");
    console.log("[Video Engine] Step 1: Evaluating absolute asset translation factors...");
    const sx = targetWidth / previewWidth;
    const sy = targetHeight / previewHeight;
    const sc = (val: number, factor: number) => Math.round(val * factor);
    const su = (sx + sy) / 2;
    console.log(`[Video Engine] Scaling computed -> sx: ${sx.toFixed(5)}, sy: ${sy.toFixed(5)}`);
    console.log("[Video Engine] Step 2: Mounting fonts...");
    for (const L of layers) {
        await writeFontToFStwo(ffmpeg, L.font);
    }
    const args: string[] = [];
    console.log(`[Video Engine] Step 3: Staging ${clips.length} clips...`);
    for (let i = 0; i < clips.length; i++) {
        const clip = clips[i];
        let baseDuration = clip.duration;
        if (!baseDuration || baseDuration <= 0) {
            console.warn(`[Video Engine Warning] Clip ${i} invalid duration, defaulting to 10.`);
            baseDuration = 10;
        }
        const computedDuration = baseDuration * (clip.scaleX || 1);
        const fileData = await fetchFile(clip.file);
        await ffmpeg.writeFile(`input_${i}.mp4`, fileData);
        args.push("-ss", "0", "-t", computedDuration.toFixed(4), "-i", `input_${i}.mp4`);
    }
    console.log(`[Video Engine] Step 3b: Staging ${imageLayers.length} image layers...`);
    const imgInputOffset = clips.length; // image inputs start at this index
    const imgExtensions: string[] = [];
    for (let i = 0; i < imageLayers.length; i++) {
        const IL = imageLayers[i];
        const layerDur = IL.end - IL.start;
        const ext = IL.file.name.split(".").pop()?.toLowerCase() ?? "png";
        imgExtensions.push(ext);
        const fileData = await fetchFile(IL.file);
        await ffmpeg.writeFile(`img_${i}.${ext}`, fileData);
        args.push("-loop", "1", "-t", layerDur.toFixed(5), "-i", `img_${i}.${ext}`);
    }

    let filterComplex = "";
    let si = 1;
    const curLabel = () => si === 1 ? "vmerged" : `vout${si}`;
    const nxtLabel = () => `vout${si + 1}`;
    console.log("[Video Engine] Step 4: Normalizing stream scales...");
    const TARGET_FPS = 30;
    if (clips.length === 1) {
        const computedDuration = clips[0].duration * (clips[0].scaleX || 1);
        filterComplex += `[0:v]scale=${targetWidth}:${targetHeight}:force_original_aspect_ratio=decrease,` +
                         `pad=${targetWidth}:${targetHeight}:(ow-iw)/2:(oh-ih)/2,` +
                         `fps=${TARGET_FPS},setpts=PTS-STARTPTS[vmerged];`;
        if (clips[0].hasAudio) {
            filterComplex += `[0:a]aresample=44100,asetpts=PTS-STARTPTS[amerged];`;
        } else {
            filterComplex += `anullsrc=channel_layout=stereo:sample_rate=44100:duration=${computedDuration.toFixed(4)}[amerged];`;
        }
    } else {
        let concatPairs = "";
        clips.forEach((clip, i) => {
            const computedDuration = clip.duration * (clip.scaleX || 1);
            filterComplex += `[${i}:v]scale=${targetWidth}:${targetHeight}:force_original_aspect_ratio=decrease,` +
                             `pad=${targetWidth}:${targetHeight}:(ow-iw)/2:(oh-ih)/2,` +
                             `fps=${TARGET_FPS},setpts=PTS-STARTPTS[vnorm${i}];`;
            if (clip.hasAudio) {
                filterComplex += `[${i}:a]aresample=44100,asetpts=PTS-STARTPTS,` +
                                 `apad=whole_dur=${computedDuration.toFixed(4)}[anorm${i}];`;
            } else {
                filterComplex += `aevalsrc=0:channel_layout=stereo:sample_rate=44100,` +
                                 `atrim=duration=${computedDuration.toFixed(4)},asetpts=PTS-STARTPTS[anorm${i}];`;
            }
            concatPairs += `[vnorm${i}][anorm${i}]`;
        });
        filterComplex += `${concatPairs}concat=n=${clips.length}:v=1:a=1[vmerged][amerged];`;
    }

    console.log(`[Video Engine] Step 5: Processing text layers...`);
    for (let layerIdx = 0; layerIdx < layers.length; layerIdx++) {
        const L = layers[layerIdx];
        const ls = L.start;
        const le = L.end;
        const li = layerIdx;
        const staticX = String(sc(L.x - 8, sx));
        const staticY = String(sc(L.y + 8, sy));
        const snapExpr = (axis: "x" | "y", factor: number): string => {
            const snaps = [...L.snapshots].sort((a, b) => a.time - b.time);
            const offset = axis === "x" ? -8 : 8;
            if (snaps.length < 2) return axis === "x" ? staticX : staticY;
            const parts: string[] = [];
            const firstSnap = snaps[0];
            const lastSnap  = snaps[snaps.length - 1];
            const t0Val: number = firstSnap.time <= 0
                ? sc(firstSnap[axis] + offset, factor)
                : axis === "x" ? sc(L.x + offset, factor) : sc(L.y + offset, factor);
            const lastVal = sc(lastSnap[axis] + offset, factor);
            parts.push(`between(t,${firstSnap.time.toFixed(5)},${firstSnap.time.toFixed(5)})*${t0Val}`);
            parts.push(`lt(t,${firstSnap.time.toFixed(5)})*${t0Val}`);
            for (let i = 0; i < snaps.length - 1; i++) {
                const A = snaps[i];
                const B = snaps[i + 1];
                const va = sc(A[axis] + offset, factor);
                const vb = sc(B[axis] + offset, factor);
                const t0 = +A.time.toFixed(5);
                const t1 = +B.time.toFixed(5);
                const dt = +(t1 - t0).toFixed(5);
                if (dt <= 0) continue;
                const p     = `((t-${t0})/${dt})`;
                const eased = ffmpegEaseExpr(A.ease ?? "linear", p);
                parts.push(`between(t,${t0},${t1})*(${va}+(${vb - va})*(${eased}))`);
            }
            parts.push(`gte(t,${lastSnap.time.toFixed(5)})*${lastVal}`);
            return `(${parts.join("+")})`;
        };
        const xExpr = L.snapshots.length >= 2 ? snapExpr("x", sx) : staticX;
        const yExpr = L.snapshots.length >= 2 ? snapExpr("y", sy) : staticY;
        const shX  = sc(L.shadow.x, su);
        const shY  = sc(L.shadow.y, su);
        const shC  = hex(L.shadow.color || "#000000");
        const bw   = sc(L.border.size, su);
        const hasBox    = L.bgBox;
        const boxClip   = L.box.clip  || "None";
        const boxAlign  = L.box.align || "top-left";
        const boxW      = sc(L.box.w   || 200, sx);
        const boxH      = sc(L.box.h   || 80,  sy);
        const boxColor  = hexA(L.box.boxColor || "#000000", L.box.boxOpacity ?? 1);
        const bxStatic  = sc(L.x, sx);
        const byStatic  = sc(L.y, sy);
        const layerEnable = `gte(t\\,${ls.toFixed(5)})*lt(t\\,${le.toFixed(5)})`;
        const EFF_DUR = 2.0;
        const startEffEnd = ls + EFF_DUR;
        const endEffStart = Math.max(ls, le - EFF_DUR);
        const startP = `if(lt(t,${ls.toFixed(5)}),0,if(gt(t,${startEffEnd.toFixed(5)}),1,(t-${ls.toFixed(5)})/${EFF_DUR.toFixed(5)}))`;
        const endP   = `if(lt(t,${endEffStart.toFixed(5)}),1,if(gt(t,${le.toFixed(5)}),0,1-(t-${endEffStart.toFixed(5)})/${EFF_DUR.toFixed(5)}))`;
        const hasStartEff = L.textStart && L.textStart !== "none" && L.textStart !== "None";
        const hasEndEff   = L.textEnd   && L.textEnd   !== "none" && L.textEnd   !== "None";
        const SLIDE_DIST_X = sc(200, sx);
        const SLIDE_DIST_Y = sc(200, sy);
        const buildEffectExprs = (type: string, progressExpr: string, entering: boolean) => {
            const p = progressExpr;
            const inv = `(1-(${p}))`;
            let alphaExpr   = "1";
            let xOffsetExpr = "0";
            let yOffsetExpr = "0";
            switch (type) {
                case "fade-in":
                case "fade":
                    alphaExpr = entering ? p : inv;
                    break;
                case "slide-left":
                    xOffsetExpr = entering ? `(${SLIDE_DIST_X}*(${inv}))` : `(-${SLIDE_DIST_X}*(${inv}))`;
                    break;
                case "slide-right":
                    xOffsetExpr = entering ? `(-${SLIDE_DIST_X}*(${inv}))` : `(${SLIDE_DIST_X}*(${inv}))`;
                    break;
                case "slide-up":
                    yOffsetExpr = entering ? `(${SLIDE_DIST_Y}*(${inv}))` : `(-${SLIDE_DIST_Y}*(${inv}))`;
                    break;
                case "slide-down":
                    yOffsetExpr = entering ? `(-${SLIDE_DIST_Y}*(${inv}))` : `(${SLIDE_DIST_Y}*(${inv}))`;
                    break;
                case "fade-slide-left":
                    alphaExpr   = entering ? p : inv;
                    xOffsetExpr = entering ? `(${SLIDE_DIST_X}*(${inv}))` : `(-${SLIDE_DIST_X}*(${inv}))`;
                    break;
                case "fade-slide-right":
                    alphaExpr   = entering ? p : inv;
                    xOffsetExpr = entering ? `(-${SLIDE_DIST_X}*(${inv}))` : `(${SLIDE_DIST_X}*(${inv}))`;
                    break;
                case "fade-slide-up":
                    alphaExpr   = entering ? p : inv;
                    yOffsetExpr = entering ? `(${SLIDE_DIST_Y}*(${inv}))` : `(-${SLIDE_DIST_Y}*(${inv}))`;
                    break;
                case "fade-slide-down":
                    alphaExpr   = entering ? p : inv;
                    yOffsetExpr = entering ? `(-${SLIDE_DIST_Y}*(${inv}))` : `(${SLIDE_DIST_Y}*(${inv}))`;
                    break;
                case "zoom-in":
                case "zoom-out":
                case "typewriter":
                case "blur-in":
                case "blur-out":
                    alphaExpr = entering ? p : inv;
                    break;
                case "bounce":
                    alphaExpr   = entering ? p : inv;
                    yOffsetExpr = entering ? `(${SLIDE_DIST_Y}*(${inv})*abs(sin((${p})*3.14159*2)))` : `0`;
                    break;
                case "wipe-left":
                case "wipe-right":
                    alphaExpr = entering ? p : inv;
                    break;
                case "pop":
                    alphaExpr = entering ? `if(gt(${p},0.5),1,0)` : `if(lt(${p},0.5),0,1)`;
                    break;
                default:
                    break;
            }
            return { alphaExpr, xOffsetExpr, yOffsetExpr };
        };
        const startEff = hasStartEff ? buildEffectExprs(L.textStart, startP, true)  : null;
        const endEff   = hasEndEff   ? buildEffectExprs(L.textEnd,   endP,   false) : null;
        const baseAlpha = L.opacity;
        const buildAlphaExpr = (): string => {
            let expr = baseAlpha.toFixed(4);
            if (startEff && startEff.alphaExpr !== "1") {
                const gatedStart = `(between(t,${ls.toFixed(5)},${startEffEnd.toFixed(5)})*(${startEff.alphaExpr})+gte(t,${startEffEnd.toFixed(5)})*1)`;
                expr = `(${expr})*(${gatedStart})`;
            }
            if (endEff && endEff.alphaExpr !== "1") {
                const gatedEnd = `(lt(t,${endEffStart.toFixed(5)})*1+between(t,${endEffStart.toFixed(5)},${le.toFixed(5)})*(${endEff.alphaExpr}))`;
                expr = `(${expr})*(${gatedEnd})`;
            }
            return expr;
        };
        const buildXOffsetExpr = (): string => {
            const parts: string[] = [];
            if (startEff && startEff.xOffsetExpr !== "0")
                parts.push(`between(t,${ls.toFixed(5)},${startEffEnd.toFixed(5)})*(${startEff.xOffsetExpr})`);
            if (endEff && endEff.xOffsetExpr !== "0")
                parts.push(`between(t,${endEffStart.toFixed(5)},${le.toFixed(5)})*(${endEff.xOffsetExpr})`);
            return parts.length > 0 ? `(${parts.join("+")})` : "0";
        };
        const buildYOffsetExpr = (): string => {
            const parts: string[] = [];
            if (startEff && startEff.yOffsetExpr !== "0")
                parts.push(`between(t,${ls.toFixed(5)},${startEffEnd.toFixed(5)})*(${startEff.yOffsetExpr})`);
            if (endEff && endEff.yOffsetExpr !== "0")
                parts.push(`between(t,${endEffStart.toFixed(5)},${le.toFixed(5)})*(${endEff.yOffsetExpr})`);
            return parts.length > 0 ? `(${parts.join("+")})` : "0";
        };
        const alphaExpr   = buildAlphaExpr();
        const xOffsetExpr = buildXOffsetExpr();
        const yOffsetExpr = buildYOffsetExpr();
        const alignmentMap: Record<string, [string, string]> = {
            "top-left":   ["top","left"],  "top-center":  ["top","center"],  "top-right":  ["top","right"],
            "mid-left":   ["mid","left"],  "mid-center":  ["mid","center"],  "mid-right":  ["mid","right"],
            "bot-left":   ["bot","left"],  "bot-center":  ["bot","center"],  "bot-right":  ["bot","right"],
        };
        let dtXExpr: string;
        let dtYExpr: string;
        if (hasBox) {
            const [vAlign, hAlign] = alignmentMap[boxAlign] || ["top", "left"];
            let baseX: string, baseY: string;
            switch (hAlign) {
                case "left":   baseX = `0`;                       break;
                case "center": baseX = `(${boxW}-text_w)/2`;      break;
                case "right":  baseX = `${boxW}-text_w`;          break;
                default:       baseX = `0`;
            }
            switch (vAlign) {
                case "top": baseY = `0`;                          break;
                case "mid": baseY = `(${boxH}-text_h)/2`;         break;
                case "bot": baseY = `${boxH}-text_h`;             break;
                default:    baseY = `0`;
            }
            dtXExpr = xOffsetExpr !== "0" ? `(${baseX}+${xOffsetExpr})` : baseX;
            dtYExpr = yOffsetExpr !== "0" ? `(${baseY}+${yOffsetExpr})` : baseY;
        } else {
            dtXExpr = xOffsetExpr !== "0" ? `(${xExpr}+${xOffsetExpr})` : xExpr;
            dtYExpr = yOffsetExpr !== "0" ? `(${yExpr}+${yOffsetExpr})` : yExpr;
        }
        type TextWindow = { start: number; end: number; fontSize: number; fc: string; bc: string };
        const windows: TextWindow[] = [];
        for (const skf of L.sizeKFs) {
            for (const ckf of L.colorKFs) {
                const winStart = Math.max(skf.start, ckf.start, ls);
                const winEnd   = Math.min(skf.end,   ckf.end,   le);
                if (winEnd <= winStart) continue;
                const fontSize = sc(skf.size, sx);
                const fc       = hex(ckf.color);
                const ci       = L.colorKFs.indexOf(ckf);
                let bc = "0x000000";
                if (bw > 0 && L.border.ColororMask.length > 0 && typeof L.border.ColororMask[0] === "string") {
                    const arr = L.border.ColororMask as string[];
                    bc = hex(arr[ci % arr.length] ?? arr[0]);
                }
                windows.push({ start: winStart, end: winEnd, fontSize, fc, bc });
            }
        }
        windows.sort((a, b) => a.start - b.start);
        const dedupedWindows: TextWindow[] = [];
        let cursor = ls;
        for (const w of windows) {
            const wStart = Math.max(w.start, cursor);
            if (wStart >= w.end) continue;
            dedupedWindows.push({ ...w, start: wStart });
            cursor = w.end;
        }
        if (hasBox && boxClip !== "None") {
            const WIPE_DURATION = 2.0;
            const bx = bxStatic;
            const by = byStatic;
            const layerDur = le - ls;
            const wipeP = `if(lt(T,0),0,if(lt(T,${WIPE_DURATION.toFixed(5)}),(T)/${WIPE_DURATION.toFixed(5)},1))`;
            const boxColorHex = (L.box.boxColor || "#000000").replace("#", "");
            const boxOpacity  = L.box.boxOpacity ?? 1;
            const br = parseInt(boxColorHex.slice(0, 2), 16);
            const bg = parseInt(boxColorHex.slice(2, 4), 16);
            const bb = parseInt(boxColorHex.slice(4, 6), 16);
            const ba = Math.round(boxOpacity * 255);
            let revealCond: string;
            switch (boxClip) {
                case "L → R": revealCond = `lt(X,${boxW}*(${wipeP}))`;      break;
                case "R → L": revealCond = `gte(X,${boxW}*(1-(${wipeP})))`; break;
                case "T → B": revealCond = `lt(Y,${boxH}*(${wipeP}))`;      break;
                case "B → T": revealCond = `gte(Y,${boxH}*(1-(${wipeP})))`; break;
                default:       revealCond = `1`;
            }
            const boxCanvas = `vbc${li}`;
            const boxWiped  = `vbw${li}`;
            filterComplex += `color=c=#${boxColorHex}:s=${boxW}x${boxH}:d=${layerDur.toFixed(5)}[${boxCanvas}];`;
            filterComplex += `[${boxCanvas}]geq=r='${br}':g='${bg}':b='${bb}':a='${ba}*(${revealCond})'[${boxWiped}];`;
            let currentCanvas = boxWiped;
            for (let wi = 0; wi < dedupedWindows.length; wi++) {
                const w = dedupedWindows[wi];
                const localStart      = (w.start - ls).toFixed(5);
                const localEnd        = (w.end   - ls).toFixed(5);
                const enable          = `gte(t,${localStart})*lte(t,${localEnd})`;
                const localLe         = layerDur;
                const localStartEffEnd = EFF_DUR;
                const localEndEffStart = Math.max(0, layerDur - EFF_DUR);
                const localStartP = `if(lt(t,0),0,if(gt(t,${localStartEffEnd.toFixed(5)}),1,(t)/${EFF_DUR.toFixed(5)}))`;
                const localEndP   = `if(lt(t,${localEndEffStart.toFixed(5)}),1,if(gt(t,${localLe.toFixed(5)}),0,1-(t-${localEndEffStart.toFixed(5)})/${EFF_DUR.toFixed(5)}))`;
                const localStartEff = hasStartEff ? buildEffectExprs(L.textStart, localStartP, true)  : null;
                const localEndEff   = hasEndEff   ? buildEffectExprs(L.textEnd,   localEndP,   false) : null;
                const buildLocalAlphaExpr = (): string => {
                    let expr = baseAlpha.toFixed(4);
                    if (localStartEff && localStartEff.alphaExpr !== "1") {
                        const gated = `(between(t,0,${localStartEffEnd.toFixed(5)})*(${localStartEff.alphaExpr})+gte(t,${localStartEffEnd.toFixed(5)})*1)`;
                        expr = `(${expr})*(${gated})`;
                    }
                    if (localEndEff && localEndEff.alphaExpr !== "1") {
                        const gated = `(lt(t,${localEndEffStart.toFixed(5)})*1+between(t,${localEndEffStart.toFixed(5)},${localLe.toFixed(5)})*(${localEndEff.alphaExpr}))`;
                        expr = `(${expr})*(${gated})`;
                    }
                    return expr;
                };
                const buildLocalXOffsetExpr = (): string => {
                    const parts: string[] = [];
                    if (localStartEff && localStartEff.xOffsetExpr !== "0")
                        parts.push(`between(t,0,${localStartEffEnd.toFixed(5)})*(${localStartEff.xOffsetExpr})`);
                    if (localEndEff && localEndEff.xOffsetExpr !== "0")
                        parts.push(`between(t,${localEndEffStart.toFixed(5)},${localLe.toFixed(5)})*(${localEndEff.xOffsetExpr})`);
                    return parts.length > 0 ? `(${parts.join("+")})` : "0";
                };
                const buildLocalYOffsetExpr = (): string => {
                    const parts: string[] = [];
                    if (localStartEff && localStartEff.yOffsetExpr !== "0")
                        parts.push(`between(t,0,${localStartEffEnd.toFixed(5)})*(${localStartEff.yOffsetExpr})`);
                    if (localEndEff && localEndEff.yOffsetExpr !== "0")
                        parts.push(`between(t,${localEndEffStart.toFixed(5)},${localLe.toFixed(5)})*(${localEndEff.yOffsetExpr})`);
                    return parts.length > 0 ? `(${parts.join("+")})` : "0";
                };
                const localAlphaExpr   = buildLocalAlphaExpr();
                const localXOffsetExpr = buildLocalXOffsetExpr();
                const localYOffsetExpr = buildLocalYOffsetExpr();
                let localDtXExpr: string;
                let localDtYExpr: string;
                const [vAlign, hAlign] = alignmentMap[boxAlign] || ["top", "left"];
                let baseX: string, baseY: string;
                switch (hAlign) {
                    case "left":   baseX = `0`;                  break;
                    case "center": baseX = `(${boxW}-text_w)/2`; break;
                    case "right":  baseX = `${boxW}-text_w`;     break;
                    default:       baseX = `0`;
                }
                switch (vAlign) {
                    case "top": baseY = `0`;                     break;
                    case "mid": baseY = `(${boxH}-text_h)/2`;    break;
                    case "bot": baseY = `${boxH}-text_h`;        break;
                    default:    baseY = `0`;
                }
                localDtXExpr = localXOffsetExpr !== "0" ? `(${baseX}+${localXOffsetExpr})` : baseX;
                localDtYExpr = localYOffsetExpr !== "0" ? `(${baseY}+${localYOffsetExpr})` : baseY;
                const nextCanvas = `vbtx${li}w${wi}`;
                const dtParts: string[] = [
                    `fontfile=${L.font}.ttf`,
                    `text='${esc(L.text)}'`,
                    `fontsize=${w.fontSize}`,
                    `fontcolor=${w.fc}`,
                    `alpha='${localAlphaExpr}'`,
                    `x='${localDtXExpr}'`,
                    `y='${localDtYExpr}'`,
                    `shadowx=${shX}`,
                    `shadowy=${shY}`,
                    `shadowcolor=${shC}`,
                    `enable='${enable}'`,
                ];
                if (bw > 0) dtParts.push(`borderw=${bw}`, `bordercolor=${w.bc}`);
                filterComplex += `[${currentCanvas}]drawtext=${dtParts.join(":")}[${nextCanvas}];`;
                currentCanvas = nextCanvas;
            }
            const overlayX = L.snapshots.length >= 2 ? xExpr : String(bx);
            const overlayY = L.snapshots.length >= 2 ? yExpr : String(by);
            filterComplex += `[${curLabel()}][${currentCanvas}]overlay=` +
                             `x='${overlayX}':y='${overlayY}':format=auto:eof_action=pass` +
                             `:enable='${layerEnable}'[${nxtLabel()}];`;
            si++;
        } else {
            const inlineBox = (hasBox && boxClip === "None")
                ? `box=1:boxcolor=${boxColor}:boxborderw=0`
                : "";
            for (let wi = 0; wi < dedupedWindows.length; wi++) {
                const w = dedupedWindows[wi];
                const enable = `gte(t\\,${w.start.toFixed(5)})*lte(t\\,${w.end.toFixed(5)})`;
                const dtParts: string[] = [
                    `fontfile=${L.font}.ttf`,
                    `text='${esc(L.text)}'`,
                    `fontsize=${w.fontSize}`,
                    `fontcolor=${w.fc}`,
                    `alpha='${alphaExpr}'`,
                    `x='${dtXExpr}'`,
                    `y='${dtYExpr}'`,
                    `shadowx=${shX}`,
                    `shadowy=${shY}`,
                    `shadowcolor=${shC}`,
                    `enable='${enable}'`
                ];
                if (bw > 0) dtParts.push(`borderw=${bw}`, `bordercolor=${w.bc}`);
                if (inlineBox) dtParts.push(inlineBox);
                filterComplex += `[${curLabel()}]drawtext=${dtParts.join(":")}[${nxtLabel()}];`;
                si++;
            }
        }
    }
// ── Step 5b: Process image layers ─────────────────────────────────────────
    console.log(`[Video Engine] Step 5b: Processing ${imageLayers.length} image layers...`);

    for (let i = 0; i < imageLayers.length; i++) {
        const IL = imageLayers[i];
        const ls       = IL.start;
        const le       = IL.end;
        const layerDur = le - ls;
        const inputIdx = imgInputOffset + i;

        const scaledW = sc(IL.width,  sx);
        const scaledH = sc(IL.height, sy);

        // ── Position: snap interpolation using video-global t ──
        const buildImgPosExpr = (axis: "x" | "y"): string => {
            const factor   = axis === "x" ? sx : sy;
            const fallback = sc(axis === "x" ? IL.x : IL.y, factor);
            const snaps    = [...IL.snapshots].sort((a, b) => a.time - b.time);
            if (snaps.length < 2) return String(fallback);
            const parts: string[] = [];
            const first = snaps[0];
            const last  = snaps[snaps.length - 1];
            parts.push(`lt(t,${first.time.toFixed(5)})*${sc(first[axis], factor)}`);
            for (let si2 = 0; si2 < snaps.length - 1; si2++) {
                const A = snaps[si2], B = snaps[si2 + 1];
                const va  = sc(A[axis], factor);
                const vb  = sc(B[axis], factor);
                const t0  = A.time.toFixed(5);
                const t1  = B.time.toFixed(5);
                const dt  = (B.time - A.time).toFixed(5);
                const p   = `((t-${t0})/${dt})`;
                const eased = ffmpegEaseExpr(A.ease ?? "linear", p);
                parts.push(`between(t,${t0},${t1})*(${va}+(${vb - va})*(${eased}))`);
            }
            parts.push(`gte(t,${last.time.toFixed(5)})*${sc(last[axis], factor)}`);
            return `(${parts.join("+")})`;
        };

        const overlayXExpr = buildImgPosExpr("x");
        const overlayYExpr = buildImgPosExpr("y");

        const imgScaled = `imgs${i}`;
        const imgReady  = `imgr${i}`;

        filterComplex += `[${inputIdx}:v]scale=${scaledW}:${scaledH},` +
                         `setpts=PTS-STARTPTS,` +
                         `trim=duration=${layerDur.toFixed(5)}[${imgScaled}];`;

        filterComplex += `[${imgScaled}]geq=` +
                         `r='r(X,Y)':g='g(X,Y)':b='b(X,Y)'` +
                         `:a='alpha(X,Y)*(${IL.opacity.toFixed(4)})'` +
                         `[${imgReady}];`;

        const layerEnable = `gte(t\\,${ls.toFixed(5)})*lt(t\\,${le.toFixed(5)})`;
        filterComplex += `[${curLabel()}][${imgReady}]overlay=` +
                         `x='${overlayXExpr}':y='${overlayYExpr}'` +
                         `:format=auto:eof_action=pass` +
                         `:enable='${layerEnable}'[${nxtLabel()}];`;
        si++;
    }
    if (filterComplex.endsWith(";")) {
        filterComplex = filterComplex.slice(0, -1);
    }
    console.log("[Video Engine] Step 6: Finalizing mapping matrices...");
    const finalVideoLabel = si === 1 ? "[vmerged]" : `[vout${si}]`;
    if (filterComplex.length > 0) {
        args.push("-filter_complex", filterComplex, "-map", finalVideoLabel);
    } else {
        args.push("-map", "[vmerged]");
    }
    args.push("-map", "[amerged]", "-c:a", "aac", "-b:a", "128k");
    args.push("-c:v", "libx264", "-preset", "ultrafast", "-tune", "fastdecode", "-pix_fmt", "yuv420p", "output.mp4");
    console.log("[Video Engine] Dispatching args...");
    console.log("[Video Engine] Step 7: Executing FFmpeg...");
    try {
        await ffmpeg.exec(args);
    } catch (ffmpegExecErr) {
        console.error("[Video Engine Error]", ffmpegExecErr);
        throw ffmpegExecErr;
    }
    const rawData    = await ffmpeg.readFile("output.mp4");
    const videoBlob  = new Blob([rawData as any], { type: "video/mp4" });
    const downloadUrl = URL.createObjectURL(videoBlob);
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = outputFileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(downloadUrl);
    for (let i = 0; i < clips.length; i++) {
        try { await ffmpeg.deleteFile(`input_${i}.mp4`); } catch (e) {}
    }
    for (let i = 0; i < imageLayers.length; i++) {
        const ext = imgExtensions[i];
        try { await ffmpeg.deleteFile(`img_${i}.${ext}`); } catch (e) {}
    }
    try { await ffmpeg.deleteFile("output.mp4"); } catch (e) {}
    console.log("[Video Engine] Process finalized successfully.");
}
const resetAll = useCallback(() => {
    // Revoke all object URLs to free memory
    if (mainVideoUrlRef.current) URL.revokeObjectURL(mainVideoUrlRef.current);
    extraClips.forEach(c => URL.revokeObjectURL(c.url));
    imageLayers.forEach(l => URL.revokeObjectURL(l.url));

    // Reset all refs
    inputVideoFileRef.current = null;
    mainVideoUrlRef.current   = null;
    playheadXRef.current      = 0;
    currentClipIndexRef.current = 0;
    activeVideoRef.current    = null;
    videoRefs.current         = [];
    clipStartsRef.current     = [0];

    // Reset all state
    setMainVideoUrl(null);
    setFilesobj([]);
    setExtraClips([]);
    setDuration(0);
    setTick(0);
    setCurrentTime(0);
    setPlayheadX(10);
    setZoom(1);
    setActiveClipIdx(0);
    setBgImageURL(null);
    setImageLayers([]);
    setImgobj([{ id: 0, scaleX: 1, translateX: 0 }]);
    imageLayersRef.current = [];
    setSelectedImageId(null);
    setLayerIds([]);
    setSelectedId(null);
    setType("");
    setIsExporting(false);
}, [extraClips, imageLayers]);
const handleExportTrigger = async () => {
    if (!ffmpegLoaded) {
      alert("FFmpeg core is still booting up. Please try again in a moment.");
      return;
    }
    setIsExporting(true);
    try {
    const videoDOMElement = videoRefs.current[activeClipIdx];
    const entries = buildClipEntries();
    const layers = getLayers();
    const canvasWidth = canvasRef.current?.clientWidth || 1000;
    const canvasHeight = canvasRef.current?.clientHeight || 541;
    await processAndDownloadVideo({
        ffmpegInstance: ffmpegRef.current,
        clips: entries,
        layers: layers,
        imageLayers,
        activeVideoElement: videoDOMElement,
        pixelsPerSecond: pixelsPerSecond,
        previewWidth: canvasWidth,   
        previewHeight: canvasHeight, 
        targetWidth: 1920,           
        targetHeight: 1080           
    });
    resetAll();
    } catch (err) {
        console.error("Export failed:", err);
    } finally {
        setIsExporting(false);
    }
};

const TimeUpdate = (type: string, id: number) => {
    const parentWidth = Details.PixelPerSec * Details.TotalDur;
    if (type === "Img") {
        const I = Img[id];
        if (!I) return; 
        const start = (I.translateX / parentWidth) * Details.TotalDur;
        const end   = ((I.translateX + I.scaleX * (duration * pixelsPerSecond)) / parentWidth) * Details.TotalDur;
        setImageLayers(prev =>
            prev.map((lyr, idx) => {
                if (idx === id) {
                    return { ...lyr, start, end };
                }
                return lyr;
            })
        );
    }
};


    return (
        <div className="gridroot">
            <div ref={canvasRef} className="video" style={{ position: "relative" }}>
                {allUrlsFixed.length === 0 ? (
                    <>
                        <label htmlFor="files" className="upload">Select Video</label>
                        <input id="files" type="file" accept="video/*" onChange={handleVideoUploadFixed}/>
                    </>
                ) : (
                    allUrlsFixed.map((url, idx) => (
                        <VideoLayer
                            key={url}
                            videoRef={el => { videoRefs.current[idx] = el; }}
                            src={url}
                            onLoadedMetadata={idx === 0 ? handleMetadata : undefined}
                            style={{
                                position: "absolute", inset: 0,
                                width: "100%", height: "100%",
                                opacity      : activeClipIdx === idx ? 1 : 0,
                                pointerEvents: activeClipIdx === idx ? "auto" : "none",
                                zIndex       : activeClipIdx === idx ? 2 : 1,
                            }}
                        />
                    ))
                )}

                {bgImageURL && (
                    <div style={{
                        position: "absolute", inset: 0,
                        backgroundImage: `url(${bgImageURL})`,
                        backgroundSize: "cover", backgroundPosition: "center",
                        pointerEvents: "none", zIndex: 3,
                    }}/>
                )}

                {imageLayers.map(layer => (
                    <ImageOverlay
                        key={layer.id}
                        layerId={layer.id}
                        imageLayersRef={imageLayersRef}
                        setImageLayers={setImageLayers}
                        videoRef={{ current: videoRefs.current[activeClipIdx] }}
                        canvasRef={canvasRef}
                        currentTime={currentTime}
                        selected={selectedImageId === layer.id}
                        onSelect={setSelectedImageId}
                    />
                ))}

                {layerIds.map(id => (
                    <TextOverlayTwo
                        key={id}
                        layerId={id}   
                        videoRef={{ current: videoRefs.current[activeClipIdx] }}
                        canvasRef={canvasRef}
                        bgImageURL={bgImageURL}
                    />
                ))}
            </div>

            {mainVideoUrl && (
                <div className="vc-controls-bar">
                    <button className="vc-split-btn"
                        onClick={handleExportTrigger}
                    >
                        Run
                    </button>
                    <div className="vc-center-group">
                        <span className="vc-time-display">
                            {formatTime(currentTime)} / {formatTime(totalDuration)}
                        </span>
                        <button type="button" className="vc-play-btn" onClick={() => {
                            const v = videoRefs.current[activeClipIdx];
                            if (!v) return;
                            v.paused ? v.play().catch(console.error) : v.pause();
                        }}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M8 5v14l11-7L8 5z"/>
                            </svg>
                        </button>
                    </div>
                    <div className="vc-zoom-group">
                        <button className="vc-zoom-btn" onClick={() => setZoom(z => Math.min(z + 0.25, 5))}>+</button>
                        <button className="vc-zoom-btn" onClick={() => setZoom(z => Math.max(z - 0.25, 1))}>−</button>
                    </div>
                </div>
            )}

            <div className="edit_panel" ref={PanelRef} style={{ overflowX: "scroll" }}>
                {mainVideoUrl && tick > 0 && (
                    <div
                        style={{
                            position: "absolute", left: 0, top: 0,
                            transform: `translateX(${Math.min(playheadX - 10, totalDuration * pixelsPerSecond)}px)`,
                            cursor: "ew-resize", zIndex: 5, willChange: "transform",
                        }}
                        onMouseDown={e => {
                            e.preventDefault();
                            isDragging.current = true;
                            const rect       = PanelRef.current!.getBoundingClientRect();
                            const scrollLeft = PanelRef.current!.scrollLeft;
                            grabOffset.current = playheadX - (e.clientX - rect.left + scrollLeft);
                        }}
                    >
                        <TimelineDragger/>
                    </div>
                )}

                <div className="time_flex" style={{ width: `${pixelsPerSecond * totalDuration}px` }}>
                    {Array.from({ length: tick }).map((_, i) => {
                        const time = i * tickInterval;
                        const left = time * pixelsPerSecond;
                        return (
                            <div key={i} className="times"
                                style={{ transform: `translateX(${left === 0 ? 3 : left}px)` }}>
                                {time === 0 ? 0 : time.toFixed(1)}
                            </div>
                        );
                    })}
                </div>

                {layerIds.map((id, i) => (
                    <CapsuleTwo
                        key={id}
                        layerId={id}             
                        id={i}
                        selectedLayer={selectedId}
                        AnotherRef={ClipsRef}
                        FullpanelW={Details}
                    />
                ))}
                {
                imageLayers && (
                    <>
                    <div style={{ 
                        position: "relative", 
                        width: "100%", 
                        height: "40px",
                    }}>
                    {imageLayers.map((layer , index) => (
                        <div key={layer.id ?? index} style={{ position: "relative" }}>
                            <CapsuleRow
                                translateX={Img[index].translateX ?? 0}
                                scaleX={Img[index].scaleX ?? 0}
                                baseWidth={duration * pixelsPerSecond}
                                top="20px"
                                style={{ backgroundColor : "ghostwhite"}}
                                onLeftDown={
                                    (e : React.MouseEvent<HTMLDivElement>)=>{
                                        SingleCapsuleLeft({ 
                                            e, abortRef,
                                            id : index ,
                                            obj: Img[index], 
                                            setobj: setImgobj, 
                                            containerRef : PanelRef ,
                                            baseWidth:duration * pixelsPerSecond , 
                                            type: "Img", 
                                            FullpanelW: Details.PixelPerSec * Details.TotalDur, 
                                            TimeUpdate 
                                        })
                                    }
                                }
                                onRightDown={
                                    (e :React.MouseEvent<HTMLDivElement>)=>{
                                        SingleCapsuleRight({
                                            e, abortRef, 
                                            obj: Img[index], 
                                            id : index , 
                                            setobj: setImgobj, 
                                            containerRef : PanelRef ,
                                            baseWidth:duration * pixelsPerSecond , 
                                            type: "Img", 
                                            FullpanelW: Details.PixelPerSec * Details.TotalDur, 
                                            TimeUpdate 
                                        })
                                    }
                                }
                            />
                            {layer.snapshots.map((snap, snapIdx) => {
                                const prevSnap = layer.snapshots[snapIdx - 1];
                                const left = prevSnap
                                    ? prevSnap.time * pixelsPerSecond
                                    : 0;
                                const width = prevSnap
                                    ? (snap.time - prevSnap.time) * pixelsPerSecond
                                    : snap.time * pixelsPerSecond;

                                return (
                                    <div
                                    className="img-snap-points"
                                        key={`${layer.id}-snap-${snapIdx}`}
                                        style={{
                                            display:         "block",
                                            position:        "absolute",
                                            left:            `${left}px`,
                                            width:           `${width}px`,
                                            height:          "30px",
                                            top:             "62px",
                                            backgroundColor: "grey",
                                            borderRadius:    "4px",
                                            overflow:        "hidden",
                                        }}
                                    />
                                );
                            })}
                        </div>
                    ))}                    
                    </div>
                    </>
                )
                }
                {mainVideoUrl && Files[0] && (() => {
                    const base         = duration * pixelsPerSecond;
                    const totalW       = pixelsPerSecond * totalDuration;
                    const extraMinWidth = extraClips.reduce((s, c) => s + c.duration * pixelsPerSecond, 0);
                    const mainMaxWidth = totalW - extraMinWidth;
                    return (
                        <>
                            <div ref={ClipsRef} className="main-clip" style={{ position: "relative", height: "5vh", width: `${Files[0].scaleX * base}px` , transform : `translateY(${layerIds.length > 0 ? 0 : -50}px)` }}>
                                <div style={{ position: "absolute", width: `${base}px`, height: "5vh", left: 0, scale: `${Files[0].scaleX} 1`, translate: `${Files[0].translateX}px 6px`, transformOrigin: "left center", borderRadius: "2px", backgroundColor: "aqua", overflow: "hidden", zIndex: 10 }}/>
                                <span className="vc-clip-label">{inputVideoFileRef.current?.name ?? ""}</span>
                                <div onMouseDown={e => SingleCapsuleRight({ e, id: 0, abortRef, obj: Files[0], setobj: setFilesobj, containerRef: PanelRef, AnotherRef: ClipsRef, baseWidth: base, maxWidth: mainMaxWidth, type: "Clip", FullpanelW: totalW, duration: totalDuration })}
                                    style={{ position: "absolute", cursor: "ew-resize", zIndex: 20, translate: `${Files[0].translateX + Files[0].scaleX * base - 12}px 5px`, top: 0, width: "10px", height: "5vh", display: "flex", alignItems: "center", userSelect: "none" }}>
                                    <GripHandle side="R"/>
                                </div>
                                {extraClips.length === 0 && (
                                    <AddClipButton
                                        style={{ position: "absolute", translate: `${Files[0].scaleX * base - 80}px 5px` }}
                                        onFile={(file : File, url : string, vidDuration : number , hasAudio : boolean)  => {
                                            setExtraClips(p => [...p, { url, duration: vidDuration, file }]);
                                            setTick(prev => prev + Math.floor(vidDuration / tickInterval) + 1);
                                            setFilesobj(prev => { 
                                                const len = prev.length; 
                                                const prevX = prev[len-1]?.translateX??0; 
                                                const prevSc = prev[len-1]?.scaleX??1; 
                                                const prevDur = prev[len-1]?.duration??duration; 
                                                return [...prev, { id: len, scaleX: 1, duration: vidDuration, translateX: prevX + prevSc * prevDur * pixelsPerSecond , hasAudio }]; 
                                            });
                                        }}
                                    />
                                )}
                            </div>

                            {extraClips.map((clip, i) => {
                                const index   = i + 1;
                                if (!Files[index]) return null;
                                const clipBase = clip.duration * pixelsPerSecond;
                                const prevFile = Files[index - 1];
                                const prevDur  = index === 1 ? duration : extraClips[i - 1].duration;
                                const myLeft   = prevFile.translateX + prevFile.scaleX * prevDur * pixelsPerSecond;
                                const remaining = totalW - myLeft - extraClips.slice(i + 1).reduce((s, c) => s + c.duration * pixelsPerSecond, 0);
                                const cs       = Math.min(Files[index].scaleX, remaining / clipBase, 1);
                                const myWidth  = cs * clipBase;
                                const isLast   = i === extraClips.length - 1;
                                return (
                                    <div key={i} style={{ position: "relative", height: "5vh", width: `${myWidth}px`, top: "138px" }}>
                                        <div style={{ position: "absolute", width: `${clipBase}px`, height: "4.9vh", left: 0, translate: `${myLeft}px 20px`, scale: `${cs} 1`, transformOrigin: "left center", borderRadius: "2px", backgroundColor: "aqua", overflow: "hidden", zIndex: 10 }}/>
                                        <span className="vc-clip-label" style={{ translate: `${myLeft}px 20px` }}>{clip.file.name}</span>
                                        <div onMouseDown={e => SingleCapsuleRight({ e, id: index, abortRef, obj: Files[index], setobj: setFilesobj, containerRef: PanelRef, AnotherRef: ClipsRef, baseWidth: clipBase, maxWidth: totalW, type: "Clip", FullpanelW: totalW, duration: totalDuration })}
                                            style={{ position: "absolute", cursor: "ew-resize", zIndex: 20, translate: `${myLeft + myWidth - 10}px 20px`, top: 0, width: "10px", height: "100%", display: "flex", alignItems: "center", userSelect: "none" }}>
                                            <GripHandle side="R"/>
                                        </div>
                                        {isLast && (
                                            <AddClipButton
                                                style={{ position: "absolute", translate: `${myLeft + myWidth - 90}px 20px` }}
                                                onFile={(file, url, vidDuration , hasAudio) => {
                                                    setExtraClips(p => [...p, { url, duration: vidDuration, file }]);
                                                    setTick(prev => prev + Math.floor(vidDuration / tickInterval) + 1);
                                                    setFilesobj(prev => { const len = prev.length; const prevX = prev[len-1]?.translateX??0; const prevSc = prev[len-1]?.scaleX??1; const prevDur = prev[len-1]?.duration??duration; return [...prev, { id: len, scaleX: 1, duration: vidDuration, translateX: prevX + prevSc * prevDur * pixelsPerSecond , hasAudio}]; });
                                                }}
                                            />
                                        )}
                                    </div>
                                );
                            })}

                            {(() => {
                                let lastRight: number;
                                if (extraClips.length === 0) {
                                    lastRight = Files[0].translateX + Files[0].scaleX * base;
                                } else {
                                    const li = extraClips.length; const lf = Files[li]; const pf = Files[li-1];
                                    const pd = li === 1 ? duration : extraClips[li-2].duration;
                                    const ml = pf.translateX + pf.scaleX * pd * pixelsPerSecond;
                                    const lb = extraClips[li-1].duration * pixelsPerSecond;
                                    lastRight = ml + Math.min(lf.scaleX, (totalW - ml) / lb) * lb;
                                }
                                return <div className="no-context-window" style={{ position: "absolute", left: `${lastRight}px`, width: `${totalW - lastRight}px`, height: "5vh", pointerEvents: "none", zIndex: 2 }}/>;
                            })()}
                        </>
                    );
                })()}
            </div>

            <div className="Panel">
                <div className="Edits">
                    <button className="Add-btn" onClick={onAdd}>
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                        </svg>
                        Add Text
                    </button>
                    <>
                        <label htmlFor="files2" className="Add-btn2">
                            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                                <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                            </svg>
                            Add Image
                        </label>
                        <input id="files2" type="file" accept="image/*" onChange={handleImageUpload}/>
                    </>
                </div>
            </div>

            <TextEditPanel
                type={type}
                setType={setType}
                selectedId={selectedId}
                setSelectedId={setSelectedId}
                onAdd={onAdd}
                playheadXRef={playheadXRef}
                pixelPerSecond={pixelsPerSecond}
                setLayersIDs={setLayerIds}
                
            />
            {isExporting && (
                <div style={{
                    position: "fixed",
                    inset: 0,
                    zIndex: 9999,
                    backgroundColor: "rgba(0,0,0,0.85)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "24px",
                }}>
                    <div style={{
                        width: 56,
                        height: 56,
                        borderRadius: "50%",
                        border: "4px solid rgba(255,255,255,0.15)",
                        borderTopColor: "#3b82f6",
                        animation: "spin 0.9s linear infinite",
                    }}/>
                    <div style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "8px",
                    }}>
                        <span style={{
                            color: "#fff",
                            fontSize: "20px",
                            fontWeight: 600,
                            letterSpacing: "0.01em",
                        }}>
                            Exporting video...
                        </span>
                        <span style={{
                            color: "rgba(255,255,255,0.45)",
                            fontSize: "13px",
                        }}>
                            This may take a moment. Please don't close this tab.
                        </span>
                    </div>
                    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                </div>
            )}
        </div>
    );
}

export default VideoCanvasTwo;