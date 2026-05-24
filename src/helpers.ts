import type { files } from "./new/VideoCanvas_changes";
import type { field, fields, TextLayer } from "./types";

export type prop = {
    e: React.MouseEvent<HTMLDivElement> ,
    id? : number ,
    abortRef : React.RefObject<AbortController | null>,
    obj : {scaleX : number , translateX : number} ,
    setobj :  React.Dispatch<React.SetStateAction<{id : number ,scaleX: number,translateX: number}>> | React.Dispatch<React.SetStateAction<files[]>> | React.Dispatch<React.SetStateAction<field[]>> ,
    containerRef?: React.RefObject<HTMLDivElement | null>,
    AnotherRef? : React.RefObject<HTMLDivElement | null>,
    baseWidth : number,
    maxWidth?: number,
    type? : string,
    FullpanelW : number,
    duration? : number ,
    TimeUpdate? : (type: string, id: number) => void ,
}

export type Multiprop = {
    e: React.MouseEvent<HTMLDivElement>,
    id : number,
    abortRef : React.RefObject<AbortController | null>,
    obj : field[],
    setobj :  React.Dispatch<React.SetStateAction<field[]>>,
    containerRef?: React.RefObject<HTMLDivElement | null>,
    AnotherRef? : React.RefObject<HTMLDivElement | null>,
    baseWidth : number,
    type? :string,
    FullpanelW : number,
    TimeUpdate : (type: string, id: number) => void
}

export const SingleCapsuleRight = ( { e , id , abortRef , obj , setobj  , AnotherRef , baseWidth , maxWidth , type , FullpanelW  , TimeUpdate} : prop ) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;
    const setState = setobj as React.Dispatch<React.SetStateAction<{ scaleX: number; translateX: number }>>;
    const setState2 = setobj as React.Dispatch<React.SetStateAction<fields[]>>;
    const setState3 = setobj as React.Dispatch<React.SetStateAction<field[]>>;
    const startX = e.clientX;
    const initialScale = obj.scaleX;
    const onMouseMove = (moveEvent: MouseEvent) => {
        const anotherRef = AnotherRef?.current?.scrollWidth ?? null;
        //const parent = containerRef.current?.clientWidth ?? 0;
        const deltaX = moveEvent.clientX - startX;
        const maxScale = (( FullpanelW ) - (obj.translateX) ) / baseWidth ;
        const newScale = Math.min(Math.max(0.1, initialScale + (deltaX / baseWidth)), maxScale);
        if (type === 'Img') {
            setState3(prev =>
                prev.map((img) => {
                    if (img.id === id) {
                        return { ...img, scaleX: newScale };
                    }
                    return img;
                })
            );
            return;
        }
        if(anotherRef !== null && type === 'Clip'){
            const durationCap = maxWidth ?? (anotherRef ?? FullpanelW);
            const maxScaleByDuration = (durationCap - obj.translateX) / baseWidth ;
            const newScale2 = Math.min(Math.max(0.1, initialScale + (deltaX / baseWidth)), maxScaleByDuration , 1);
            setState2(prev => {
                return prev.map(v=> {
                    if(v.id === id) return {...v , scaleX : newScale2};
                    return v;
                })
            });
        }else{
            setState(prev => ({ ...prev, scaleX: newScale }));
        }
    };
    window.addEventListener('mousemove', onMouseMove, { signal });
    window.addEventListener('mouseup', () => {
        controller.abort()
        if(TimeUpdate){
            TimeUpdate(type ?? '' , id ?? 0);
        }
    }, { signal });
};

export const SingleCapsuleLeft = ({ e , abortRef , id , obj , setobj  , AnotherRef , baseWidth , type , FullpanelW , TimeUpdate} : prop) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;
    const anotherRef = AnotherRef?.current?.scrollWidth ?? null;
    const setState = setobj as React.Dispatch<React.SetStateAction<{ scaleX: number; translateX: number }>>;
    const setState2 = setobj as React.Dispatch<React.SetStateAction<fields[]>>;
    const setState3 = setobj as React.Dispatch<React.SetStateAction<field[]>>;
    const gap = e.clientX - obj.translateX;
    const initialScale = obj.scaleX;
    const onMouseMove = (moveEvent: MouseEvent) => {
        //const parent = containerRef.current?.clientWidth ?? 0;
        const raw = moveEvent.clientX - gap;
        const maxLeft = ( FullpanelW ) - (initialScale * baseWidth);
        const clamp = Math.min(Math.max(raw, 0), maxLeft);
        if (type === 'Img') {
            setState3(prev =>
                prev.map((img) => {
                    if (img.id === id) {
                        return { ...img, translateX: clamp };
                    }
                    return img;
                })
            );
            return; 
        }
        if(anotherRef !== null && type === ''){
            setState2(prev => ({ ...prev, translateX: clamp }));
        }else{
            setState(prev => ({ ...prev, translateX: clamp }));
        }
    };
    window.addEventListener('mousemove', onMouseMove, { signal });
    window.addEventListener('mouseup', () => {
        controller.abort();
        if(TimeUpdate){
            TimeUpdate(type ?? '' , id ?? 0);
        }
    }, { signal });
};


export const MultipleCapsuleLeft = ({ e , id , abortRef , type , obj , setobj   , baseWidth , FullpanelW , TimeUpdate } : Multiprop) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;
    //const parent = containerRef.current?.clientWidth ?? 0;
    const OthersWidths = obj.reduce((sum, item) => {
        if (item.id > id) return sum + (item.scaleX*baseWidth);
        return sum;
    }, 0);
    //const anotherRef = AnotherRef?.current?.scrollWidth ?? null;
    const minScale = ( (FullpanelW ) - OthersWidths-(obj[id].translateX) ) / baseWidth;
    const startX = e.clientX;
    const initialScale = obj[id].scaleX;
    const onMouseMove = (moveEvent: MouseEvent) => {
        const deltaX = moveEvent.clientX - startX;
        const newScale = Math.min(Math.max(0.1, initialScale + (deltaX / baseWidth)) , minScale);
        setobj(prev => {
            const currentWidth = baseWidth * newScale + (obj[id].translateX);
            return prev.map(v => {
                if (v.id === id) return { ...v, scaleX: newScale };
                if (v.id > id) {
                    const elementsBetween = prev
                        .filter(b => b.id > id && b.id < v.id)
                        .reduce((sum, b) => sum + (b.scaleX * baseWidth), 0);
                    const expectedLeft = currentWidth + elementsBetween;
                    if (expectedLeft > v.translateX) {
                        return { ...v, translateX: expectedLeft };
                    }
                }
                return v;
            });
        });
    };
    window.addEventListener('mousemove', onMouseMove, { signal });
    window.addEventListener('mouseup', () => {
        controller.abort();
        if(TimeUpdate){
            TimeUpdate(type ?? '' , id ?? 0);
        }
    }, { signal });
};

export const MultipleCapsuleRight = ({ e , id , abortRef , type , obj , setobj  , baseWidth , FullpanelW , TimeUpdate} : Multiprop) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;
    //const parent = containerRef.current?.clientWidth ?? 0;
    //const anotherRef = AnotherRef?.current?.scrollWidth ?? null;
    const gap = e.clientX-obj[id].translateX;
    const OthersWidths =obj.reduce((sum, item) => {
        if (item.id > id) return ( sum + (item.scaleX*baseWidth) );
        return sum;
    }, 0);
    const ReverseOthersWidths =obj.reduce((sum, item) => {
        if (item.id < id) return sum + (item.scaleX*baseWidth);
        return sum;
    }, 0);
    const initialScale = obj[id]
    const onMouseMove = (moveEvent: MouseEvent) => {
        const clientx = moveEvent.clientX-gap;
        const Direction = initialScale.translateX < clientx ? "R" : "L";
        const balance = (FullpanelW) - (initialScale.scaleX*baseWidth + initialScale.translateX) - (OthersWidths);
        const final = Math.min(clientx , balance + ((initialScale.translateX)));
        if(Direction === "R"){
            setobj(prev => {
                return prev.map(v => {
                    if (v.id === id) return { ...v, translateX: final };
                    if (v.id > id) {
                        const elementsBetween = prev
                            .filter(b => b.id > id && b.id < v.id)
                            .reduce((sum, b) => sum + (b.scaleX * baseWidth), 0);
                        const expectedLeft = (final + (initialScale.scaleX*baseWidth) ) + elementsBetween;
                        if (expectedLeft > v.translateX) {
                            return { ...v, translateX: expectedLeft };
                        }
                    }
                    return v;
                });
            });
        }else{
            const minX = ReverseOthersWidths; 
            const clamp = Math.max(final, minX);
            setobj(prev => {
                return prev.map(v => {
                    if (v.id === id) return { ...v, translateX: clamp };
                    if (v.id < id) {
                        const elementsBetweenWidth = prev
                            .filter(b => b.id > v.id && b.id < id)
                            .reduce((sum, b) => sum + (b.scaleX * baseWidth), 0);
                        const targetTranslateX = clamp - elementsBetweenWidth - (v.scaleX * baseWidth);
                        if (targetTranslateX < v.translateX) {
                            return { ...v, translateX: targetTranslateX };
                        }
                    }
                    return v;
                });
            });
        }
    }
    window.addEventListener('mousemove', onMouseMove, { signal });
    window.addEventListener('mouseup', () => {
        controller.abort();
        if(TimeUpdate){
            TimeUpdate(type ?? '' , id ?? 0);
        }
    }, { signal });
}

export function createEmptyTextLayer(): TextLayer {
  return {
    id: crypto.randomUUID(),
    text: "Type Here...",
    isMulti: false,

    x: 0,
    y: 0,
    start : 0 ,
    end : 0 ,
    border: {
      size: 0,
      start : 0 ,
      end : 0 ,
      ColororMask: ["#1c1c1c"]
    },

    shadow: {
      x: 0,
      y: 0 , 
      color: "#1c1c1c",
    },

    byletter: false,

    sizeKFs: [ {size : 40 , start :0 , end : 0} ],
    colorKFs: [ {color : "#ffffff" , start :0 , end : 0} ],
    snapshots: [],
    makeKFs: [],

    font: "Arial",
    opacity: 1,

    clipDir: "",
    animateBy: "",

    bgBox: false,

    box: {
      boxColor: "#ff0000",
      boxOpacity: 1,
      radius: 0,
      align: "center",
      w: 0,
      h: 0,
      clip: "none",
      start: "0",
      end: "0"
    },

    textStart: "0",
    textEnd: "5",

    repeat: false
  };
}


function easeInSine(x : number) {
    return 1 - Math.cos((x * Math.PI) / 2);
}

function easeOutSine(x:number) {
    return Math.sin((x * Math.PI) / 2);
}

function easeInOutSine(x : number) {
    return -(Math.cos(Math.PI * x) - 1) / 2;
}

function easeInQuad(x:number) {
    return x * x;
}

function easeOutQuad(x:number) {
    return 1 - (1 - x) * (1 - x);
}

function easeInOutQuad(x:number) {
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function easeInCubic(x:number) {
    return x * x * x;
}

function easeOutCubic(x:number) {
    return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(x:number) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeInQuart(x:number) {
    return x * x * x * x;
}

function easeOutQuart(x:number) {
    return 1 - Math.pow(1 - x, 4);
}

function easeInOutQuart(x:number) {
    return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}

function easeInQuint(x:number) {
    return x * x * x * x * x;
}

function easeOutQuint(x:number) {
    return 1 - Math.pow(1 - x, 5);
}

function easeInOutQuint(x:number) {
    return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
}

function easeInExpo(x:number) {
    return x === 0 ? 0 : Math.pow(2, 10 * x - 10);
}

function easeOutExpo(x:number) {
    return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function easeInOutExpo(x:number) {
    return x === 0
    ? 0
    : x === 1
    ? 1
    : x < 0.5 ? Math.pow(2, 20 * x - 10) / 2
    : (2 - Math.pow(2, -20 * x + 10)) / 2;
}

function easeInCirc(x:number) {
    return 1 - Math.sqrt(1 - Math.pow(x, 2));
}

function easeOutCirc(x:number) {
    return Math.sqrt(1 - Math.pow(x - 1, 2));
}

function easeInOutCirc(x:number) {
    return x < 0.5
    ? (1 - Math.sqrt(1 - Math.pow(2 * x, 2))) / 2
    : (Math.sqrt(1 - Math.pow(-2 * x + 2, 2)) + 1) / 2;
}

function easeInBack(x:number) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return c3 * x * x * x - c1 * x * x;
}

function easeOutBack(x:number) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeInOutBack(x:number) {
    const c1 = 1.70158;
    const c2 = c1 * 1.525;
    return x < 0.5
       ? (Math.pow(2 * x, 2) * ((c2 + 1) * 2 * x - c2)) / 2
       : (Math.pow(2 * x - 2, 2) * ((c2 + 1) * (x * 2 - 2) + c2) + 2) / 2;
}

function easeInElastic(x:number) {
    const c4 = (2 * Math.PI) / 3;
    return x === 0
        ? 0
        : x === 1
        ? 1
        : -Math.pow(2, 10 * x - 10) * Math.sin((x * 10 - 10.75) * c4);
}

function easeOutElastic(x:number) {
    const c4 = (2 * Math.PI) / 3;
    return x === 0
    ? 0
    : x === 1
    ? 1
    : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * c4) + 1;
}

function easeInOutElastic(x:number) {
    const c5 = (2 * Math.PI) / 4.5;
    return x === 0
    ? 0
    : x === 1
    ? 1
    : x < 0.5
    ? -(Math.pow(2, 20 * x - 10) * Math.sin((20 * x - 11.125) * c5)) / 2
    : (Math.pow(2, -20 * x + 10) * Math.sin((20 * x - 11.125) * c5)) / 2 + 1;
}

function easeInBounce(x:number) {
    return 1 - easeOutBounce(1 - x);
}

function easeOutBounce(x:number) {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (x < 1 / d1) {
    return n1 * x * x;
    } else if (x < 2 / d1) {
        return n1 * (x -= 1.5 / d1) * x + 0.75;
    } else if (x < 2.5 / d1) {
        return n1 * (x -= 2.25 / d1) * x + 0.9375;
    } else {
        return n1 * (x -= 2.625 / d1) * x + 0.984375;
    }
}

function easeInOutBounce(x:number) {
    return x < 0.5
    ? (1 - easeOutBounce(1 - 2 * x)) / 2
    : (1 + easeOutBounce(2 * x - 1)) / 2;
}

export const easingFunctions: Record<string, (x: number) => number> = {
    "easeInSine": easeInSine,
    "easeOutSine": easeOutSine,
    "easeInOutSine": easeInOutSine,
    "easeInQuad": easeInQuad,
    "easeOutQuad": easeOutQuad,
    "easeInOutQuad": easeInOutQuad,
    "easeInCubic": easeInCubic,
    "easeOutCubic": easeOutCubic,
    "easeInOutCubic": easeInOutCubic,
    "easeInQuart": easeInQuart,
    "easeOutQuart": easeOutQuart,
    "easeInOutQuart": easeInOutQuart,
    "easeInQuint": easeInQuint,
    "easeOutQuint": easeOutQuint,
    "easeInOutQuint": easeInOutQuint,
    "easeInExpo": easeInExpo,
    "easeOutExpo": easeOutExpo,
    "easeInOutExpo": easeInOutExpo,
    "easeInCirc": easeInCirc,
    "easeOutCirc": easeOutCirc,
    "easeInOutCirc": easeInOutCirc,
    "easeInBack": easeInBack,
    "easeOutBack": easeOutBack,
    "easeInOutBack": easeInOutBack,
    "easeInElastic": easeInElastic,
    "easeOutElastic": easeOutElastic,
    "easeInOutElastic": easeInOutElastic,
    "easeInBounce": easeInBounce,
    "easeOutBounce": easeOutBounce,
    "easeInOutBounce": easeInOutBounce,
    "linear": (x) => x,
};