declare module "vanta/dist/vanta.net.min" {
  interface VantaNetOptions {
    el: HTMLElement | string;
    THREE?: unknown;
    mouseControls?: boolean;
    touchControls?: boolean;
    gyroControls?: boolean;
    minHeight?: number;
    minWidth?: number;
    scale?: number;
    scaleMobile?: number;
    color?: number;
    backgroundColor?: number;
    points?: number;
    maxDistance?: number;
    spacing?: number;
    showDots?: boolean;
  }

  interface VantaEffectInstance {
    destroy: () => void;
  }

  export default function NET(options: VantaNetOptions): VantaEffectInstance;
}
