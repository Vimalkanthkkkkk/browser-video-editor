export type field = {
    id : number  ,
    scaleX : number,
    translateX : number,
}
export type SizeKF = {
    size : number , 
    start : number , 
    end : number
}
export type ColorKF = {
    color : string , 
    start : number , 
    end : number
}
export type SnapShotKF = {
    ease : string , 
    x : number , 
    y : number ,
    time : number ,
}
export type MaskKF = {
    file : File | null ,
    x : number , 
    y : number ,
    start : number , 
    end : number
}
export type fields = {
    id : number  ,
    scaleX : number,
    translateX : number,
    duration : number
}
export type TextLayer = {
  id: string,
  text: string,
  isMulti : boolean,
  x: number,
  y: number,
  start : number ,
  end : number ,
  border : {size : number ,start : number , end : number , ColororMask :  string[] | File[] },
  shadow : {x : number , y : number , color:string},
  byletter : boolean ,
  sizeKFs: SizeKF[],
  colorKFs: ColorKF[],
  snapshots : SnapShotKF[],
  makeKFs : MaskKF[],
  font: string,
  opacity: number,
  clipDir: string,
  animateBy: string,
  bgBox: boolean,
  box : {
    boxColor: string,
    boxOpacity: number,
    radius : number ,
    align : string , 
    w : number ,
    h : number ,
    clip : string ,
    start : string ,
    end : string , 
  },
  textStart: string,
  textEnd: string,
  repeat: boolean,
}

export type ImageSnapKF = {
  time: number;
  x: number;
  y: number;
  ease?: string;
};

export type ImageLayer = {
  id: string;
  file: File;
  url: string;
  x: number;
  y: number;
  width: number;
  height: number;
  start: number;
  end: number;
  opacity: number;
  snapshots: ImageSnapKF[];
};

export type ClipEntry = {
  file      : File;
  duration  : number;
  scaleX    : number;
  translateX: number;
  hasAudio  : boolean;
};
