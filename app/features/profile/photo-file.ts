import { croppedImage } from "~/core/cropped-image";

const PIXELS = 512;

// Faces are usually nearer the top of a tall picture.
export const squarePhoto = (file: Blob) =>
  croppedImage(file, { width: PIXELS, height: PIXELS, fromTop: 1 / 3 });
