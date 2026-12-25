# Workout day and meal photography

This assets-only draft follows #294. The program cover identifies the whole plan. The Training banner uses the photo for the selected workout day. The exercise library's technique images are a separate collection.

The inventory lists every built-in training day. Repeated titles such as Push and Cardio have separate photo IDs. Rest days don't consume a training-day number. The integer in a photo ID identifies the original template slot. Copy the resulting ID onto the saved day when creating a plan so changing the day title, language or order doesn't change its photo. The gallery can offer the available workout photos for any custom day. An explicit per-day choice wins over the template default. An unmatched day can use the program cover. Keep photo labels translated and allow clearing a choice.

Meal photos are generated illustrations of example dishes and belong on matching recipe or suggestion cards. A generic or logged meal keeps its macro plate unless its dish actually matches the image. Photos represent neither logged ingredients nor serving size.

The generated WebP files are for visual review. The app does not yet read the inventory. No exercise instructions, logging, service worker or coach changes are included. Before integration, test image sizing and caching on a phone, offline fallback, Arabic layout and all themes.

## Food library thumbnails

The Food library uses single-item photos keyed to the 568 built-in food IDs in the repository's foods.json. This separate inventory tracks photo availability. It is not a replacement nutrition database. Eggs, egg whites, Greek yogurt and plain yogurt are the initial entries. Raw and cooked variants must match their records. Quantities shown in a photo do not represent a serving. Custom or unmatched foods keep their neutral visual. The combined-meal files in the branch are optional examples and should not be used as food-library thumbnails.

## Athlete continuity

All selectable workout photos must depict the same male Bunyan athlete, matching the saved face, glasses, beard and hair. Compare each candidate against the original athlete reference and reject identity drift. Use a separate photo for each training day, with the exercise and equipment matched to that slot. Keep the source reference outside the repository.

## Workout photo acceptance

Full Body A, B and C are remade from wide landscape originals and exported at 1080 × 720. Use this 3:2 format for remaining workout days. Keep the head, both sides of the load and the equipment needed to identify the movement comfortably inside the final WebP. Check face, grip, pose and equipment at full size. Keep the same athlete identity with natural expressions, and use credible, naturally lit gym settings. Existing photos outside Full Body can have earlier dimensions.

For new workout photos, use slightly relaxed, straight-cut shorts that finish just below the kneecap and cover it even with a bent knee, or plain training pants. Vary shirt fit naturally, including slightly relaxed tees with regular shoulders. Keep the athlete's identity consistent and expressions appropriate to the effort.

Match individual food thumbnails to the exact entry and preparation. Use distinct photographs for strained Greek yogurt and regular plain yogurt, uncooked and cooked rice, and raw and cooked chicken breast. Leave ambiguous variants unmapped until their preparation is confirmed.

## Gym settings

Use one neutral-color export for all three palettes. Keep the natural colors of concrete, painted walls, iron, rubber and daylight. Rotate between old-school strength rooms, everyday neighborhood gyms and more modern training rooms. Scuffed floors, worn plates, neatly stored equipment, a towel or a water bottle can make a space feel lived in. Keep the lifting area clear and keep objects out of the athlete's path. Match the room and equipment to the workout.

For the remaining photos, prefer full-length training pants, long sleeves, and covered necklines. When using shorts, keep the established below-knee fit. Styling can vary with the workout while the athlete's appearance stays consistent. Compose like candid sports photography, with a gaze that follows the movement and no forced smile. Review the face and both eyes at full size for consistent gaze, natural anatomy and undistorted glasses before accepting a photo. Review the final crop again for the athlete's head and the full working load.
