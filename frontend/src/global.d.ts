export {};

declare global {
  interface Window {
    umami?: {
      track: (name: string, data?: Record<string, string>) => unknown;
    };
    __portfolioShaderReady?: boolean;
    __portfolioReady?: boolean;
    __portfolioCursorReady?: boolean;
  }
}
