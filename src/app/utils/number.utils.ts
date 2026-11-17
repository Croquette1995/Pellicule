// src/app/shared/utils/number.utils.ts
export class NumberUtils {
  /**
   * Arrondit un nombre à 2 décimales.
   * @param value Le nombre à arrondir
   * @returns Le nombre arrondi
   */
  static roundToTwoDecimals(value: number): number {
    return Math.round(value * 100) / 100;
  }

  /**
   * Arrondit un nombre à 2 décimales et retourne une chaîne formatée.
   * @param value Le nombre à arrondir
   * @returns Le nombre arrondi sous forme de chaîne
   */
  static roundToTwoDecimalsAsString(value: number): string {
    return value.toFixed(2);
  }
}
