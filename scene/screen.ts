// The screens of the laptop and the phones, and the screenshots on them.

import {
  DataTexture,
  Mesh,
  MeshBasicMaterial,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type WebGLRenderer,
} from "three";
import { sheet } from "./shapes";

export type Screen = ReturnType<typeof createScreen>;
export type LoadPicture = ReturnType<typeof createPictureLoader>;

/** Downloads each screenshot once, and only when a screen asks for it. */
export function createPictureLoader(renderer: WebGLRenderer) {
  const loader = new TextureLoader();
  const pictures = new Map<string, Promise<Texture>>();

  const load = async (file: string) => {
    const picture = await loader.loadAsync(file);
    // Unpack it in the background and hand it to the graphics chip now, so
    // the first frame that shows it isn't late.
    await (picture.image as HTMLImageElement).decode();
    picture.colorSpace = SRGBColorSpace;
    picture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    renderer.initTexture(picture);
    return picture;
  };

  return (file: string) => {
    const picture = pictures.get(file) ?? load(file);
    pictures.set(file, picture);
    // Forget a failed download, so the next theme change tries again.
    picture.catch(() => pictures.delete(file));
    return picture;
  };
}

/** Stays black until its first screenshot arrives. */
export function createScreen(width: number, height: number, corner: number) {
  const blank = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  blank.colorSpace = SRGBColorSpace;
  blank.needsUpdate = true;
  const material = new MeshBasicMaterial({ map: blank });
  let wanted = "";

  return {
    mesh: new Mesh(sheet(width, height, corner), material),

    /** 0 is off, 1 is fully lit. */
    light(brightness: number) {
      material.color.setScalar(brightness);
    },

    /** Keeps the old picture until the new one is ready. */
    async show(file: string, load: LoadPicture) {
      wanted = file;
      const picture = await load(file);
      // The theme may have changed again while this was downloading.
      if (wanted !== file) return;
      // Fill the screen without stretching. Anything extra is cut off the
      // bottom, or equally off both sides.
      const image = picture.image as HTMLImageElement;
      const wider = image.width / image.height / (width / height);
      picture.repeat.set(Math.min(1, 1 / wider), Math.min(1, wider));
      picture.offset.set((1 - picture.repeat.x) / 2, 1 - picture.repeat.y);
      material.map = picture;
    },
  };
}
