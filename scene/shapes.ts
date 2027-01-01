import {
  BoxGeometry,
  BufferGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Mesh,
  Shape,
  ShapeGeometry,
  Vector2,
  type Material,
} from "three";

export function solid(shape: BufferGeometry, material: Material, shadow = true) {
  const mesh = new Mesh(shape, material);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  return mesh;
}

function roundedOutline(width: number, length: number, corner: number) {
  const a = width / 2;
  const b = length / 2;
  const r = Math.min(corner, a, b);
  const quarter = Math.PI / 2;
  const outline = new Shape();
  outline.moveTo(-a + r, -b);
  outline.absarc(a - r, -b + r, r, -quarter, 0, false);
  outline.absarc(a - r, b - r, r, 0, quarter, false);
  outline.absarc(-a + r, b - r, r, quarter, 2 * quarter, false);
  outline.absarc(-a + r, -b + r, r, 2 * quarter, 3 * quarter, false);
  return outline;
}

/** A plate with rounded corners, lying flat. */
export function slab(
  width: number,
  length: number,
  thickness: number,
  corner: number,
  bevel: number,
  smoothness = 10,
) {
  const outline = roundedOutline(width - bevel * 2, length - bevel * 2, corner);
  const shape = new ExtrudeGeometry(outline, {
    depth: Math.max(0.001, thickness - bevel * 2),
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: smoothness,
  });
  shape.translate(0, 0, bevel);
  shape.rotateX(-Math.PI / 2);
  return shape;
}

/** A flat sheet with rounded corners, standing up, that a picture fits exactly. */
export function sheet(width: number, height: number, corner: number) {
  const shape = new ShapeGeometry(roundedOutline(width, height, corner), 12);
  const { position, uv } = shape.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / width + 0.5, position.getY(i) / height + 0.5);
  }
  return shape;
}

export type Box = [
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number,
];

/** Many boxes joined into one shape, which is much quicker to draw. */
export function boxes(list: Box[]) {
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  for (const [width, height, depth, x, y, z] of list) {
    const box = new BoxGeometry(width, height, depth).translate(x, y, z);
    const first = position.length / 3;
    position.push(...box.attributes.position.array);
    normal.push(...box.attributes.normal.array);
    for (const i of box.index!.array) index.push(first + i);
  }
  const joined = new BufferGeometry();
  joined.setAttribute("position", new Float32BufferAttribute(position, 3));
  joined.setAttribute("normal", new Float32BufferAttribute(normal, 3));
  joined.setIndex(index);
  return joined;
}

/** An outline of [radius, height] points, spun into a round shape. */
export function spun(outline: [number, number][]) {
  return new LatheGeometry(
    outline.map(([radius, height]) => new Vector2(radius, height)),
    48,
  );
}
