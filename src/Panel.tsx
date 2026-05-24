/*
import { useEffect, useState, type ReactNode } from "react";
import type { TextLayer, ColorKF, SizeKF, SnapShotKF, MaskKF } from "./types";

const fonts = [
  { font: "Arial" }, 
  { font: "AbrilFatface" }, 
  { font: "AlexBrush" }, 
  { font: "Aller" },
  { font: "Allur" }, 
  { font: "AmaticSC" },
  { font: "Antonio" }, 
  { font: "Arizonia" }, 
  { font: "Bebas" },
  { font: "Blackjack" }, 
  { font: "CaviarDreams" },
  { font: "ChunkFive" }, 
  { font: "CooperHewitt" }, 
  { font: "Courier-Prime" },
  { font: "DancingScript" }, 
  { font: "Exo" },
  { font: "FiraSans" }, 
  { font: "GrandHotel" }, 
  { font: "GreatVibes" },
  { font: "JosefinSans" }, 
  { font: "KaushanScript" },
  { font: "Lato" }, 
  { font: "LeagueGothic" }, 
  { font: "LeagueSpartan" },
  { font: "Lobster" }, 
  { font: "LobsterTwo" },
  { font: "MonsterratAlternates" }, 
  { font: "Norewester" }, 
  { font: "OpenSans" },
  { font: "ostrich" }, 
  { font: "Oswald" },
  { font: "Pacifico" }, 
  { font: "PlayfairDisplay" }, 
  { font: "Poppins" },
  { font: "PTC55F" }, 
  { font: "Quicksand" },
  { font: "Raleway" }, 
  { font: "Roboto" }, 
  { font: "Sansation" },
  { font: "Sofia" }, 
  { font: "SourceSansPro" },
  { font: "Titillium" }, 
  { font: "Windsong" }, 
];

const CLIP_DIRS = ["L → R", "R → L", "T → B", "B → T"];
const ANIM_OPTIONS = ["None", "Fade In", "Fade Out", "Slide In", "Slide Out", "Zoom In", "Zoom Out", "Blur In", "Blur Out"];
const EASING_OPTIONS = [ 
  "easeInSine", 
  "easeOutSine", 
  "easeInOutSine", 
  "easeInQuad",
  "easeOutQuad",
  "easeInOutQuad",
  "easeInCubic",
  "easeOutCubic",
  "easeInOutCubic",
  "easeInQuart",
  "easeOutQuart",
  "easeInOutQuart",
  "easeInQuint",
  "easeOutQuint",
  "easeInOutQuint",
  "easeInExpo",
  "easeOutExpo",
  "easeInOutExpo",
  "easeInCirc",
  "easeOutCirc",
  "easeInOutCirc",
  "easeInBack",
  "easeOutBack",
  "easeInOutBack",
  "easeInElastic",
  "easeOutElastic",
  "easeInOutElastic",
  "easeInBounce",
  "easeOutBounce",
  "easeInOutBounce",
  "linear" 
];
const ALIGN_OPTIONS = [
  "top-left","top-center","top-right",
  "mid-left","mid-center","mid-right",
  "bot-left","bot-center","bot-right",
];
const ALIGN_ICONS: Record<string, string> = {
  "top-left":"↖","top-center":"↑","top-right":"↗",
  "mid-left":"←","mid-center":"·","mid-right":"→",
  "bot-left":"↙","bot-center":"↓","bot-right":"↘",
};

type Props = {
  layers: TextLayer[];
  type : string ;
  setType : React.Dispatch<React.SetStateAction<string>>;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  updateLayer: (id: string, patch: Partial<TextLayer>) => void;
  removeLayer: (id: string) => void;
  onAdd: () => void;
  playheadXRef: React.RefObject<number>;
  pixelPerSecond : number
};

export default function TextEditPanel({ layers, type , setType , selectedId, setSelectedId, updateLayer, removeLayer, onAdd , playheadXRef , pixelPerSecond }: Props) {
  const [border, setBorder] = useState<"color" | "Mask">("color");
  const [snapExpanded, setSnapExpanded] = useState(false);

  const layer = layers.find(l => l.id === selectedId) ?? null;

  const up = (patch: Partial<TextLayer>) => {
    if (!layer) return;
    if (!selectedId) return;
    updateLayer(layer.id, patch);
  };

  const addSizeKF = () => {
    if (!layer) return;
    const current = layers.find(l => l.id === selectedId);
    if (!current) return;
    const next: SizeKF = { size: 48, start: 0, end: 1 };
    up({ sizeKFs: [...current.sizeKFs, next] });
  };
  const updateSizeKFValue = (i: number, size: number) => up({ sizeKFs: layer!.sizeKFs.map((k, idx) => idx === i ? { ...k, size } : k) });
  const removeSizeKF = (i: number) => up({ sizeKFs: layer!.sizeKFs.filter((_, idx) => idx !== i) });

  const addColorKF = () => {
    //if (!layer) return;
    const current = layers.find(l => l.id === selectedId);
    if (!current) return;
    const next: ColorKF = { color: "#ffffff", start: 0, end: 1 };
    up({ colorKFs: [...current.colorKFs, next] });
  };
  const updateColorKFValue = (i: number, color: string) => up({ colorKFs: layer!.colorKFs.map((k, idx) => idx === i ? { ...k, color } : k) });
  const removeColorKF = (i: number) => up({ colorKFs: layer!.colorKFs.filter((_, idx) => idx !== i) });

  const addSnap = () => {
    //if (!layer) return;
    const current = layers.find(l => l.id === selectedId);
    if (!current) return;
    const time = playheadXRef.current / pixelPerSecond;
    const next: SnapShotKF = {
      ease: "Ease In Out",
      x: current.x,
      y: current.y,
      time : time
    };
    up({ snapshots: [...current.snapshots, next] });
  };

  const removeSnap = (i: number) =>{
    up({ snapshots: layer!.snapshots.filter((_, idx) => idx !== i) });
  }
  const updateSnapEasing = (i: number, val: string) => up({ snapshots: layer!.snapshots.map((n, idx) => idx === i ? { ...n, ease: val } : n) });

  const addMask = (file: File) => {
    if (!layer) return;
    const next: MaskKF = { file, x: 0, y: 0 , start:0 , end:0 };
    up({ makeKFs: [...layer.makeKFs, next] });
  };
  const removeMask = (i: number) => up({ makeKFs: layer!.makeKFs.filter((_, idx) => idx !== i) });

  useEffect(() => {
    if (!layer) return;
    const arr = layer.border.ColororMask;
    if (arr.length === 0) return;
    setBorder(arr[0] instanceof File ? "Mask" : "color");
  }, [selectedId]); 

  const normalizeColor = (color : any) => {
    if (!color) return "#000000";
    return color.startsWith("#") ? color : `#${color}`;
  };
  return (
    <><div 
        onMouseDown={e => e.stopPropagation()} 
        onClick={e => e.stopPropagation()}
        onMouseUp={e => e.stopPropagation()}
      >
      <style>{css}</style>
    
      <aside className={`ep-panel${type === "Text" && layer ? " ep-panel--open" : ""}`}>
        <div className="ep-header">
          <button className="ep-back" type="button" onClick={() => setType("")} title="Go back">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
              <path d="M11 4L5 10M5 10L11 16M5 10H17"
                stroke="currentColor" strokeWidth="1.6"
                strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <span className="ep-title">Text Layer</span>
        </div>

        {layer && (
          <div className="ep-body">

            <SectionLabel>Content</SectionLabel>

            <Field label="Mode">
              <div className="ep-text-toggle">
                <button
                  type="button"
                  className={`ep-toggle-btn${!layer.isMulti ? " ep-toggle-btn--on" : ""}`}
                  onClick={() => up({ isMulti: false })}
                >Single</button>
                <button
                  type="button"
                  className={`ep-toggle-btn${layer.isMulti ? " ep-toggle-btn--on" : ""}`}
                  onClick={() => up({ isMulti: true })}
                >Multi</button>
              </div>
            </Field>

            <Field label="Text" column>
              {layer.isMulti ? (
                <textarea
                  name="text_field_panel"
                  className="ep-input ep-input--wide ep-textarea"
                  placeholder="Type something…"
                  rows={15}
                  value={layer.text}
                  onChange={e => up({ text: e.target.value })}
                  style={{ whiteSpace: "pre-wrap" }}
                />
              ) : (
                <>
                  <div className="ep-text-lines">
                    {layers.map((l, i) => (
                      <div key={l.id} className="ep-text-line-row">
                        {(
                          <label key={i+1} className="ep-line-radio" title={`Select layer ${i + 1}`}>
                            <input
                              key={i}
                              type="radio"
                              name="ep-active-line"
                              checked={selectedId === l.id}
                              onChange={() => setSelectedId(l.id)}
                            />
                            <span className="ep-line-radio-dot"/>
                          </label>
                        )}
                        <input
                          key={i}
                          name="single_text_field"
                          className={`ep-input ep-input--wide${selectedId === l.id && layers.length > 1 ? " ep-input--active" : ""}`}
                          placeholder={`Text ${i + 1}…`}
                          type="text"
                          value={l.text}
                          onFocus={() => setSelectedId(l.id)}
                          onChange={e => updateLayer(l.id, { text: e.target.value })}
                        />
                        {layers.length > 1 && (
                          <button type="button" className="ep-kf-del" onClick={() => {
                            removeLayer(l.id);
                            if (selectedId === l.id) {
                              const remaining = layers.filter(r => r.id !== l.id);
                              setSelectedId(remaining[0]?.id ?? null);
                            }
                          }}>✕</button>
                        )}
                      </div>
                    ))
                    }
                  </div>
                  <button type="button" className="ep-add-kf-btn" onClick={onAdd}>+ Add text</button>
                </>
              )}
            </Field>

            <Field label="Position">
              <div className="ep-pos-group">
                <span className="ep-pos-label">X</span>
                <NudgeBtn dir="left"  onClick={() => up({ x: layer.x - 1 })}/>
                <NudgeBtn dir="right" onClick={() => up({ x: layer.x + 1 })}/>
                <div className="ep-pos-divider"/>
                <span className="ep-pos-label">Y</span>
                <NudgeBtn dir="up"   onClick={() => up({ y: layer.y - 1 })}/>
                <NudgeBtn dir="down" onClick={() => up({ y: layer.y + 1 })}/>
              </div>
            </Field>

            <SectionLabel>Typography</SectionLabel>

            <Field label="Size" column>
              <div className="ep-kf-list">
                {layer.sizeKFs.map((kf, i) => (
                  <div key={i} className="ep-kf-simple-row">
                    <span className="ep-kf-index">{i + 1}</span>
                    <input
                      name="size_field_panel"
                      className="ep-input ep-input--sm"
                      type="number"
                      placeholder="40"
                      value={kf.size}
                      onChange={e => updateSizeKFValue(i, Number(e.target.value))}
                    />
                    <span className="ep-unit">px</span>
                    { i === 0 ? <></> : <button type="button" className="ep-kf-del" onClick={() => removeSizeKF(i)}>✕</button>}
                  </div>
                ))}
              </div>
              <button type="button" className="ep-add-kf-btn" onClick={addSizeKF}>+ Add size</button>
            </Field>

            <Field label="Font">
              <select name="font_field_panel" className="ep-select" value={layer.font}
                onChange={e => up({ font: e.target.value })}>
                {fonts.map((f, i) => (
                  <option key={i} value={f.font} style={{ fontFamily: f.font }}>{f.font}</option>
                ))}
              </select>
            </Field>

            <Field label="Color" column>
              <div className="ep-kf-list">
                {layer.colorKFs.map((kf, i) => (
                  <div key={i} className="ep-kf-simple-row">
                    <span className="ep-kf-index">{i + 1}</span>
                    <input
                      type="color"
                      className="ep-color-input"
                      value={kf.color}
                      onChange={e => updateColorKFValue(i, e.target.value)}
                    />
                    <input
                      name="color_field_panel"
                      className="ep-input ep-input--hex"
                      type="text"
                      value={kf.color}
                      maxLength={7}
                      onChange={e => {
                        const val = e.target.value;
                        if (/^#[0-9a-fA-F]{0,6}$/.test(val)) updateColorKFValue(i, val);
                      }}
                    />
                    {i === 0 ? <></> : <button type="button" className="ep-kf-del" onClick={() => removeColorKF(i)}>✕</button>}
                  </div>
                ))}
              </div>
              <button type="button" className="ep-add-kf-btn" onClick={addColorKF}>+ Add color</button>
            </Field>

            <Field label="Text Mask" column>
              <p className="ep-field-hint">Photo or video masked onto the text fill</p>
              <div className="ep-kf-list">
                {layer.makeKFs.map((f, i) => (
                  <div key={i} className="ep-kf-simple-row">
                    <span className="ep-kf-index">{i + 1}</span>
                    <span className="ep-mask-icon">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z"
                          stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
                        <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </span>
                    <span className="ep-mask-name">{f.file?.name}</span>
                    <button type="button" className="ep-kf-del" onClick={() => removeMask(i)}>✕</button>
                  </div>
                ))}
              </div>
              <label className="ep-upload-btn ep-upload-btn--block">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
                  <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                Add mask file
                <input type="file" accept="image/*" hidden
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) addMask(file);
                    e.target.value = "";
                  }}/>
              </label>
            </Field>

            <Field label="Opacity">
              <div className="ep-slider-row">
                <input className="ep-range" type="range" min="0" max="1" step="0.05"
                  value={layer.opacity}
                  onChange={e => up({ opacity: Number(e.target.value) })}/>
                <output className="ep-range-val">{layer.opacity.toFixed(2)}</output>
              </div>
            </Field>

            <Field label="Border" column>

              <div className="ep-border-top">
                <input name="broder_field_panel" className="ep-input ep-input--sm" placeholder="2" type="number"
                  value={layer.border.size}
                  onChange={e => up({ border: { ...layer.border, size: Number(e.target.value) } })}/>
                <span className="ep-unit">px</span>

                <div className="ep-radio-group">
                  {(["color", "Mask"] as const).map(v => (
                    <label key={v} className={`ep-radio${border === v ? " ep-radio--on" : ""}`}>
                      <input type="radio" name="ep-border" value={v}
                        checked={border === v}
                        onChange={() => {
                          if (border !== v) {
                            setBorder(v);
                            up({ border: { ...layer.border, ColororMask: [] } }); 
                          } 
                        }}/>
                      {v === "color" ? "Color" : "Mask"}
                    </label>
                  ))}
                </div>
              </div>

              <div className="ep-kf-list">
                {(layer.border.ColororMask as any[]).map((item, i) => (
                  <div key={i} className="ep-kf-simple-row">
                    <span className="ep-kf-index">{i + 1}</span>

                    {border === "color" ? (
                      <>
                        <input type="color" className="ep-color-input"
                          value={normalizeColor(item as string)}
                          onChange={e => {
                            const updated = [...layer.border.ColororMask as string[]];
                            updated[i] = e.target.value;
                            up({ border: { ...layer.border, ColororMask: updated } });
                          }}/>
                        <input name="border_color_field_panel" className="ep-input ep-input--hex" type="text"
                          value={item as string}
                          maxLength={7}
                          onChange={e => {
                            const val = e.target.value;
                            if (/^#[0-9a-fA-F]{0,6}$/.test(val)) {
                              const updated = [...layer.border.ColororMask as string[]];
                              updated[i] = val;
                              up({ border: { ...layer.border, ColororMask: updated } });
                            }
                          }}/>
                      </>
                    ) : (
                      <>
                        <span className="ep-mask-icon">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z"
                              stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
                            <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.8"
                              strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </span>
                        <span className="ep-mask-name">{(item as File).name}</span>
                      </>
                    )}

                    {
                      i === 0 
                      ? 
                      <></> 
                      :
                      <button type="button" className="ep-kf-del" onClick={() => {
                        const updated = [...layer.border.ColororMask as any[]];
                        updated.splice(i, 1);
                        up({ border: { ...layer.border, ColororMask: updated } });
                      }}>
                        ✕
                      </button>
                    }
                  </div>
                ))}
              </div>

              {border === "color" ? (
                <button type="button" className="ep-add-kf-btn" onClick={() => {
                  up({ border: { ...layer.border, ColororMask: [...layer.border.ColororMask as string[], "#ffffff"] } });
                }}>+ Add color</button>
              ) : (
                <label className="ep-upload-btn ep-upload-btn--block" style={{ marginTop: "6px" }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
                    <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                  Add mask file
                  <input type="file" accept="video/*,image/*" hidden
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) up({ border: { ...layer.border, ColororMask: [...layer.border.ColororMask as File[], file] } });
                      e.target.value = "";
                    }}/>
                </label>
              )}
            </Field>

            <Field label="Shadow">
              <input name="shadowX_field_panel" className="ep-input ep-input--xs" placeholder="X" type="number"
                value={layer.shadow.x}
                onChange={e => up({ shadow: { ...layer.shadow, x: Number(e.target.value) } })}/>
              <input name="shadowY_field_panel" className="ep-input ep-input--xs" placeholder="Y" type="number"
                value={layer.shadow.y}
                onChange={e => up({ shadow: { ...layer.shadow, y: Number(e.target.value) } })}/>
              <input type="color" className="ep-color-input"
                value={normalizeColor(layer.shadow.color)}
                onChange={e => {
                  up({ shadow: { ...layer.shadow, color : e.target.value } })
              }}/>
            </Field>

            <SectionLabel>Animation</SectionLabel>

            <Field label="Clip Dir" column>
              <div className="ep-chip-group">
                {CLIP_DIRS.map(d => (
                  <button type="button" key={d}
                    className={`ep-chip${layer.clipDir === d ? " ep-chip--on" : ""}`}
                    onClick={() => up({ clipDir: d })}>{d}</button>
                ))}
                <button type="button" className="ep-kf-del" onClick={() => { up({ clipDir: "" }) }}>✕</button>
              </div>
            </Field>

            <Field label="Animate By">
              <div className="ep-radio-group">
                {["By Letter", "By Word"].map(v => (
                  <label key={v} className={`ep-radio${layer.animateBy === v ? " ep-radio--on" : ""}`}>
                    <input type="radio" name="ep-anim-by" value={v}
                      checked={layer.animateBy === v}
                      onChange={e => up({ animateBy: e.target.value })}/>
                    {v}
                  </label>
                ))}
              </div>
              <button type="button" className="ep-kf-deltwo" onClick={() => { up({ animateBy: "" }) }}>✕</button>
            </Field>

            <Field label="Text Start">
              <select name="textStart_field_panel" className="ep-select ep-select--sm" value={layer.textStart}
                onChange={e => up({ textStart: e.target.value })}>
                {ANIM_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </Field>

            <Field label="Text End">
              <select name="textEnd_field_panel" className="ep-select ep-select--sm" value={layer.textEnd}
                onChange={e => up({ textEnd: e.target.value })}>
                {ANIM_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </Field>

            <Field label="Snapshot" column>
              <button type="button" className="ep-add-kf-btn" onClick={() => {
                setSnapExpanded(p => !p);
              }}>
                {snapExpanded ? "▲ Hide" : "▼ Open"} path editor
              </button>
              {snapExpanded && (
                <div className="ep-snap-panel">
                  <div className="ep-snap-body">
                    <button type="button" className="ep-add-kf-btn"  onClick={addSnap}>+ Add Snapshot Point</button>
                    {layer.snapshots.map((n, i) => (
                      <div key={i} className="ep-snap-row">
                        <span className="ep-snap-dot"/>
                        <span className="ep-kf-index">#{i + 1}</span>
                        <span className="ep-snap-coords">x:{n.x} y:{n.y}</span>
                        <span className="ep-snap-time">{n.time.toFixed(2)}s</span>
                        {i < layer.snapshots.length - 1 && (
                          <>
                            <span className="ep-kf-sep">ease</span>
                            <select id={`snap-points-${i}`} className="ep-select ep-select--xs"
                              value={n.ease}
                              onChange={e => updateSnapEasing(i, e.target.value)}>
                              {EASING_OPTIONS.map(o => <option key={o}>{o}</option>)}
                            </select>
                          </>
                        )}
                        <button type="button" className="ep-kf-del"  onClick={() => removeSnap(i)}>✕</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Field>

            <SectionLabel>Background Box</SectionLabel>

            <Field label="Enable">
              <Toggle checked={layer.bgBox} onChange={v => up({ bgBox: v })}/>
            </Field>

            {layer.bgBox && (<>
              <Field label="Align" column>
                <div className="ep-align-grid">
                  {ALIGN_OPTIONS.map(a => (
                    <button type="button" key={a}
                      className={`ep-align-btn${layer.box.align === a ? " ep-align-btn--on" : ""}`}
                      onClick={() => up({ box: { ...layer.box, align: a } })} title={a}>
                      {ALIGN_ICONS[a]}
                    </button>
                  ))}
                </div>
              </Field>

              <Field label="Box W/H">
                <input className="ep-input ep-input--xs" placeholder="W" type="number"
                  value={layer.box.w}
                  onChange={e => up({ box: { ...layer.box, w: Number(e.target.value) } })}/>
                <input className="ep-input ep-input--xs" placeholder="H" type="number"
                  value={layer.box.h}
                  onChange={e => up({ box: { ...layer.box, h: Number(e.target.value) } })}/>
                <span className="ep-unit">px</span>
              </Field>

              <Field label="Box Clip" column>
                <div className="ep-chip-group">
                  {CLIP_DIRS.map(d => (
                    <button type="button" key={d}
                      className={`ep-chip${layer.box.clip === d ? " ep-chip--on" : ""}`}
                      onClick={() => up({ box: { ...layer.box, clip: d } })}>{d}</button>
                  ))}
                </div>
              </Field>

              <Field label="Radius">
                <input className="ep-input ep-input--xs" placeholder="0" type="number"
                  value={layer.box.radius}
                  onChange={e => up({ box: { ...layer.box, radius: Number(e.target.value) } })}/>
                <span className="ep-unit">px</span>
              </Field>

              <Field label="Box Color">
                <input type="color" className="ep-color-input" value={normalizeColor(layer.box.boxColor)}
                  onChange={e => up({ box: { ...layer.box, boxColor: e.target.value } })}/>
              </Field>

              <Field label="Box Opacity">
                <div className="ep-slider-row">
                  <input className="ep-range" type="range" min="0" max="1" step="0.05"
                    value={layer.box.boxOpacity}
                    onChange={e => up({ box: { ...layer.box, boxOpacity: Number(e.target.value) } })}/>
                  <output className="ep-range-val">{layer.box.boxOpacity}</output>
                </div>
              </Field>

              <Field label="Box Start">
                <select className="ep-select ep-select--sm" value={layer.box.start}
                  onChange={e => up({ box: { ...layer.box, start: e.target.value } })}>
                  {ANIM_OPTIONS.map(o => <option key={o}>{o}</option>)}
                </select>
              </Field>

              <Field label="Box End">
                <select className="ep-select ep-select--sm" value={layer.box.end}
                  onChange={e => up({ box: { ...layer.box, end: e.target.value } })}>
                  {ANIM_OPTIONS.map(o => <option key={o}>{o}</option>)}
                </select>
              </Field>
            </>)}
            <SectionLabel>Playback</SectionLabel>
            <Field label="Repeat">
              <Toggle checked={layer.repeat} onChange={v => up({ repeat: v })}/>
            </Field>

          </div>
        )}
      </aside>
    </div></>
  );
}

function Field({ label, children, column = false }: { label: string; children: ReactNode; column?: boolean }) {
  return (
    <div className={`ep-field${column ? " ep-field--col" : ""}`}>
      <span className="ep-label">{label}</span>
      <div className="ep-field-body">{children}</div>
    </div>
  );
}
function SectionLabel({ children }: { children: ReactNode }) {
  return <div className="ep-section-label">{children}</div>;
}
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="ep-toggle-wrap">
      <input type="checkbox" className="ep-toggle-input" checked={checked}
        onChange={e => onChange(e.target.checked)}/>
      <span className="ep-toggle-track">
        <span className="ep-toggle-thumb"/>
      </span>
      <span className="ep-toggle-txt">{checked ? "On" : "Off"}</span>
    </label>
  );
}
const ARROWS: Record<string, string> = {
  left:"M15 10H3M3 10L8 5M3 10L8 15", right:"M9 10H21M21 10L16 5M21 10L16 15",
  up:"M12 19V5M12 5L7 10M12 5L17 10", down:"M12 5V19M12 19L7 14M12 19L17 14",
};
function NudgeBtn({ dir, onClick }: { dir: string; onClick: () => void }) {
  return (
    <button type="button" className="ep-nudge" title={dir} onClick={onClick}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
        <path d={ARROWS[dir]} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </button>
  );
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Syne:wght@500;700&display=swap');

:root {
  --ep-bg:       #111;
  --ep-surface:  #1c1c1c;
  --ep-surface2: #242424;
  --ep-border:   #2e2e2e;
  --ep-text:     #f0ede8;
  --ep-muted:    #666;
  --ep-radius:   6px;
  --ep-w:        clamp(30vw, 30vw, 380px);
  --ep-trans:    460ms cubic-bezier(.4,0,.2,1);
}

.ep-panel {
  position:fixed; top:0; right:0;
  width:var(--ep-w); height:100dvh;
  background:var(--ep-bg); border-left:1px solid var(--ep-border);
  display:flex; flex-direction:column;
  transform:translateX(100%); transition:transform var(--ep-trans);
  z-index:100; font-family:'DM Mono',monospace;
}
.ep-panel--open { transform:translateX(0); }

.ep-header {
  display:flex; align-items:center; gap:12px;
  padding:18px 20px 14px; border-bottom:1px solid var(--ep-border); flex-shrink:0;
}
.ep-back {
  display:grid; place-items:center; width:30px; height:30px;
  border-radius:var(--ep-radius); border:1px solid var(--ep-border);
  background:none; color:var(--ep-muted); cursor:pointer;
  transition:color 150ms, border-color 150ms;
}
.ep-back:hover { color:var(--ep-text); border-color:var(--ep-text); }
.ep-title {
  font-family:'Syne',sans-serif; font-size:13px; font-weight:700;
  letter-spacing:.1em; text-transform:uppercase; color:var(--ep-text);
}

.ep-body {
  flex:1; overflow-y:auto; overflow-x:hidden; padding-bottom:40px;
  scrollbar-width:thin; scrollbar-color:var(--ep-border) transparent;
}

.ep-section-label {
  font-size:9px; letter-spacing:.15em; text-transform:uppercase;
  color:var(--ep-muted); padding:14px 20px 4px;
  border-top:1px solid var(--ep-border);
}
.ep-body > .ep-section-label:first-child { border-top:none; }

.ep-field {
  display:flex; align-items:center; gap:10px;
  padding:9px 20px; border-bottom:1px solid var(--ep-border); min-height:48px;
}
.ep-field--col { flex-direction:column; align-items:flex-start; }
.ep-field--col .ep-field-body { width:100%; }
.ep-label {
  font-size:10px; letter-spacing:.08em; text-transform:uppercase;
  color:var(--ep-muted); white-space:nowrap; min-width:62px;
}
.ep-field-body { display:flex; align-items:center; gap:8px; flex-wrap:wrap; flex:1; }

.ep-input {
  background:var(--ep-surface); border:1px solid var(--ep-border);
  border-radius:var(--ep-radius); color:var(--ep-text);
  font-family:'DM Mono',monospace; font-size:12px;
  padding:5px 6px; height:32px; outline:none; appearance:none;
  transition:border-color 150ms; box-sizing:border-box;
}
.ep-input:focus { border-color:#fff; }
.ep-input::placeholder { color:var(--ep-muted); }
.ep-input--wide { width:100%; flex:1; min-width:0; }
.ep-input--sm { width:60px; }
.ep-input--xs { width:55px; }
.ep-input--hex { width:72px; font-size:11px; }
.ep-unit { font-size:10px; color:var(--ep-muted); }

.ep-color-input {
  width:32px; height:32px; padding:1px;
  border-radius:var(--ep-radius); border:1px solid var(--ep-border);
  cursor:pointer; background:none; flex-shrink:0;
}
.ep-color-input--wide { width:72px; }

.ep-kf-list {
  display:flex; flex-direction:column; gap:6px; width:100%; margin-bottom:2px;
}
.ep-kf-simple-row {
  display:flex; align-items:center; gap:8px;
  padding:5px 0;
  border-bottom:1px solid var(--ep-border);
}
.ep-kf-simple-row:last-child { border-bottom:none; }

.ep-text-lines { display:flex; flex-direction:column; gap:6px; width:100%; }
.ep-text-line-row { display:flex; align-items:center; gap:7px; width:100%; }
.ep-line-radio { display:flex; align-items:center; cursor:pointer; flex-shrink:0; }
.ep-line-radio input { display:none; }
.ep-line-radio-dot {
  width:14px; height:14px; border-radius:50%;
  border:1.5px solid var(--ep-border); background:none;
  transition:border-color 150ms, background 150ms; flex-shrink:0;
}
.ep-line-radio input:checked + .ep-line-radio-dot { background:#fff; border-color:#fff; }
.ep-input--active { border-color:#fff; }

.ep-pos-group { display:flex; align-items:center; gap:4px; }
.ep-pos-label {
  font-size:10px; color:var(--ep-muted); letter-spacing:.08em;
  text-transform:uppercase; margin-right:2px;
}
.ep-pos-divider { width:1px; height:18px; background:var(--ep-border); margin:0 5px; }
.ep-nudge {
  width:26px; height:26px; display:grid; place-items:center;
  background:var(--ep-surface); border:1px solid var(--ep-border);
  border-radius:4px; color:var(--ep-muted); cursor:pointer;
  transition:color 120ms, border-color 120ms;
}
.ep-nudge:hover { color:var(--ep-text); border-color:#fff; }
.ep-nudge:active { transform:scale(.9); }

.ep-kf-row {
  display:flex; align-items:center; gap:5px;
  padding:4px 0; flex-wrap:wrap;
}
.ep-kf-index { font-size:9px; color:var(--ep-muted); min-width:12px; pointer-events : none;}
.ep-kf-sep { font-size:10px; color:var(--ep-muted); white-space:nowrap; pointer-events : none; }
.ep-kf-del {
  width:20px; height:20px; display:grid; place-items:center;
  background:none; border:1px solid var(--ep-border); border-radius:3px;
  color:var(--ep-muted); cursor:pointer; font-size:9px; flex-shrink:0;
  transition:border-color 150ms, color 150ms; margin-left:auto;
}
.ep-kf-deltwo {
  width:20px; height:20px; display:grid; place-items:center;
  background:none; border:1px solid var(--ep-border); border-radius:3px;
  color:var(--ep-muted); cursor:pointer; font-size:9px; flex-shrink:0;
  transition:border-color 150ms, color 150ms;
}
.ep-kf-del:hover { border-color:#f44; color:#f44; }
.ep-kf-deltwo:hover { border-color:#f44; color:#f44; }
.ep-add-kf-btn {
  font-family:'DM Mono',monospace; font-size:11px; letter-spacing:.04em;
  padding:5px 10px; margin-top:6px;
  border:1px dashed var(--ep-border); border-radius:var(--ep-radius);
  background:none; color:var(--ep-muted); cursor:pointer;
  transition:border-color 150ms, color 150ms;
}
.ep-add-kf-btn:hover { border-color:#fff; color:#fff; }

.ep-select {
  appearance:none; background:var(--ep-surface); border:1px solid var(--ep-border);
  border-radius:var(--ep-radius); color:var(--ep-text);
  font-family:'DM Mono',monospace; font-size:12px;
  padding:5px 9px; height:32px; cursor:pointer; outline:none;
  transition:border-color 150ms;
}
.ep-select:focus { border-color:#fff; }
.ep-select--sm { min-width:110px; }
.ep-select--xs { min-width:82px; font-size:11px; height:28px; padding:3px 7px;}

.ep-slider-row { display:flex; align-items:center; gap:10px; flex:1; }
.ep-range {
  -webkit-appearance:none; flex:1; height:2px; border-radius:1px;
  background:var(--ep-border); outline:none;
}
.ep-range::-webkit-slider-thumb {
  -webkit-appearance:none; width:12px; height:12px;
  border-radius:50%; background:#fff; cursor:grab; border:2px solid var(--ep-bg);
}
.ep-range-val { font-size:11px; color:var(--ep-muted); min-width:28px; text-align:right; }

.ep-radio-group {
  display:flex; gap:2px; background:var(--ep-surface2);
  border:1px solid var(--ep-border); border-radius:var(--ep-radius); padding:2px;
}
.ep-radio {
  font-size:11px; padding:4px 10px; border-radius:4px;
  color:var(--ep-muted); cursor:pointer; user-select:none;
  transition:background 150ms, color 150ms; white-space:nowrap;
}
.ep-radio input { display:none; }
.ep-radio--on { background:#fff; color:#000; }

.ep-chip-group { display:flex; gap:4px; flex-wrap:wrap; }
.ep-chip {
  font-family:'DM Mono',monospace; font-size:10px; padding:4px 10px;
  border:1px solid var(--ep-border); border-radius:20px;
  background:none; color:var(--ep-muted); cursor:pointer; white-space:nowrap;
  transition:border-color 150ms, color 150ms, background 150ms;
}
.ep-chip:hover { border-color:#888; color:var(--ep-text); }
.ep-chip--on { background:#fff; border-color:#fff; color:#000; }

.ep-border-top { display:flex; align-items:center; gap:8px; flex-wrap:wrap; padding-bottom:8px; }
.ep-border-extra { padding-top:6px; }
.ep-upload-btn {
  display:inline-flex; align-items:center; padding:5px 12px;
  border:1px dashed var(--ep-border); border-radius:var(--ep-radius);
  font-size:11px; color:var(--ep-muted); cursor:pointer; letter-spacing:.04em;
  transition:border-color 150ms, color 150ms;
}
.ep-upload-btn:hover { border-color:#fff; color:#fff; }
.ep-upload-btn--block { width:100%; justify-content:center; gap:7px; padding:8px 12px; margin-top:6px; }
.ep-mask-icon { color:var(--ep-muted); display:flex; align-items:center; flex-shrink:0; }
.ep-mask-name { font-size:11px; color:var(--ep-text); flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.ep-field-hint { font-size:10px; color:var(--ep-muted); margin:0 0 6px; line-height:1.4; }
.ep-text-toggle { display:flex; gap:2px; background:var(--ep-surface2); border:1px solid var(--ep-border); border-radius:var(--ep-radius); padding:2px; margin-bottom:8px; width:fit-content; }
.ep-toggle-btn { font-family:"DM Mono",monospace; font-size:11px; padding:4px 14px; border-radius:4px; border:none; background:none; color:var(--ep-muted); cursor:pointer; transition:background 150ms, color 150ms; }
.ep-toggle-btn--on { background:#fff; color:#000; }
.ep-textarea { height:auto; resize:vertical; min-height:72px; line-height:1.5; padding:8px 10px; word-break: break-word; }

.ep-toggle-wrap { display:flex; align-items:center; gap:10px; cursor:pointer; }
.ep-toggle-input { display:none; }
.ep-toggle-track {
  width:34px; height:18px; border-radius:9px;
  background:var(--ep-surface2); border:1px solid var(--ep-border);
  position:relative; transition:background 200ms; flex-shrink:0;
}
.ep-toggle-input:checked + .ep-toggle-track { background:#fff; }
.ep-toggle-thumb {
  position:absolute; top:2px; left:2px; width:12px; height:12px;
  border-radius:50%; background:var(--ep-muted); transition:transform 200ms, background 200ms;
}
.ep-toggle-input:checked + .ep-toggle-track .ep-toggle-thumb {
  transform:translateX(16px); background:#000;
}
.ep-toggle-txt { font-size:11px; color:var(--ep-muted); }

.ep-align-grid { display:grid; grid-template-columns:repeat(3, 30px); gap:3px; }
.ep-align-btn {
  width:30px; height:30px; display:grid; place-items:center;
  background:var(--ep-surface); border:1px solid var(--ep-border);
  border-radius:4px; color:var(--ep-muted); font-size:13px; cursor:pointer;
  transition:border-color 150ms, color 150ms, background 150ms;
}
.ep-align-btn:hover { border-color:#888; color:var(--ep-text); }
.ep-align-btn--on { background:#fff; border-color:#fff; color:#000; }

.ep-snap-panel {
  width:100%; border:1px solid var(--ep-border);
  border-radius:var(--ep-radius); margin-top:8px; overflow:hidden;
}
.ep-snap-body { padding:8px 10px; display:flex; flex-direction:column; gap:2px; }
.ep-snap-row {
  display:flex; align-items:center; gap:6px; padding:5px 0;
  border-top:1px solid var(--ep-border);
}
.ep-snap-row:first-of-type { border-top:none; }
.ep-snap-dot { width:8px; height:8px; border-radius:50%; background:#22c55e; flex-shrink:0; pointer-events : none; }
.ep-snap-coords { font-size:10px; color:var(--ep-muted); flex:1; pointer-events : none; }
.ep-snap-time {
    font-size: 10px;
    color: var(--ep-muted);
    white-space: nowrap;
    flex-shrink: 0;
    font-variant-numeric: tabular-nums;
}
@media (max-width:600px) {
  :root { --ep-w:100vw; }
  .ep-panel { border-left:none; }
  .ep-field { padding:9px 14px; }
  .ep-chip-group { gap:3px; }
}
`;
*/

import { useEffect, useState, memo, type ReactNode } from "react";
import type { TextLayer, ColorKF, SizeKF, SnapShotKF, MaskKF } from "./types";
import { useLayers, useLayersState, useSelectedLayer } from "./new/LayersContext";

const fonts = [
  { font: "Arial" }, { font: "AbrilFatface" }, { font: "AlexBrush" }, { font: "Aller" },
  { font: "Allura" }, { font: "AmaticSC" }, { font: "Antonio" }, { font: "Arizonia" },
  { font: "Bebas" }, { font: "blackjack" }, { font: "CaviarDreams" }, { font: "ChunkFive" },
  { font: "CooperHewitt" }, { font: "Courier-Prime" }, { font: "DancingScript" }, { font: "Exo" },
  { font: "FiraSans" }, { font: "GrandHotel" }, { font: "GreatVibes" }, { font: "JosefinSans" },
  { font: "KaushanScript" }, { font: "Lato" }, { font: "LeagueGothic" }, { font: "LeagueSpartan" },
  { font: "Lobster" }, { font: "LobsterTwo" }, { font: "MonsterratAlternates" }, { font: "norwester" },
  { font: "OpenSans" }, { font: "ostrich" }, { font: "Oswald" }, { font: "Pacifico" },
  { font: "PlayfairDisplay" }, { font: "Poppins" }, { font: "PTC55F" }, { font: "Quicksand" },
  { font: "Raleway" }, { font: "Roboto" }, { font: "Sansation" }, { font: "Sofia" },
  { font: "SourceSansPro" }, { font: "Titillium" }, { font: "Windsong" },
];

const CLIP_DIRS    = ["None" , "L → R", "R → L", "T → B", "B → T"];
const ANIM_OPTIONS = ["None","fade-in","fade","slide-left","slide-right","slide-up","slide-down","fade-slide-left","fade-slide-right" , "fade-slide-up" , "fade-slide-down" , "zoom-in" , "zoom-out" , "typewriter" , "blur-in" , "blur-out" , "bounce" , "wipe-left" ,  "wipe-right" , "pop" ];
const EASING_OPTIONS = [
  "easeInSine","easeOutSine","easeInOutSine","easeInQuad","easeOutQuad","easeInOutQuad",
  "easeInCubic","easeOutCubic","easeInOutCubic","easeInQuart","easeOutQuart","easeInOutQuart",
  "easeInQuint","easeOutQuint","easeInOutQuint","easeInExpo","easeOutExpo","easeInOutExpo",
  "easeInCirc","easeOutCirc","easeInOutCirc","easeInBack","easeOutBack","easeInOutBack",
  "easeInElastic","easeOutElastic","easeInOutElastic","easeInBounce","easeOutBounce","easeInOutBounce","linear",
];
const ALIGN_OPTIONS = [
  "top-left","top-center","top-right","mid-left","mid-center","mid-right","bot-left","bot-center","bot-right",
];
const ALIGN_ICONS: Record<string, string> = {
  "top-left":"↖","top-center":"↑","top-right":"↗",
  "mid-left":"←","mid-center":"·","mid-right":"→",
  "bot-left":"↙","bot-center":"↓","bot-right":"↘",
};

type Props = {
  type          : string;
  setType       : React.Dispatch<React.SetStateAction<string>>;
  selectedId    : string | null;
  setSelectedId : (id: string | null) => void;
  onAdd         : () => void;
  playheadXRef  : React.RefObject<number>;
  pixelPerSecond: number;
  setLayersIDs : React.Dispatch<React.SetStateAction<string[]>>;
};

export default memo(function TextEditPanel({
  type, setType, selectedId, setSelectedId, playheadXRef, pixelPerSecond , setLayersIDs
}: Props) {
  const { updateLayer, removeLayer, addLayer , getLayer } = useLayers();

  const layers = useLayersState();
  const layer = useSelectedLayer(selectedId);

  const [border,       setBorder]       = useState<"color" | "Mask">("color");
  const [snapExpanded, setSnapExpanded] = useState(false);

  const up = (patch: Partial<TextLayer>) => {
    if (!selectedId) return;
    updateLayer(selectedId, patch);
  };

  const addSizeKF = () => {
    if (!layer) return;
    up({ sizeKFs: [...layer.sizeKFs, { size: 48, start: 0, end: 1 } as SizeKF] });
  };
  const updateSizeKFValue = (i: number, size: number) =>
    up({ sizeKFs: layer!.sizeKFs.map((k, idx) => idx === i ? { ...k, size } : k) });
  const removeSizeKF = (i: number) =>
    up({ sizeKFs: layer!.sizeKFs.filter((_, idx) => idx !== i) });

  const addColorKF = () => {
    if (!layer) return;
    up({ colorKFs: [...layer.colorKFs, { color: "#ffffff", start: 0, end: 1 } as ColorKF] });
  };
  const updateColorKFValue = (i: number, color: string) =>
    up({ colorKFs: layer!.colorKFs.map((k, idx) => idx === i ? { ...k, color } : k) });
  const removeColorKF = (i: number) =>
    up({ colorKFs: layer!.colorKFs.filter((_, idx) => idx !== i) });

  const addSnap = () => {
    if (!layer) return;
    const time = playheadXRef.current / pixelPerSecond;
    const next: SnapShotKF = { ease: "linear", x: layer.x, y: layer.y, time };
    up({ snapshots: [...layer.snapshots, next] });
  };
  const removeSnap = (i: number) =>
    up({ snapshots: layer!.snapshots.filter((_, idx) => idx !== i) });
  const updateSnapEasing = (i: number, val: string) =>
    up({ snapshots: layer!.snapshots.map((n, idx) => idx === i ? { ...n, ease: val } : n) });

  const addMask = (file: File) => {
    if (!layer) return;
    up({ makeKFs: [...layer.makeKFs, { file, x: 0, y: 0, start: 0, end: 0 } as MaskKF] });
  };
  const removeMask = (i: number) =>
    up({ makeKFs: layer!.makeKFs.filter((_, idx) => idx !== i) });

  useEffect(() => {
    if (!layer) return;
    const arr = layer.border.ColororMask;
    if (arr.length === 0) return;
    setBorder(arr[0] instanceof File ? "Mask" : "color");
  }, [selectedId]);

  const normalizeColor = (color: any) => {
    if (!color) return "#000000";
    return color.startsWith?.("#") ? color : `#${color}`;
  };

  return (
    <div
      onMouseDown={e => e.stopPropagation()}
      onClick={e => e.stopPropagation()}
      onMouseUp={e => e.stopPropagation()}
    >
      <style>{css}</style>

      <aside className={`ep-panel${type === "Text" && layer ? " ep-panel--open" : ""}`}>
        <div className="ep-header">
          <button className="ep-back" type="button" onClick={() => setType("")} title="Go back">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
              <path d="M11 4L5 10M5 10L11 16M5 10H17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <span className="ep-title">Text Layer</span>
        </div>

        {layer && (
          <div className="ep-body">

            <SectionLabel>Content</SectionLabel>
            <Field label="Mode">
              <div className="ep-text-toggle">
                <button type="button" className={`ep-toggle-btn${!layer.isMulti?" ep-toggle-btn--on":""}`} onClick={() => up({ isMulti: false })}>Single</button>
                <button type="button" className={`ep-toggle-btn${layer.isMulti?" ep-toggle-btn--on":""}`}  onClick={() => up({ isMulti: true })}>Multi</button>
              </div>
            </Field>
            <Field label="Text" column>
              {layer.isMulti ? (
                <textarea
                  className="ep-input ep-input--wide ep-textarea"
                  placeholder="Type something…"
                  rows={15}
                  value={layer.text}
                  onChange={e => up({ text: e.target.value })}
                  style={{ whiteSpace: "pre-wrap" }}
                />
              ) : (
                <>
                  <div className="ep-text-lines">
                    {layers.map((l, i) => (
                      <div key={l.id} className="ep-text-line-row">
                        <label className="ep-line-radio" title={`Select layer ${i + 1}`}>
                          <input type="radio" name="ep-active-line" checked={selectedId === l.id} onChange={() => setSelectedId(l.id)}/>
                          <span className="ep-line-radio-dot"/>
                        </label>
                        <input
                          className={`ep-input ep-input--wide${selectedId === l.id && layers.length > 1 ? " ep-input--active" : ""}`}
                          placeholder={`Text ${i + 1}…`}
                          type="text"
                          value={l.text}
                          onFocus={() => setSelectedId(l.id)}
                          onChange={e => updateLayer(l.id, { text: e.target.value })}
                        />
                        {layers.length > 1 && (
                          <button type="button" className="ep-kf-del" onClick={() => {
                            removeLayer(l.id);
                            if (selectedId === l.id) {
                              const remaining = layers.filter(r => r.id !== l.id);
                              setSelectedId(remaining[0]?.id ?? null);
                            }
                          }}>✕</button>
                        )}
                      </div>
                    ))}
                  </div>
                  <button type="button" className="ep-add-kf-btn" onClick={() => {
                    const id = addLayer();
                    setSelectedId(id);
                    setLayersIDs(prev => [...prev, id]);
                  }}>+ Add text</button>
                </>
              )}
            </Field>

            <Field label="Position">
              <div className="ep-pos-group">
                <span className="ep-pos-label">X</span>
                <NudgeBtn dir="left"  onClick={() =>{
                  const l = getLayer(selectedId!);
                  if (l) up({ x: l.x - 1 });
                }}/>
                <NudgeBtn dir="right" onClick={() => {
                  const l = getLayer(selectedId!);
                  if (l) up({ x: l.x + 1 }); 
                }}/>
                <div className="ep-pos-divider"/>
                <span className="ep-pos-label">Y</span>
                <NudgeBtn dir="up"   onClick={() => {
                  const l = getLayer(selectedId!);
                  if (l) up({ y: l.y - 1 });
                }}/>
                <NudgeBtn dir="down" onClick={() => {
                  const l = getLayer(selectedId!);
                  if (l) up({ y: l.y + 1 });
                }}/>
              </div>
            </Field>

            <SectionLabel>Typography</SectionLabel>

            <Field label="Size" column>
              <div className="ep-kf-list">
                {layer.sizeKFs.map((kf, i) => (
                  <div key={i} className="ep-kf-simple-row">
                    <span className="ep-kf-index">{i + 1}</span>
                    <input className="ep-input ep-input--sm" type="number" placeholder="40" value={kf.size}
                      onChange={e => updateSizeKFValue(i, Number(e.target.value))}/>
                    <span className="ep-unit">px</span>
                    {i > 0 && <button type="button" className="ep-kf-del" onClick={() => removeSizeKF(i)}>✕</button>}
                  </div>
                ))}
              </div>
              <button type="button" className="ep-add-kf-btn" onClick={addSizeKF}>+ Add size</button>
            </Field>

            <Field label="Font">
              <select className="ep-select" value={layer.font} onChange={e => up({ font: e.target.value })}>
                {fonts.map((f, i) => <option key={i} value={f.font} style={{ fontFamily: f.font }}>{f.font}</option>)}
              </select>
            </Field>

            <Field label="Color" column>
              <div className="ep-kf-list">
                {layer.colorKFs.map((kf, i) => (
                  <div key={i} className="ep-kf-simple-row">
                    <span className="ep-kf-index">{i + 1}</span>
                    <input type="color" className="ep-color-input" value={kf.color} onChange={e => updateColorKFValue(i, e.target.value)}/>
                    <input className="ep-input ep-input--hex" type="text" value={kf.color} maxLength={7}
                      onChange={e => { if (/^#[0-9a-fA-F]{0,6}$/.test(e.target.value)) updateColorKFValue(i, e.target.value); }}/>
                    {i > 0 && <button type="button" className="ep-kf-del" onClick={() => removeColorKF(i)}>✕</button>}
                  </div>
                ))}
              </div>
              <button type="button" className="ep-add-kf-btn" onClick={addColorKF}>+ Add color</button>
            </Field>

            <Field label="Text Mask" column>
              <p className="ep-field-hint">Photo or video masked onto the text fill</p>
              <div className="ep-kf-list">
                {layer.makeKFs.map((f, i) => (
                  <div key={i} className="ep-kf-simple-row">
                    <span className="ep-kf-index">{i + 1}</span>
                    <span className="ep-mask-icon">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
                        <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </span>
                    <span className="ep-mask-name">{f.file?.name}</span>
                    <button type="button" className="ep-kf-del" onClick={() => removeMask(i)}>✕</button>
                  </div>
                ))}
              </div>
              <label className="ep-upload-btn ep-upload-btn--block">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
                  <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                Add mask file
                <input type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) addMask(f); e.target.value = ""; }}/>
              </label>
            </Field>

            <Field label="Opacity">
              <div className="ep-slider-row">
                <input className="ep-range" type="range" min="0" max="1" step="0.05" value={layer.opacity}
                  onChange={e => up({ opacity: Number(e.target.value) })}/>
                <output className="ep-range-val">{layer.opacity.toFixed(2)}</output>
              </div>
            </Field>

            <Field label="Border" column>
              <div className="ep-border-top">
                <input className="ep-input ep-input--sm" placeholder="2" type="number" value={layer.border.size}
                  onChange={e => up({ border: { ...layer.border, size: Number(e.target.value) } })}/>
                <span className="ep-unit">px</span>
                <div className="ep-radio-group">
                  {(["color", "Mask"] as const).map(v => (
                    <label key={v} className={`ep-radio${border === v ? " ep-radio--on" : ""}`}>
                      <input type="radio" name="ep-border" value={v} checked={border === v}
                        onChange={() => { if (border !== v) { setBorder(v); up({ border: { ...layer.border, ColororMask: [] } }); }}}/>
                      {v === "color" ? "Color" : "Mask"}
                    </label>
                  ))}
                </div>
              </div>
              <div className="ep-kf-list">
                {(layer.border.ColororMask as any[]).map((item, i) => (
                  <div key={i} className="ep-kf-simple-row">
                    <span className="ep-kf-index">{i + 1}</span>
                    {border === "color" ? (
                      <>
                        <input type="color" className="ep-color-input" value={normalizeColor(item as string)}
                          onChange={e => { const u = [...layer.border.ColororMask as string[]]; u[i] = e.target.value; up({ border: { ...layer.border, ColororMask: u } }); }}/>
                        <input className="ep-input ep-input--hex" type="text" value={item as string} maxLength={7}
                          onChange={e => { if (/^#[0-9a-fA-F]{0,6}$/.test(e.target.value)) { const u = [...layer.border.ColororMask as string[]]; u[i] = e.target.value; up({ border: { ...layer.border, ColororMask: u } }); }}}/>
                      </>
                    ) : (
                      <>
                        <span className="ep-mask-icon"><svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
                        <span className="ep-mask-name">{(item as File).name}</span>
                      </>
                    )}
                    {i > 0 && (
                      <button type="button" className="ep-kf-del" onClick={() => {
                        const u = [...layer.border.ColororMask as any[]]; u.splice(i, 1); up({ border: { ...layer.border, ColororMask: u } });
                      }}>✕</button>
                    )}
                  </div>
                ))}
              </div>
              {border === "color" ? (
                <button type="button" className="ep-add-kf-btn" onClick={() =>
                  up({ border: { ...layer.border, ColororMask: [...layer.border.ColororMask as string[], "#ffffff"] } })
                }>+ Add color</button>
              ) : (
                <label className="ep-upload-btn ep-upload-btn--block" style={{ marginTop: "6px" }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
                  Add mask file
                  <input type="file" accept="video/*,image/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) up({ border: { ...layer.border, ColororMask: [...layer.border.ColororMask as File[], f] } }); e.target.value = ""; }}/>
                </label>
              )}
            </Field>

            <Field label="Shadow">
              <input className="ep-input ep-input--xs" placeholder="X" type="number" value={layer.shadow.x}
                onChange={e => up({ shadow: { ...layer.shadow, x: Number(e.target.value) } })}/>
              <input className="ep-input ep-input--xs" placeholder="Y" type="number" value={layer.shadow.y}
                onChange={e => up({ shadow: { ...layer.shadow, y: Number(e.target.value) } })}/>
              <input type="color" className="ep-color-input" value={normalizeColor(layer.shadow.color)}
                onChange={e => up({ shadow: { ...layer.shadow, color: e.target.value } })}/>
            </Field>

            <SectionLabel>Animation</SectionLabel>

            <Field label="Clip Dir" column>
              <div className="ep-chip-group">
                {CLIP_DIRS.map(d => (
                  <button type="button" key={d} className={`ep-chip${layer.clipDir === d ? " ep-chip--on" : ""}`} onClick={() => up({ clipDir: d })}>{d}</button>
                ))}
                <button type="button" className="ep-kf-del" onClick={() => up({ clipDir: "" })}>✕</button>
              </div>
            </Field>

            <Field label="Animate By">
              <div className="ep-radio-group">
                {["By Letter", "By Word"].map(v => (
                  <label key={v} className={`ep-radio${layer.animateBy === v ? " ep-radio--on" : ""}`}>
                    <input type="radio" name="ep-anim-by" value={v} checked={layer.animateBy === v} onChange={e => up({ animateBy: e.target.value })}/>
                    {v}
                  </label>
                ))}
              </div>
              <button type="button" className="ep-kf-deltwo" onClick={() => up({ animateBy: "" })}>✕</button>
            </Field>

            <Field label="Text Start">
              <select className="ep-select ep-select--sm" value={layer.textStart} onChange={e => up({ textStart: e.target.value })}>
                {ANIM_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </Field>
            <Field label="Text End">
              <select className="ep-select ep-select--sm" value={layer.textEnd} onChange={e => up({ textEnd: e.target.value })}>
                {ANIM_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </Field>

            <Field label="Snapshot" column>
              <button type="button" className="ep-add-kf-btn" onClick={() => setSnapExpanded(p => !p)}>
                {snapExpanded ? "▲ Hide" : "▼ Open"} path editor
              </button>
              {snapExpanded && (
                <div className="ep-snap-panel">
                  <div className="ep-snap-body">
                    <button type="button" className="ep-add-kf-btn" onClick={addSnap}>+ Add Snapshot Point</button>
                    {layer.snapshots.map((n, i) => (
                      <div key={i} className="ep-snap-row">
                        <span className="ep-snap-dot"/>
                        <span className="ep-kf-index">#{i + 1}</span>
                        <span className="ep-snap-coords">x:{Math.round(n.x)} y:{Math.round(n.y)}</span>
                        <span className="ep-snap-time">{n.time.toFixed(2)}s</span>
                        {i < layer.snapshots.length - 1 && (
                          <>
                            <span className="ep-kf-sep">ease</span>
                            <select className="ep-select ep-select--xs" value={n.ease} onChange={e => updateSnapEasing(i, e.target.value)}>
                              {EASING_OPTIONS.map(o => <option key={o}>{o}</option>)}
                            </select>
                          </>
                        )}
                        <button type="button" className="ep-kf-del" onClick={() => removeSnap(i)}>✕</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Field>

            <SectionLabel>Background Box</SectionLabel>

            <Field label="Enable">
              <Toggle checked={layer.bgBox} onChange={v => up({ bgBox: v })}/>
            </Field>

            {layer.bgBox && (<>
              <Field label="Align" column>
                <div className="ep-align-grid">
                  {ALIGN_OPTIONS.map(a => (
                    <button type="button" key={a} className={`ep-align-btn${layer.box.align === a ? " ep-align-btn--on" : ""}`}
                      onClick={() => up({ box: { ...layer.box, align: a } })} title={a}>{ALIGN_ICONS[a]}</button>
                  ))}
                </div>
              </Field>
              <Field label="Box W/H">
                <input className="ep-input ep-input--xs" placeholder="W" type="number" value={layer.box.w} onChange={e => up({ box: { ...layer.box, w: Number(e.target.value) } })}/>
                <input className="ep-input ep-input--xs" placeholder="H" type="number" value={layer.box.h} onChange={e => up({ box: { ...layer.box, h: Number(e.target.value) } })}/>
                <span className="ep-unit">px</span>
              </Field>
              <Field label="Box Clip" column>
                <div className="ep-chip-group">
                  {CLIP_DIRS.map(d => (
                    <button type="button" key={d} className={`ep-chip${layer.box.clip === d ? " ep-chip--on" : ""}`} onClick={() => up({ box: { ...layer.box, clip: d } })}>{d}</button>
                  ))}
                </div>
              </Field>
              <Field label="Radius">
                <input className="ep-input ep-input--xs" placeholder="0" type="number" value={layer.box.radius} onChange={e => up({ box: { ...layer.box, radius: Number(e.target.value) } })}/>
                <span className="ep-unit">px</span>
              </Field>
              <Field label="Box Color">
                <input type="color" className="ep-color-input" value={normalizeColor(layer.box.boxColor)} onChange={e => up({ box: { ...layer.box, boxColor: e.target.value } })}/>
              </Field>
              <Field label="Box Opacity">
                <div className="ep-slider-row">
                  <input className="ep-range" type="range" min="0" max="1" step="0.05" value={layer.box.boxOpacity} onChange={e => up({ box: { ...layer.box, boxOpacity: Number(e.target.value) } })}/>
                  <output className="ep-range-val">{layer.box.boxOpacity}</output>
                </div>
              </Field>
              <Field label="Box Start">
                <select className="ep-select ep-select--sm" value={layer.box.start} onChange={e => up({ box: { ...layer.box, start: e.target.value } })}>
                  {ANIM_OPTIONS.map(o => <option key={o}>{o}</option>)}
                </select>
              </Field>
              <Field label="Box End">
                <select className="ep-select ep-select--sm" value={layer.box.end} onChange={e => up({ box: { ...layer.box, end: e.target.value } })}>
                  {ANIM_OPTIONS.map(o => <option key={o}>{o}</option>)}
                </select>
              </Field>
            </>)}

            <SectionLabel>Playback</SectionLabel>
            <Field label="Repeat">
              <Toggle checked={layer.repeat} onChange={v => up({ repeat: v })}/>
            </Field>

          </div>
        )}
      </aside>
    </div>
  );
});


function Field({ label, children, column = false }: { label: string; children: ReactNode; column?: boolean }) {
  return (
    <div className={`ep-field${column ? " ep-field--col" : ""}`}>
      <span className="ep-label">{label}</span>
      <div className="ep-field-body">{children}</div>
    </div>
  );
}
function SectionLabel({ children }: { children: ReactNode }) {
  return <div className="ep-section-label">{children}</div>;
}
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="ep-toggle-wrap">
      <input type="checkbox" className="ep-toggle-input" checked={checked} onChange={e => onChange(e.target.checked)}/>
      <span className="ep-toggle-track"><span className="ep-toggle-thumb"/></span>
      <span className="ep-toggle-txt">{checked ? "On" : "Off"}</span>
    </label>
  );
}
const ARROWS: Record<string, string> = {
  left:"M15 10H3M3 10L8 5M3 10L8 15", right:"M9 10H21M21 10L16 5M21 10L16 15",
  up:"M12 19V5M12 5L7 10M12 5L17 10", down:"M12 5V19M12 19L7 14M12 19L17 14",
};
function NudgeBtn({ dir, onClick }: { dir: string; onClick: () => void }) {
  return (
    <button type="button" className="ep-nudge" title={dir} onClick={onClick}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
        <path d={ARROWS[dir]} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </button>
  );
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Syne:wght@500;700&display=swap');
:root{--ep-bg:#111;--ep-surface:#1c1c1c;--ep-surface2:#242424;--ep-border:#2e2e2e;--ep-text:#f0ede8;--ep-muted:#666;--ep-radius:6px;--ep-w:clamp(30vw,30vw,380px);--ep-trans:460ms cubic-bezier(.4,0,.2,1)}
.ep-panel{position:fixed;top:0;right:0;width:var(--ep-w);height:100dvh;background:var(--ep-bg);border-left:1px solid var(--ep-border);display:flex;flex-direction:column;transform:translateX(100%);transition:transform var(--ep-trans);z-index:100;font-family:'DM Mono',monospace}
.ep-panel--open{transform:translateX(0)}
.ep-header{display:flex;align-items:center;gap:12px;padding:18px 20px 14px;border-bottom:1px solid var(--ep-border);flex-shrink:0}
.ep-back{display:grid;place-items:center;width:30px;height:30px;border-radius:var(--ep-radius);border:1px solid var(--ep-border);background:none;color:var(--ep-muted);cursor:pointer;transition:color 150ms,border-color 150ms}
.ep-back:hover{color:var(--ep-text);border-color:var(--ep-text)}
.ep-title{font-family:'Syne',sans-serif;font-size:13px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--ep-text)}
.ep-body{flex:1;overflow-y:auto;overflow-x:hidden;padding-bottom:40px;scrollbar-width:thin;scrollbar-color:var(--ep-border) transparent}
.ep-section-label{font-size:9px;letter-spacing:.15em;text-transform:uppercase;color:var(--ep-muted);padding:14px 20px 4px;border-top:1px solid var(--ep-border)}
.ep-body>.ep-section-label:first-child{border-top:none}
.ep-field{display:flex;align-items:center;gap:10px;padding:9px 20px;border-bottom:1px solid var(--ep-border);min-height:48px}
.ep-field--col{flex-direction:column;align-items:flex-start}
.ep-field--col .ep-field-body{width:100%}
.ep-label{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--ep-muted);white-space:nowrap;min-width:62px}
.ep-field-body{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:1}
.ep-input{background:var(--ep-surface);border:1px solid var(--ep-border);border-radius:var(--ep-radius);color:var(--ep-text);font-family:'DM Mono',monospace;font-size:12px;padding:5px 6px;height:32px;outline:none;appearance:none;transition:border-color 150ms;box-sizing:border-box}
.ep-input:focus{border-color:#fff}
.ep-input::placeholder{color:var(--ep-muted)}
.ep-input--wide{width:100%;flex:1;min-width:0}
.ep-input--sm{width:60px}
.ep-input--xs{width:55px}
.ep-input--hex{width:72px;font-size:11px}
.ep-input--active{border-color:#fff}
.ep-unit{font-size:10px;color:var(--ep-muted)}
.ep-color-input{width:32px;height:32px;padding:1px;border-radius:var(--ep-radius);border:1px solid var(--ep-border);cursor:pointer;background:none;flex-shrink:0}
.ep-kf-list{display:flex;flex-direction:column;gap:6px;width:100%;margin-bottom:2px}
.ep-kf-simple-row{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--ep-border)}
.ep-kf-simple-row:last-child{border-bottom:none}
.ep-text-lines{display:flex;flex-direction:column;gap:6px;width:100%}
.ep-text-line-row{display:flex;align-items:center;gap:7px;width:100%}
.ep-line-radio{display:flex;align-items:center;cursor:pointer;flex-shrink:0}
.ep-line-radio input{display:none}
.ep-line-radio-dot{width:14px;height:14px;border-radius:50%;border:1.5px solid var(--ep-border);background:none;transition:border-color 150ms,background 150ms;flex-shrink:0}
.ep-line-radio input:checked+.ep-line-radio-dot{background:#fff;border-color:#fff}
.ep-pos-group{display:flex;align-items:center;gap:4px}
.ep-pos-label{font-size:10px;color:var(--ep-muted);letter-spacing:.08em;text-transform:uppercase;margin-right:2px}
.ep-pos-divider{width:1px;height:18px;background:var(--ep-border);margin:0 5px}
.ep-nudge{width:26px;height:26px;display:grid;place-items:center;background:var(--ep-surface);border:1px solid var(--ep-border);border-radius:4px;color:var(--ep-muted);cursor:pointer;transition:color 120ms,border-color 120ms}
.ep-nudge:hover{color:var(--ep-text);border-color:#fff}
.ep-nudge:active{transform:scale(.9)}
.ep-kf-index{font-size:9px;color:var(--ep-muted);min-width:12px;pointer-events:none}
.ep-kf-sep{font-size:10px;color:var(--ep-muted);white-space:nowrap;pointer-events:none}
.ep-kf-del{width:20px;height:20px;display:grid;place-items:center;background:none;border:1px solid var(--ep-border);border-radius:3px;color:var(--ep-muted);cursor:pointer;font-size:9px;flex-shrink:0;transition:border-color 150ms,color 150ms;margin-left:auto}
.ep-kf-deltwo{width:20px;height:20px;display:grid;place-items:center;background:none;border:1px solid var(--ep-border);border-radius:3px;color:var(--ep-muted);cursor:pointer;font-size:9px;flex-shrink:0;transition:border-color 150ms,color 150ms}
.ep-kf-del:hover,.ep-kf-deltwo:hover{border-color:#f44;color:#f44}
.ep-add-kf-btn{font-family:'DM Mono',monospace;font-size:11px;letter-spacing:.04em;padding:5px 10px;margin-top:6px;border:1px dashed var(--ep-border);border-radius:var(--ep-radius);background:none;color:var(--ep-muted);cursor:pointer;transition:border-color 150ms,color 150ms}
.ep-add-kf-btn:hover{border-color:#fff;color:#fff}
.ep-select{appearance:none;background:var(--ep-surface);border:1px solid var(--ep-border);border-radius:var(--ep-radius);color:var(--ep-text);font-family:'DM Mono',monospace;font-size:12px;padding:5px 9px;height:32px;cursor:pointer;outline:none;transition:border-color 150ms}
.ep-select:focus{border-color:#fff}
.ep-select--sm{min-width:110px}
.ep-select--xs{min-width:82px;font-size:11px;height:28px;padding:3px 7px}
.ep-slider-row{display:flex;align-items:center;gap:10px;flex:1}
.ep-range{-webkit-appearance:none;flex:1;height:2px;border-radius:1px;background:var(--ep-border);outline:none}
.ep-range::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:12px;border-radius:50%;background:#fff;cursor:grab;border:2px solid var(--ep-bg)}
.ep-range-val{font-size:11px;color:var(--ep-muted);min-width:28px;text-align:right}
.ep-radio-group{display:flex;gap:2px;background:var(--ep-surface2);border:1px solid var(--ep-border);border-radius:var(--ep-radius);padding:2px}
.ep-radio{font-size:11px;padding:4px 10px;border-radius:4px;color:var(--ep-muted);cursor:pointer;user-select:none;transition:background 150ms,color 150ms;white-space:nowrap}
.ep-radio input{display:none}
.ep-radio--on{background:#fff;color:#000}
.ep-chip-group{display:flex;gap:4px;flex-wrap:wrap}
.ep-chip{font-family:'DM Mono',monospace;font-size:10px;padding:4px 10px;border:1px solid var(--ep-border);border-radius:20px;background:none;color:var(--ep-muted);cursor:pointer;white-space:nowrap;transition:border-color 150ms,color 150ms,background 150ms}
.ep-chip:hover{border-color:#888;color:var(--ep-text)}
.ep-chip--on{background:#fff;border-color:#fff;color:#000}
.ep-border-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding-bottom:8px}
.ep-upload-btn{display:inline-flex;align-items:center;padding:5px 12px;border:1px dashed var(--ep-border);border-radius:var(--ep-radius);font-size:11px;color:var(--ep-muted);cursor:pointer;letter-spacing:.04em;transition:border-color 150ms,color 150ms}
.ep-upload-btn:hover{border-color:#fff;color:#fff}
.ep-upload-btn--block{width:100%;justify-content:center;gap:7px;padding:8px 12px;margin-top:6px}
.ep-mask-icon{color:var(--ep-muted);display:flex;align-items:center;flex-shrink:0}
.ep-mask-name{font-size:11px;color:var(--ep-text);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ep-field-hint{font-size:10px;color:var(--ep-muted);margin:0 0 6px;line-height:1.4}
.ep-text-toggle{display:flex;gap:2px;background:var(--ep-surface2);border:1px solid var(--ep-border);border-radius:var(--ep-radius);padding:2px;margin-bottom:8px;width:fit-content}
.ep-toggle-btn{font-family:"DM Mono",monospace;font-size:11px;padding:4px 14px;border-radius:4px;border:none;background:none;color:var(--ep-muted);cursor:pointer;transition:background 150ms,color 150ms}
.ep-toggle-btn--on{background:#fff;color:#000}
.ep-textarea{height:auto;resize:vertical;min-height:72px;line-height:1.5;padding:8px 10px;word-break:break-word}
.ep-toggle-wrap{display:flex;align-items:center;gap:10px;cursor:pointer}
.ep-toggle-input{display:none}
.ep-toggle-track{width:34px;height:18px;border-radius:9px;background:var(--ep-surface2);border:1px solid var(--ep-border);position:relative;transition:background 200ms;flex-shrink:0}
.ep-toggle-input:checked+.ep-toggle-track{background:#fff}
.ep-toggle-thumb{position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:50%;background:var(--ep-muted);transition:transform 200ms,background 200ms}
.ep-toggle-input:checked+.ep-toggle-track .ep-toggle-thumb{transform:translateX(16px);background:#000}
.ep-toggle-txt{font-size:11px;color:var(--ep-muted)}
.ep-align-grid{display:grid;grid-template-columns:repeat(3,30px);gap:3px}
.ep-align-btn{width:30px;height:30px;display:grid;place-items:center;background:var(--ep-surface);border:1px solid var(--ep-border);border-radius:4px;color:var(--ep-muted);font-size:13px;cursor:pointer;transition:border-color 150ms,color 150ms,background 150ms}
.ep-align-btn:hover{border-color:#888;color:var(--ep-text)}
.ep-align-btn--on{background:#fff;border-color:#fff;color:#000}
.ep-snap-panel{width:100%;border:1px solid var(--ep-border);border-radius:var(--ep-radius);margin-top:8px;overflow:hidden}
.ep-snap-body{padding:8px 10px;display:flex;flex-direction:column;gap:2px}
.ep-snap-row{display:flex;align-items:center;gap:6px;padding:5px 0;border-top:1px solid var(--ep-border)}
.ep-snap-row:first-of-type{border-top:none}
.ep-snap-dot{width:8px;height:8px;border-radius:50%;background:#22c55e;flex-shrink:0;pointer-events:none}
.ep-snap-coords{font-size:10px;color:var(--ep-muted);flex:1;pointer-events:none}
.ep-snap-time{font-size:10px;color:var(--ep-muted);white-space:nowrap;flex-shrink:0;font-variant-numeric:tabular-nums}
@media(max-width:600px){:root{--ep-w:100vw}.ep-panel{border-left:none}.ep-field{padding:9px 14px}.ep-chip-group{gap:3px}}
`;