/**
 * randomLib.ts
 * ============
 * Custom random number library based on:
 *   - Linear Congruential Generator (LCG)
 *   - Middle-squares method (optional)
 *
 * Based on class algorithms. Does NOT use Math.random().
 *
 * Formula (LCG):  Xn = (a * X0 + c) % m
 *   a = 1103515245
 *   c = 12345
 *   m = 32768
 */

export class RandomLib {
  private seed: number;
  private readonly a = 1103515245;
  private readonly c = 12345;
  private readonly m = 32768;

  constructor(seed?: number) {
    this.seed = seed ?? Date.now() % this.m;
  }

  /** Set the seed manually */
  setSeed(seed: number): void {
    this.seed = seed % this.m;
  }

  /**
   * Generate next pseudo-random number between 0 and 1 (normalized).
   * Xn = (a * X0 + c) % m
   * Normalized: Xn / m
   */
  next(): number {
    this.seed = (this.a * this.seed + this.c) % this.m;
    return this.seed / this.m; // Normalization: value in [0, 1)
  }

  /**
   * Generate next integer in range [min, max] (inclusive).
   * Uses linear transformation:
   *   value = slope * normalized + intercept
   * where slope = (max - min + 1) and intercept = min
   */
  nextInt(min: number, max: number): number {
    const normalized = this.next(); // value in [0, 1)
    const slope = max - min + 1;   // pendiente
    const intercept = min;          // intercepto
    return Math.floor(slope * normalized + intercept);
  }

  /**
   * Generate a list of n random numbers between 0 and 1.
   */
  generateList(n: number): number[] {
    const list: number[] = [];
    for (let i = 0; i < n; i++) {
      list.push(this.next());
    }
    return list;
  }

  /**
   * Middle-squares method (optional algorithm from class).
   * Takes a seed, squares it, extracts middle digits.
   */
  middleSquares(seed: number, digits: number = 4): number {
    const squared = seed * seed;
    const sqStr = squared.toString().padStart(digits * 2, "0");
    const start = Math.floor((sqStr.length - digits) / 2);
    const middle = sqStr.slice(start, start + digits);
    return parseInt(middle, 10);
  }
}

export const randomLib = new RandomLib(Date.now() % 32768);
