import {foodById, nutrients} from "./foods.mjs";

export function validMeal(input) {
  if (!Array.isArray(input)) return [];
  return input.filter(row => row && Object.hasOwn(foodById, row.id) && Number.isFinite(row.grams)
    && row.grams >= 1 && row.grams <= 2000).slice(0,40).map(({id,grams}) => ({id,grams}));
}

export function nutrition(meal) {
  const rows = validMeal(meal);
  return Object.fromEntries(nutrients.map(([key]) => {
    let known = 0;
    let missing = 0;
    const sources = [];
    for (const row of rows) {
      const value = foodById[row.id].per100g[key];
      if (value === null) missing++;
      else {
        const amount = value * row.grams / 100;
        known += amount;
        if (amount > 0) sources.push({id: row.id, amount});
      }
    }
    return [key, {known, missing, sources:sources.sort((a,b) => b.amount-a.amount),
      value: rows.length > 0 && missing === rows.length ? null : known}];
  }));
}

export function compareMeals(a, b) {
  const before = nutrition(a);
  const after = nutrition(b);
  return Object.fromEntries(nutrients.map(([key]) => [
    key, {a: before[key], b: after[key], diff: before[key].missing || after[key].missing ? null : after[key].value - before[key].value}
  ]));
}

export const fmt = (value, digits = 2) => value === null ? "—" : new Intl.NumberFormat("zh-CN", {maximumFractionDigits:digits}).format(value);
