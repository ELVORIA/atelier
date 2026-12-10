import type { QRMatrixData } from '../types/store';

interface QRCodeSvgProps {
  matrix: QRMatrixData;
  label: string;
  sizePx?: number;
}

export function QRCodeSvg({ matrix, label, sizePx = 220 }: QRCodeSvgProps) {
  const quietZone = 3;
  const viewSize = matrix.size + quietZone * 2;
  const pathParts: string[] = [];

  for (let row = 0; row < matrix.size; row++) {
    for (let col = 0; col < matrix.size; col++) {
      if (matrix.modules[row * matrix.size + col] === 1) {
        pathParts.push(`M${col + quietZone},${row + quietZone}h1v1h-1z`);
      }
    }
  }

  return (
    <svg
      role="img"
      aria-label={label}
      width={sizePx}
      height={sizePx}
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      shapeRendering="crispEdges"
      className="bg-white border border-zinc-200 block mx-auto"
    >
      <rect width={viewSize} height={viewSize} fill="#FFFFFF" />
      <path d={pathParts.join('')} fill="#09090B" />
    </svg>
  );
}
