# Training art · #294

![English and Arabic sample rows](day-art.png)

Design preview using the names, muscles, time estimates and illustration choices
from the Full Body preset in the program renderer. These are enlarged examples for
review. The app keeps its own buttons, chevrons, typography and rest days.

## Choosing the art

Use the actual exercise entries. The program title, display language and a user's
chosen names are not equipment data. First assign matching opening lifts, then
look for unused gear elsewhere in each remaining day. A row without a match uses
the existing day figure or activity icon. A rest day stays quiet. In edit mode
keep the existing figures. The exercise library is separate.

The Training card selects a local photo using the opening exercise. Earlier logged
sessions for this day ID advance the selection. Reopening the page does not.
Changing the program, restoring history or changing the opening lift may change
the cover. There is no new stored preference. The photograph has no text and the
fade shows the current theme beneath it. Keep the dock's native scroll behavior.

## Shared library

- Equipment miniatures and editorial training covers live in img/visuals.
  Add new names to the selector, the service worker and tests together.
- Use js/data/gearart.js for equipment line drawings, js/data/acticons.js for
  activities, js/ui/glyphs.js for controls and js/data/bodymap.js for figures.
  Keep existing theme colors and Arabic mirroring. Never mirror text in a photo.
- Meal, water, salmon, mobility and sunrise are reserved artwork for review.
  No screen references them yet and they are excluded from the offline install.
  They must not stand in for a user's logged meal or measured recovery.

## Review

Check all three palettes in both modes, at 360 and 390 px, EN and AR. Try a
generated home program, reorder a day, open the day, switch profiles, then reopen
offline. A change of picture must not move controls or alter a training decision.
