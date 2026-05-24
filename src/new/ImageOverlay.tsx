import { useRef, useCallback, type RefObject } from "react";
import type { ImageLayer, ImageSnapKF } from "../types";

type Props = {
  layerId: string;
  imageLayersRef: React.RefObject<ImageLayer[]>;
  setImageLayers: React.Dispatch<React.SetStateAction<ImageLayer[]>>;
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLDivElement | null>;
  currentTime: number;
  selected: boolean;
  onSelect: (id: string) => void;
};

const HANDLE_SIZE = 9;
const MIN_SIZE = 20;

function interpolateSnaps(snaps: ImageSnapKF[], t: number, fallbackX: number, fallbackY: number) {
  if (snaps.length === 0) return { x: fallbackX, y: fallbackY };
  const sorted = [...snaps].sort((a, b) => a.time - b.time);
  if (t <= sorted[0].time) return { x: sorted[0].x, y: sorted[0].y };
  if (t >= sorted[sorted.length - 1].time) {
    const last = sorted[sorted.length - 1];
    return { x: last.x, y: last.y };
  }
  for (let i = 0; i < sorted.length - 1; i++) {
    const A = sorted[i], B = sorted[i + 1];
    if (t >= A.time && t <= B.time) {
      const p = (t - A.time) / (B.time - A.time);
      return { x: A.x + (B.x - A.x) * p, y: A.y + (B.y - A.y) * p };
    }
  }
  return { x: fallbackX, y: fallbackY };
}

export default function ImageOverlay({
  layerId, imageLayersRef, setImageLayers,
  canvasRef, currentTime, selected, onSelect,
}: Props) {
  const layer = imageLayersRef.current.find(l => l.id === layerId);

  const dragging    = useRef(false);
  const resizing    = useRef<string | null>(null);
  const dragStart   = useRef({ mx: 0, my: 0, x: 0, y: 0 });
  const resizeStart = useRef({ mx: 0, my: 0, x: 0, y: 0, w: 0, h: 0 });

  const updateLayer = useCallback((patch: Partial<ImageLayer>) => {
    setImageLayers(prev => prev.map(l => l.id === layerId ? { ...l, ...patch } : l));
    const idx = imageLayersRef.current.findIndex(l => l.id === layerId);
    if (idx !== -1) imageLayersRef.current[idx] = { ...imageLayersRef.current[idx], ...patch };
  }, [layerId]);

  if (!layer) return null;

  const { x, y, width, height, start, end, opacity, snapshots } = layer;

  if (currentTime < start || currentTime > end) return null;

  const pos = snapshots.length >= 2
    ? interpolateSnaps(snapshots, currentTime, x, y)
    : { x, y };

  const onMouseDownDrag = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).dataset.handle) return;
    e.stopPropagation();
    onSelect(layerId);
    dragging.current = true;
    dragStart.current = { mx: e.clientX, my: e.clientY, x: pos.x, y: pos.y };

    const onMove = (ev: MouseEvent) => {
      if (!dragging.current) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const nx = dragStart.current.x + (ev.clientX - dragStart.current.mx);
      const ny = dragStart.current.y + (ev.clientY - dragStart.current.my);
      const cx = Math.max(0, Math.min(nx, rect.width  - width));
      const cy = Math.max(0, Math.min(ny, rect.height - height));

      if (snapshots.length >= 2) {
        const existing = snapshots.find(s => Math.abs(s.time - currentTime) < 0.05);
        let newSnaps: ImageSnapKF[];
        if (existing) {
          newSnaps = snapshots.map(s =>
            Math.abs(s.time - currentTime) < 0.05 ? { ...s, x: cx, y: cy } : s
          );
        } else {
          newSnaps = [...snapshots, { time: currentTime, x: cx, y: cy, ease: "linear" }]
            .sort((a, b) => a.time - b.time);
        }
        updateLayer({ snapshots: newSnaps });
      } else {
        updateLayer({ x: cx, y: cy });
      }
    };
    const onUp = () => {
      dragging.current = false;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const onMouseDownResize = (e: React.MouseEvent, corner: string) => {
    e.stopPropagation();
    resizing.current = corner;
    resizeStart.current = { mx: e.clientX, my: e.clientY, x: pos.x, y: pos.y, w: width, h: height };
    const onMove = (ev: MouseEvent) => {
      if (!resizing.current) return;
      const dx = ev.clientX - resizeStart.current.mx;
      const dy = ev.clientY - resizeStart.current.my;
      let nw = resizeStart.current.w;
      let nh = resizeStart.current.h;
      let nx = resizeStart.current.x;
      let ny = resizeStart.current.y;
      const c = resizing.current;
      if (c.includes("e")) nw = Math.max(MIN_SIZE, resizeStart.current.w + dx);
      if (c.includes("s")) nh = Math.max(MIN_SIZE, resizeStart.current.h + dy);
      if (c.includes("w")) { nw = Math.max(MIN_SIZE, resizeStart.current.w - dx); nx = resizeStart.current.x + (resizeStart.current.w - nw); }
      if (c.includes("n")) { nh = Math.max(MIN_SIZE, resizeStart.current.h - dy); ny = resizeStart.current.y + (resizeStart.current.h - nh); }
      updateLayer({ width: nw, height: nh, x: nx, y: ny });
    };
    const onUp = () => {
      resizing.current = null;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const addSnap = (e: React.MouseEvent) => {
    e.stopPropagation();
    const existing = snapshots.find(s => Math.abs(s.time - currentTime) < 0.05);
    if (existing) return;
    const newSnap: ImageSnapKF = { time: currentTime, x: pos.x, y: pos.y, ease: "linear" };
    updateLayer({ snapshots: [...snapshots, newSnap].sort((a, b) => a.time - b.time) });
  };

  const removeLastSnap = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (snapshots.length === 0) return;
    const newSnaps = snapshots.slice(0, -1);
    updateLayer({ snapshots: newSnaps });
  };

  const cornerStyle = (cursor: string): React.CSSProperties => ({
    position: "absolute",
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
    background: "#fff",
    border: "1.5px solid #3b82f6",
    borderRadius: 2,
    cursor,
    zIndex: 10,
  });

  return (
    <div
      onMouseDown={onMouseDownDrag}
      style={{
        position: "absolute",
        left: pos.x,
        top: pos.y,
        width,
        height,
        cursor: "move",
        zIndex: 5,
        userSelect: "none",
        opacity,
      }}
    >
      <img
        src={layer.url}
        draggable={false}
        style={{
          width: "100%",
          height: "100%",
          display: "block",
          pointerEvents: "none",
          objectFit: "fill",
        }}
      />
      {selected && (
        <>
          <div style={{
            position: "absolute", inset: 0,
            border: "1.5px solid #3b82f6",
            borderRadius: 2,
            pointerEvents: "none",
          }}/>
          {[
            { id: "nw", style: { top: -HANDLE_SIZE/2, left: -HANDLE_SIZE/2,   cursor: "nw-resize" } },
            { id: "ne", style: { top: -HANDLE_SIZE/2, right: -HANDLE_SIZE/2,  cursor: "ne-resize" } },
            { id: "sw", style: { bottom: -HANDLE_SIZE/2, left: -HANDLE_SIZE/2,  cursor: "sw-resize" } },
            { id: "se", style: { bottom: -HANDLE_SIZE/2, right: -HANDLE_SIZE/2, cursor: "se-resize" } },
          ].map(h => (
            <div
              key={h.id}
              data-handle={h.id}
              style={{ ...cornerStyle(h.style.cursor), ...h.style }}
              onMouseDown={e => onMouseDownResize(e, h.id)}
            />
          ))}
          <div
            title="Add snap point at current time"
            onMouseDown={addSnap}
            style={{
              position: "absolute",
              top: -28,
              left: "50%",
              transform: "translateX(-50%)",
              background: "#3b82f6",
              color: "#fff",
              fontSize: 10,
              fontFamily: "monospace",
              padding: "2px 7px",
              borderRadius: 4,
              cursor: "pointer",
              whiteSpace: "nowrap",
              userSelect: "none",
            }}
          >
            + snap @ {currentTime.toFixed(2)}s
          </div>
          {snapshots.length > 0 && (
            <div
              title="Remove last snap point"
              onMouseDown={removeLastSnap}
              style={{
                position: "absolute",
                top: -28,
                left: "calc(50% + 110px)",
                background: "#ef4444",
                color: "#fff",
                fontSize: 10,
                fontFamily: "monospace",
                padding: "2px 7px",
                borderRadius: 4,
                cursor: "pointer",
                whiteSpace: "nowrap",
                userSelect: "none",
              }}
            >
              − snap ({snapshots.length})
            </div>
          )}
        </>
      )}
    </div>
  );
}