import type { Dish } from "~/features/dish/dish.types";
import type { Recipe } from "~/features/recipe/recipe.types";
import type { Vendor } from "~/features/vendor/vendor.types";

type LocaleCode = string;

function isEnglish(locale: LocaleCode): boolean {
  return locale.toLowerCase().startsWith("en");
}

const DISH_EN: Record<
  string,
  Pick<Dish, "name" | "description" | "properties" | "ingredients" | "region">
> = {
  "dish-jujube-goji-tea": {
    name: "Jujube goji tea",
    description: "Simple wellness tea",
    region: "Taiwan",
    properties: [
      "qi tonifying",
      "blood nourishing",
      "brightens eyes",
      "liver support",
    ],
    ingredients: [
      {
        ingredientId: "ingredient-jujube",
        ingredientName: "Jujube",
        amount: 10,
        unit: "g",
      },
      {
        ingredientId: "ingredient-goji",
        ingredientName: "Goji berry",
        amount: 5,
        unit: "g",
      },
    ],
  },
  "dish-ginger-tea": {
    name: "Ginger tea",
    description: "Warming hot drink",
    region: "Taiwan",
    properties: ["warming"],
    ingredients: [
      {
        ingredientId: "ingredient-ginger",
        ingredientName: "Ginger",
        amount: 15,
        unit: "g",
      },
    ],
  },
  "dish-three-cup-chicken": {
    name: "Three-cup chicken",
    description: "Demo dish for recipe cost binding",
    region: "Taiwan",
    properties: ["protein", "aromatic"],
    ingredients: [
      {
        ingredientId: "ingredient-chicken",
        ingredientName: "Chicken",
        amount: 400,
        unit: "g",
      },
      {
        ingredientId: "ingredient-basil",
        ingredientName: "Basil",
        amount: 20,
        unit: "g",
      },
      {
        ingredientId: "ingredient-soy",
        ingredientName: "Soy sauce",
        amount: 30,
        unit: "ml",
      },
      {
        ingredientId: "ingredient-sesame-oil",
        ingredientName: "Sesame oil",
        amount: 20,
        unit: "ml",
      },
      {
        ingredientId: "ingredient-rice-wine",
        ingredientName: "Rice wine",
        amount: 30,
        unit: "ml",
      },
    ],
  },
};

function englishDishIngredients(dishId: string) {
  const entries = Object.entries(DISH_EN);
  const match = entries.find(([id]) => id === dishId);
  return match?.[1].ingredients ?? [];
}

const RECIPE_EN: Record<
  string,
  Pick<
    Recipe,
    | "title"
    | "description"
    | "region"
    | "instructions"
    | "properties"
    | "difficulty"
    | "ingredients"
    | "dishName"
  >
> = {
  "recipe-jujube-goji-tea": {
    title: "How to make jujube goji tea",
    description: "Ready in about 5 minutes",
    region: "Taiwan",
    dishName: "Jujube goji tea",
    difficulty: "Easy",
    properties: [
      "qi tonifying",
      "blood nourishing",
      "brightens eyes",
      "liver support",
    ],
    ingredients: englishDishIngredients("dish-jujube-goji-tea"),
    instructions: [
      {
        stepNumber: 1,
        instruction: "Rinse the jujube and goji berries",
        duration: 1,
      },
      {
        stepNumber: 2,
        instruction: "Steep in boiling water for 3 minutes",
        duration: 3,
        technique: "steep",
      },
    ],
  },
  "recipe-ginger-tea": {
    title: "How to make ginger tea",
    description: "Slice and simmer",
    region: "Taiwan",
    dishName: "Ginger tea",
    difficulty: "Easy",
    properties: ["warming"],
    ingredients: englishDishIngredients("dish-ginger-tea"),
    instructions: [
      { stepNumber: 1, instruction: "Slice the ginger", duration: 2 },
      {
        stepNumber: 2,
        instruction: "Simmer in water for 5 minutes",
        duration: 5,
        technique: "simmer",
      },
    ],
  },
  "recipe-three-cup-chicken": {
    title: "Three-cup chicken method",
    description: "Soy, sesame oil, and rice wine",
    region: "Taiwan",
    dishName: "Three-cup chicken",
    difficulty: "Medium",
    properties: ["protein", "aromatic"],
    ingredients: englishDishIngredients("dish-three-cup-chicken"),
    instructions: [
      { stepNumber: 1, instruction: "Brown the chicken", duration: 8 },
      {
        stepNumber: 2,
        instruction: "Add soy, sesame oil, and rice wine; reduce",
        duration: 12,
        technique: "braise",
      },
      { stepNumber: 3, instruction: "Finish with basil", duration: 2 },
    ],
  },
};

const VENDOR_EN: Record<
  string,
  Pick<Vendor, "name" | "description" | "region">
> = {
  "vendor-wellness-demo": {
    name: "Demo wellness shop",
    description: "Seed vendor for the food catalog demo",
    region: "Taiwan",
  },
  "vendor-traditional-market": {
    name: "Traditional market",
    description: "Everyday grocery channel",
    region: "Taiwan",
  },
};

export function localizeDish(dish: Dish, locale: LocaleCode): Dish {
  if (!isEnglish(locale)) return dish;
  const overlay = DISH_EN[dish.id];
  if (!overlay) return dish;
  return { ...dish, ...overlay };
}

export function localizeRecipe(recipe: Recipe, locale: LocaleCode): Recipe {
  if (!isEnglish(locale)) return recipe;
  const overlay = RECIPE_EN[recipe.id];
  if (!overlay) return recipe;
  return { ...recipe, ...overlay };
}

export function localizeVendor(vendor: Vendor, locale: LocaleCode): Vendor {
  if (!isEnglish(locale)) return vendor;
  const overlay = VENDOR_EN[vendor.id];
  if (!overlay) return vendor;
  return { ...vendor, ...overlay };
}
