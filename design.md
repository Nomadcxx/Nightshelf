# Design: Nightshelf

Read this before changing colour, type, shape or motion. Colours are defined in
`utils/themes.js`, controls in `assets/controls.css`, motion in `assets/motion.css`.

## The idea

**The wave is the edge.** The book you are listening to fills the top of the screen
in the colours of its own cover. Below it is a darker deck holding the controls. The
line between them is the progress bar: a wave as far as you have listened, straight
from there on. It travels while playing. Home, the player and the book page all use it.

The app is for a phone held in one hand in the dark, so the things you press sit at
the bottom, are large, and are few.

## Colour

Material 3 colour roles, as `--md-<role>` variables holding sRGB channels, used
through Tailwind (`bg-surface-container`, `text-on-primary/80`).

Two themes, both dark:

| Theme | Canvas | Accent |
|---|---|---|
| Night | `#212337` | lilac |
| Black | `#000000` | lilac |

- `materialRoles()` builds each theme in OKLCH from a few key colours. It ships as sRGB
  because `minSdkVersion` 24 includes WebViews without OKLCH.
- Black's canvas is exactly `#000000`. Any other value lights the pixels.
- Terminal, Graphite and Ember were removed. `migrateTheme()` moves their users to Night.

**One palette per screen.** A screen about one book (Home with a book open, the player, the
book page) is painted from its cover. Every other screen keeps the theme.

The navigation bar, the mini player, sheets and the system bars take the palette of the
screen they are on, never that of the book playing. In a list, the open book's row and the
mini player are told apart by artwork and the accent, not by a colour of their own. The bar is a quiet `surface-container`,
with a `secondary-container` pill and the accent on the icon and label only; filled accent
is kept for the thing you came to press.

`utils/coverColors.js` reads two key colours from the cover; `utils/coverScheme.js`
turns them into a field and a deck scheme. Hue and chroma come from the cover, lightness
is ours, which is what keeps text readable on any cover. A component joins in with
`mixins/coverColors.js` and binds `fieldVars` or `deckVars` as a style.

**A book with no artwork** gets a drawn cover (`utils/placeholderCover.js`): its title on a
colour picked from the title, the wave, and the author on the darker half. Screens take
their colours from it as from any cover. A cover that fails to load is retried as the
original file, then replaced the same way (`utils/coverFallback.js`).

**System bars** are painted by the `AbsSystemBars` plugin. Android 15 and later ignore the
usual calls.

### Contrast

`tests/themes.test.js` and `tests/coverScheme.test.js` hold text to 4.5:1 and control
outlines to 3:1, for the themes and for a spread of awkward cover colours.

## Logo

A moon setting behind the wave: the same picture as the player. The wordmark is Figtree with
a lilac moon for the dot on the i (`<app-wordmark>`). `scripts/generate-logo.py` draws every
icon, the splash and the store graphics; change the shape there and nowhere else.

## Type

Figtree, variable, bundled. Body 16px, secondary 15px, nothing under 13px except inside
the e-book reader. `.ns-title` is the heavy screen and book title, `.ns-section-title`
the heading over a group. Sentence case; no wide-tracked capitals, no monospace.

## Shape and controls

- Related buttons stand together: outer corners round, inner corners 12px. Used for the
  playback deck, segmented choices and the book page actions.
- Play is the largest target on any screen that has one.
- Rows in a list of settings or files: `.ns-row` inside `.ns-group`.
- Targets are at least 44px, 48px for icons.
- Anything short that covers the screen is a titled bottom sheet: `<modals-modal sheet>`.
- Icons are Material Symbols drawn as SVG paths. Add a name in `scripts/generate-icons.js`
  and run it; `tests/icons.test.js` fails on a name that is missing.
- Surfaces are solid. No blur: it cost frames on every scroll.
- Corners are 4, 8, 12, 16, 20, 28, 32 or 48px, or fully round. Library covers are 20.
- Labels are in sentence case. Cover titles get two lines and drop a trailing "(Unabridged)".

## Navigation

Bottom bar: Home, Library, Search, Downloads, More. Library has its own row for books,
categories, series, authors, collections and playlists.

Categories are a fixed list (`utils/categories.js`), not the library's genre labels, which
are free text and rarely agree. Rules place each book by its genres and tags, then its own
words, then its author's other books; the rest are shown under Unsorted. All of it happens on
the phone, with the library as it is: never ask people to tidy their server first. Phones held sideways put the cover on the
left and the controls on the right.

## Motion

Durations, easings and the reduced-motion rules are in `assets/motion.css`. Animate
transform and opacity only. The wave writes its path straight to the DOM at about 30
frames a second, and stops when paused or when motion is reduced.

## Do not reintroduce

- Hex colours or palette classes (`text-gray-400`) in components. Scrims over artwork
  may be black.
- `var()` inside SVG presentation attributes other than `fill` and `stroke`.
- Card instances that outlive their place on screen. `LazyBookshelf` destroys them.

E-book pages (`components/readers/`) are outside this system on purpose. They look like
paper and have their own light and dark themes.
