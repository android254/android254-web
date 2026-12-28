const PIXELS = 512;
const QUALITY = 0.9;

export type ChosenPhoto = { file: Blob; preview: string };

// A small square copy of the picture, or null when the browser can't open it. Drawing it again also
// leaves out what a phone adds to it, such as where it was taken.
export async function squarePhoto(file: Blob): Promise<ChosenPhoto | null> {
  const picture = await createImageBitmap(file).catch(() => null);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!picture || !context) return null;
  canvas.width = canvas.height = PIXELS;
  // Shows through where a picture is transparent.
  context.fillStyle = "white";
  context.fillRect(0, 0, PIXELS, PIXELS);
  const side = Math.min(picture.width, picture.height);
  const left = (picture.width - side) / 2;
  // Faces are usually nearer the top of a tall picture.
  const top = (picture.height - side) / 3;
  context.drawImage(picture, left, top, side, side, 0, 0, PIXELS, PIXELS);
  const small = await new Promise<Blob | null>((done) => {
    canvas.toBlob(done, "image/jpeg", QUALITY);
  });
  return small && { file: small, preview: canvas.toDataURL("image/jpeg", QUALITY) };
}
