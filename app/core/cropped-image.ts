const QUALITY = 0.9;

export type CroppedImage = { file: Blob; preview: string };

type Crop = {
  width: number;
  height: number;
  // How much of what's cut from a tall picture comes off the top, from 0 to 1.
  fromTop: number;
};

// A copy of the picture in one size, or null when the browser can't open it. Drawing it again also
// leaves out what a phone adds to it, such as where it was taken.
export async function croppedImage(
  file: Blob,
  { width, height, fromTop }: Crop,
): Promise<CroppedImage | null> {
  const picture = await createImageBitmap(file).catch(() => null);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!picture || !context) return null;
  canvas.width = width;
  canvas.height = height;
  // Shows through where a picture is transparent.
  context.fillStyle = "white";
  context.fillRect(0, 0, width, height);
  const scale = Math.min(picture.width / width, picture.height / height);
  const [fromWidth, fromHeight] = [width * scale, height * scale];
  const left = (picture.width - fromWidth) / 2;
  const top = (picture.height - fromHeight) * fromTop;
  context.drawImage(picture, left, top, fromWidth, fromHeight, 0, 0, width, height);
  const cropped = await new Promise<Blob | null>((done) => {
    canvas.toBlob(done, "image/jpeg", QUALITY);
  });
  return cropped && { file: cropped, preview: canvas.toDataURL("image/jpeg", QUALITY) };
}
