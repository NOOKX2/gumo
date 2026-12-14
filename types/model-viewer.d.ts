import type { DetailedHTMLProps, HTMLAttributes, Ref } from "react";

type ModelViewerAttributes = {
  ref?: Ref<HTMLElement>;
  src?: string;
  alt?: string;
  loading?: "auto" | "lazy" | "eager";
  reveal?: "auto" | "manual";
  "camera-controls"?: boolean | "";
  "auto-rotate"?: boolean | "";
  "auto-rotate-delay"?: string;
  "rotation-per-second"?: string;
  "disable-zoom"?: boolean | "";
  "disable-pan"?: boolean | "";
  "interaction-prompt"?: "auto" | "none";
  "touch-action"?: string;
  "camera-orbit"?: string;
  "min-polar-angle"?: string;
  "max-polar-angle"?: string;
  "field-of-view"?: string;
  "environment-image"?: string;
  "tone-mapping"?: string;
  exposure?: string;
  "shadow-intensity"?: string;
  "shadow-softness"?: string;
};

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> &
        ModelViewerAttributes;
    }
  }
}
