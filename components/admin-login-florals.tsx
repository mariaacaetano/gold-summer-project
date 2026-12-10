import type { CSSProperties } from "react";

// Positions follow the panel dimensions, without repeating a rectangular tile.
const flowers = [
  [0, 3, 49, -22], [48, 0, 38, 25], [94, 10, 53, -16],
  [31, 14, 22, 12], [63, 20, 16, -38], [2, 28, 34, 48],
  [39, 30, 46, -8], [86, 35, 32, 28], [15, 47, 20, -24],
  [101, 52, 51, -44], [60, 51, 18, 15], [33, 62, 27, 36],
  [0, 70, 53, 12], [76, 70, 43, -18], [51, 80, 19, 42],
  [17, 91, 31, -32], [96, 93, 46, 18], [51, 103, 53, -12],
] as const;

export function AdminLoginFlorals() {
  return <div className="admin-login-florals" aria-hidden="true">
    {flowers.map(([x, y, size, rotation], index) => <i key={index} style={{
      "--flower-x": `${x}%`, "--flower-y": `${y}%`,
      "--flower-size": `${size}%`, "--flower-rotation": `${rotation}deg`,
    } as CSSProperties} />)}
  </div>;
}
