// Input: normalized nutrient values per 100 g + food weight in grams
// Output: actual nutrient intake for the entered food amount

type NutrientPer100g = {
  nutrientKey: string
  amount: number
  unit: string
}

export function calculateFoodIntake(
  nutrients: NutrientPer100g[],
  foodWeightGrams: number
) {
  return nutrients.map((item) => ({
    nutrientKey: item.nutrientKey,
    // USDA computes some values "by difference" (e.g. carbohydrate), which can
    // be slightly negative because of measurement error. Never report < 0.
    amount: Math.max(0, item.amount * foodWeightGrams / 100),
    unit: item.unit
  }))
}