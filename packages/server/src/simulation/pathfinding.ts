import PF from 'pathfinding';
import type { Position } from '@pixel-pals/shared';

export class PathfindingGrid {
  private baseGrid: PF.Grid;
  private finder: PF.AStarFinder;

  constructor(width: number, height: number, walkableMatrix: number[][]) {
    // PF.Grid expects 0 = walkable, 1 = blocked
    this.baseGrid = new PF.Grid(width, height, walkableMatrix);
    this.finder = new PF.AStarFinder({
      allowDiagonal: false,
    } as PF.FinderOptions);
  }

  /**
   * Find a path between two tile positions.
   * Returns array of {x, y} positions (excluding the start position).
   */
  findPath(from: Position, to: Position): Position[] {
    // Clone grid because PF mutates it during search
    const grid = this.baseGrid.clone();

    const rawPath = this.finder.findPath(from.x, from.y, to.x, to.y, grid);

    // Skip the first position (current position) and convert to Position[]
    return rawPath.slice(1).map(([x, y]) => ({ x, y }));
  }

  /**
   * Check if a tile is walkable.
   */
  isWalkable(x: number, y: number): boolean {
    return this.baseGrid.isWalkableAt(x, y);
  }
}
