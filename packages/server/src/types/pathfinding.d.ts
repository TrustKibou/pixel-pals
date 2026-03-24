declare module 'pathfinding' {
  export class Grid {
    constructor(width: number, height: number, matrix?: number[][]);
    clone(): Grid;
    isWalkableAt(x: number, y: number): boolean;
    setWalkableAt(x: number, y: number, walkable: boolean): void;
  }

  export interface FinderOptions {
    allowDiagonal?: boolean;
    dontCrossCorners?: boolean;
    heuristic?: (dx: number, dy: number) => number;
    weight?: number;
  }

  export class AStarFinder {
    constructor(opts?: FinderOptions);
    findPath(startX: number, startY: number, endX: number, endY: number, grid: Grid): number[][];
  }
}
