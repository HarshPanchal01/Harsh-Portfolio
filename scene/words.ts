// The few words that are part of the 3D: the names on station walls, and the
// signs on the front of trains. They're decoration, and the page says the same
// things in HTML.

import { CanvasTexture, SRGBColorSpace } from "three";

/** The page's own font, which is ready once loadLettering() has finished */
const family = () => getComputedStyle(document.body).fontFamily;

/** If the font can't load, the words are painted in the next one in the list. */
export async function loadLettering() {
  const [font] = family().split(",");
  await document.fonts.load(`700 100px ${font}`).catch(() => {});
}

/** Something painted flat, to put on a surface */
export function painting(width: number, height: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) paint(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 16;
  return texture;
}

/** Bold capitals in the middle of a painting, made smaller if they're too long. */
export function lettering(
  c: CanvasRenderingContext2D,
  text: string,
  { size, spacing = 0, color }: { size: number; spacing?: number; color: string },
) {
  const { width, height } = c.canvas;
  const words = text.toUpperCase();
  const set = (size: number) => {
    c.font = `700 ${size}px ${family()}`;
    // Older Safari can't space letters, and looks fine without it.
    c.letterSpacing = `${spacing * size}px`;
  };
  set(size);
  set(size * Math.min(1, (width * 0.94) / c.measureText(words).width));
  c.fillStyle = color;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(words, width / 2, height * 0.53);
}
