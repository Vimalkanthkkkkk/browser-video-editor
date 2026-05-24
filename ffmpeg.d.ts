declare module '@ffmpeg/ffmpeg' {
  export class FFmpeg {
    constructor();
    load(config?: {
      coreURL?: string;
      wasmURL?: string;
      workerURL?: string;
    }): Promise<void>;
    writeFile(path: string, data: Uint8Array | string): Promise<void>;
    readFile(path: string): Promise<Uint8Array>;
    exec(args: string[]): Promise<void>;
    on(event: 'log', callback: (data: { message: string }) => void): void;
    on(event: 'progress', callback: (data: { progress: number; time?: number }) => void): void;
    terminate(): Promise<void>;
  }
}

declare module '@ffmpeg/util' {
  export function fetchFile(
    file: string | File | Blob | URL
  ): Promise<Uint8Array>;
  
  export function toBlobURL(
    url: string,
    mimeType: string
  ): Promise<string>;
}
