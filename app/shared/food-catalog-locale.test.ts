import { describe, expect, it } from "vitest";

import type { Dish } from "~/features/dish/dish.types";
import type { Recipe } from "~/features/recipe/recipe.types";

import { localizeDish, localizeRecipe } from "./food-catalog-locale";

const baseNutrition = {
  calories: 0,
  protein: 0,
  fat: 0,
  carbs: 0,
  fiber: 0,
};

describe("food catalog locale overlays", () => {
  it("keeps zh dish copy for zh-TW", () => {
    const dish = {
      id: "dish-jujube-goji-tea",
      name: "紅棗枸杞茶",
      description: "簡易養生茶飲",
      region: "台灣",
      ingredients: [],
      calculatedNutrition: baseNutrition,
      properties: ["補氣"],
      createdAt: new Date(),
      updatedAt: new Date(),
    } satisfies Dish;
    expect(localizeDish(dish, "zh-TW").name).toBe("紅棗枸杞茶");
  });

  it("overlays English dish and recipe copy for en", () => {
    const dish = {
      id: "dish-jujube-goji-tea",
      name: "紅棗枸杞茶",
      description: "簡易養生茶飲",
      region: "台灣",
      ingredients: [],
      calculatedNutrition: baseNutrition,
      properties: ["補氣"],
      createdAt: new Date(),
      updatedAt: new Date(),
    } satisfies Dish;
    expect(localizeDish(dish, "en").name).toBe("Jujube goji tea");

    const recipe = {
      id: "recipe-jujube-goji-tea",
      title: "紅棗枸杞茶作法",
      description: "5 分鐘完成",
      region: "台灣",
      dishId: "dish-jujube-goji-tea",
      dishName: "紅棗枸杞茶",
      ingredients: [],
      instructions: [{ stepNumber: 1, instruction: "紅棗、枸杞洗淨" }],
      calculatedNutrition: baseNutrition,
      properties: ["補氣"],
      createdAt: new Date(),
      updatedAt: new Date(),
    } satisfies Recipe;
    const localized = localizeRecipe(recipe, "en");
    expect(localized.title).toMatch(/jujube goji tea/i);
    expect(localized.instructions[0]?.instruction).toMatch(/Rinse/i);
  });
});
