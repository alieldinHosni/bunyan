# Notes the stylesheet's comments point to

Moved out of index.html (5.46), which every phone downloads before the first screen.

## Type

---- type: the two faces the Bunyan design is set in ---------------------------
Outfit for titles and display numbers, Manrope for everything else — the pairing
every frame in the Figma file uses. Both are SIL Open Font License (licences in
fonts/), self-hosted rather than loaded from Google so the app still has its
typography offline, which is the whole point of a PWA. Latin subset only: neither
face has Arabic glyphs.

Arabic has its own pair, chosen to match: Alexandria (geometric and bold, as Outfit
is) for titles and figures, and Readex Pro (open and even, as Manrope is) for the
rest. Both OFL, both variable, Arabic subset only (31 KB and 23 KB). They are
declared under the Latin faces' own names with an Arabic unicode-range, so each
family is one font to the stylesheet: an Arabic letter in a title is drawn in
Alexandria, a Latin one in Outfit, and no rule has to know which language it holds.

Manrope is a variable font, so one file carries every weight the design uses
(400-700). Outfit is the variable file too, declared for 700-800: 700 for titles and
figures, 800 for the splash wordmark, which is the only ExtraBold in the design.
Nothing may ask Outfit for more than 800, or the browser fakes the weight.

## Themes and roles

---- themes ---------------------------------------------------------------------
Two BUNYAN themes — Blue (the default) and Black (stored as "mono", once Monochrome,
then Sage) — each in dark and light,
chosen in App settings (Theme, and Mode). A theme is a block of the same tokens below;
nothing else in this stylesheet names a colour, so every surface, control, chart,
drawing and photo follows the one that is on. html carries data-palette (blue,
mono) and data-theme (dark, light); any element can carry them too, which is how the
theme picker draws each theme's preview inside whichever theme is on.

Roles, for anyone adding a screen: bg the page · raised a card (elevated surface) ·
surface a chip or well inside one · border, hair the edges and dividers · text, sub,
dim the three levels of type · accent the primary (fills, rings, the active tab) and
accent-deep its pressed/lower stop · onAccent type on it · accentHi accent as text ·
secondary and figure the theme's highlight · ok done · warning a caution · danger
destructive and error · gold earned · scrim the overlay · glow-rgb coloured light ·
img-tone how photos are recoloured · mac-p/c/f the macro series, validated as a set.

Blue is built from the night-blue reference the owner chose to replace
Pink with: its navy ground, its steel blue and its signal green. Both are glass on a blended ground (the cards, the dock
and the controls frost what lies behind them), saturated in their own colours.

## Colours

The owner's colour system (20 Dec, "the HEX codes are the source of truth"): three brand
themes, each dark and light, the same roles in all six. 60 % --bg, 30 % --raised (cards,
sheets, the dock), 10 % --accent (the primary action, the active tab, selection). Depth
is tonal: --tertiary inside a card, --selected and --hover for states, borders not
shadows, no gradients. Semantic colours are one set in every theme (success #16A34A,
warning #D97706, error #DC2626, information #2563EB; Blue's success is its brand green
#83E85C in dark, Red's information its brand blue #496A9F). Contrast adjustments, kept
to derived mixes of the given colours, no new shades:
- Success and warning as type on a light ground are mixed 20 % toward black (the spec
  colours give 3.3:1 and 3.2:1 on white; mixed, 4.6:1 and more). Error and information
  as type on a dark ground are mixed 25 % toward white (3.9:1 and 3.6:1 on #121212).
- Red dark's accent is Red light's accent #D9102D: white on #ED1735 is 4.4:1 (labels sit
  on the accent everywhere: buttons, the active tab, chips), on #D9102D 5.2:1. Its strong
  accent #FF6579 is the red as type.
- Secondary type in light mode is the given colour mixed 12 % toward the primary text
  (#68758A on #F5F8FD is 4.38:1 and #737373 on #F7F7F7 4.43:1; mixed, about 4.9:1).
- Hints ("tap to add …") are secondary type, not disabled type (3:1 is for disabled only).
- Blue dark's action label is its background #080F20 (6.2:1 on #6595D7; white is 3.1:1).
- Where the spec gives no tertiary surface, disabled type or input (Blue, Red), they are
  mixes of its own: tertiary = raised 55 % with border, disabled = secondary text 55 %
  with the background, input = the raised surface.

## The live figure's stage

---- the live figure's stage, per theme (js/ui/mannequin.js) -------------------------
The 3D figure is drawn by the graphics card, so its colours are read from these
tokens rather than painted by CSS; the same six selectors as above, in the same order.
- top, mid, edge: the stage, top to bottom, and lighter behind the figure (mid)
- pool, pool-k: the light on the floor under the figure, added (k > 0) or taken away
  (k < 0, on a light stage, where a pool of light would vanish)
- skin, metal, pad, steel, mark: the figure, the machine's frame, its pads, its bright
  steel, and the line on its weight stack
- rim, bounce: the edge light from behind and the light from the floor
- deep, hot: the muscles an exercise works, where they turn away and where they face
  the viewer
- shade: how dark the shadow on the floor is
- arrow, arrow-glow: the way the movement goes

## A row leaving

The row fades out while the space it occupied closes underneath it.

The 45% stop is opacity only, and it matters: it makes the row fully invisible while
the gap is still closing, so what you see is space closing rather than a ghost being
squashed. Height is a different story - a property listed only in the 100% block
interpolates across the WHOLE animation from its implicit start value, so the 45%
stop does not hold it and the collapse runs the entire duration. Measured, not
assumed; the first version of this was written believing the opposite.

Easing is --e-standard, not the --e-accel you would expect for something leaving.
Accelerate is correct for the fade but wrong for the collapse: measured, it left the
row's empty space sitting open and then slammed it shut over the last third (8px of
65 moved by 45%, 43px in the final 30%). Standard front-loads the travel and settles
into place - 55px by 45%, easing to 65.

leave() freezes the starting height in px first, because auto does not animate. Every
box property that adds vertical size has to reach zero or the row floors at its own
padding and border.
