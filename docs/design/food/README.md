# Food home · design proposal

[Today](today.webp) · [Empty](empty.webp) · [Previous meal list](legacy.webp) · [Six themes](themes0.webp) · [Arabic themes](themes1.webp)

Goal — see what remains and add food to the intended meal without hunting through advice. The original example contains separate lowercase keys for breakfast and lunch. The ordinary example illustrates the same supplied portions in current slots. Never move real entries automatically.

## Interaction and state map

- Keep the date bar with previous, next and month picker. Recompute for that date. Use actual consumed and target values. At target say target reached. Above target show the positive excess and over label. Omit remaining if no valid goal. Macro bars cap visually. Day details retains exact totals and percentages. Keep localized units with isolated numeric runs.
- Add food opens existing search directly for nextMeal. One tap before and after, no initial scroll. Empty unplanned row still opens add. Logged and planned names still open details in one. A separate plus on current meals opens add in one tap instead of opening the meal then Add. Never add food just by tapping plus. Retain planned labels, per-meal plan logging and eligible Log today's plan. Keep progress plates in meal details. Reuse the existing meal icons and custom badges.
- Preserve order, numbered, custom and supplement slots. Show noncurrent dayMeals keys with entries under Earlier meal list. Compare IDs only. No deduplication or migration. Open original meal to edit, remove, add, rename or save as available. Preserve calorie totals, planned comparisons, item portions, meal macros and saved meal actions. Keep meal selection editable in Add Food.
- Reuse existing search, barcode camera or typed fallback, local results and optional online lookup, failure and retry states, Recent, Frequent, Meals, Custom, saved meals, quick text with unknown item resolution, manual values, serving size, swapping and editing. No new lookup or network requirement.
- Water plus stays one tap and uses the configured unit. Tap Water to expand the existing glass controls for exact counts and undo. This costs one extra tap for direct count selection. The segmented line is a summary. Meal plan moves to the header with targets, My foods, custom foods, saved meals, create, import, share, review, edit and log plan unchanged.
- Put existing coach notes, weekly observation and actionable suggestions below meals and water, today only and absent in Simple mode. Keep food-only weight, steps and reminder. Respect existing tab visibility and floating dock behavior. Preserve profile, chat, active session resume and safe-area padding. Do not move pressed controls as data changes. Respect reduced motion.
- Check targets at least 44 px, large text, contrast, custom long names, 360 px and RTL on real devices before release. These are 390 × 844 static studies only. No app changes.

Verified against main food.js and addfood.js, engine/meals.js and bodyneeds.js. Existing dayMeals and nextMeal returned 4/Breakfast, 4/Dinner and 6/Breakfast for empty, canonical and previous keys respectively. 405 + 590 = 995 kcal and 2,200 − 995 = 1,205 kcal.
