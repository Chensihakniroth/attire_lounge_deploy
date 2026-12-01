# Storefront + Admin layout draft

Two static HTML files, self contained, no build step. Open them directly in a browser.
`*-light.html` is the same file with the dark theme block neutralised, so light mode can be
reviewed on a dark-mode machine.

| File | What it is |
|---|---|
| `storefront.html` | Storefront home page, 9 sections, responsive at 500 / 768 / 1024 / 1440 |
| `admin.html` | Admin shell with two screens: Dashboard and Products (tabs switch, no reload) |

Images are labelled placeholder slots. Every slot is a real block with the correct
dimensions, so swapping in photography changes nothing else.

---

## Design direction

Ralph Lauren's storefront is the reference for discipline, not for palette. What was taken:

- near-monochrome base, photography carries all the colour
- hairline rules instead of cards and shadows
- wide tracked small caps for navigation and metadata
- an editorial serif reserved for headlines and quotes
- generous section rhythm, one message per section

What was kept from Attire Lounge: navy `#0d3542`, bronze `#8b6b4d`, cream, Playfair Display
and Inter. The result is the existing brand with RL's restraint applied on top.

Dials used: storefront variance 7 / motion 4 / density 3. Admin variance 3 / motion 2 / density 7.

---

## Tokens

```
--ink      #12110f   near-black text
--paper    #fcfbf9   page surface
--bone     #ece8e1   alternating section
--line     #ddd7cd   hairline
--muted    #726c64   secondary text
--navy     #0d3542   brand, utility bar, quote band
--bronze   #8b6b4d   single accent, used sparingly
```

Admin uses the same navy with a neutral grey working surface (`#f6f5f2`), so records read
calmly next to the brand chrome. Radius: 0 on the storefront (all sharp), 10px on the admin.

Type: Playfair Display 400 for display, Inter 300/400/500 for everything else.
48px section padding on phones, up to 84px on desktop.

---

## Storefront structure

1. Utility bar: alterations note, find the house, sign in
2. Nav: 5 links, centred wordmark, 3 icons. Single line at 1024px
3. Hero: bottom left copy, one primary CTA plus one text link
4. Two editorial tiles, matched image height, different widths (7/5 columns)
5. Services: 5/7 split, image column stretches to the copy column, three hairline rows
6. New arrivals: bento of four, one tall feature, two small, one wide
7. Quote band on navy, three lines max
8. Newsletter: label above input, helper text below
9. Footer: five columns plus legal row

No eyebrows anywhere. No section numbers. No scroll cues. Zero em-dashes.

---

## Admin structure

The current shell has 21 flat nav items in one list. This draft groups them into six:

| Group | Items |
|---|---|
| Today | Dashboard, Daily report |
| Sell | Orders, Point of sale, Sales history, Promocodes |
| Catalogue | Products, Collections, Inventory, Shoe manager, Drink manager |
| Clients | Clients, Appointments, Alterations, Newsletter, Gifts |
| Storefront | Nile sync, SEO manager |
| System | Users, Audit log, Your profile |

Four icon duplicates were removed (`Package` on POS Products and Inventory, `History` on
Sales History and Audit Log, `ShoppingBag` on Product and Order Manager, `Users` on Customer
Profiles and User Manager). Every item now has a distinct Lucide glyph.

Other changes from the current build:

- sidebar is persistent on desktop instead of hidden behind a toggle
- `Exit` becomes `Sign out`, and sits under the user rather than as a lone red button
- header drops to 62px and carries breadcrumb, search, outlet, assistant, alerts
- KPI cards are label, value and delta only. No progress bars, no sparkline inside the card
- every table is wrapped in a horizontal scroll container, and two columns drop below 760px
  rather than forcing a sideways scroll

Mapping to the repo: `resources/js/components/pages/admin/AdminLayout.jsx`, nav array at
roughly line 171. Storefront maps to `components/pages/HomePage.tsx` plus
`layouts/Navigation.jsx` and `layouts/Footer.jsx`.

---

## Image slots to fill

Storefront, top to bottom:

| Slot | Where | Suggested crop |
|---|---|---|
| Campaign image | Hero | 21:9 landscape, dark, subject left third |
| Editorial image | The collection tile | 7 columns wide, 475px tall |
| Atelier image | The craft tile | 5 columns wide, 475px tall |
| Atelier image | At your service | 5 columns, stretches to match the copy column |
| Feature image | Kampot Wool Blazer | 6 columns, spans two rows |
| Product image x2 | Field Coat, Roll Neck | 3 columns each, 300px tall |
| Product image | Detail image, trouser | 6 columns, 300px tall |

Admin: product thumbnails at 34x34 in the Products table.

---

## Two things to decide before this ships

1. **Theme.** `app.blade.php` forces `class="dark"` and a `#000000` body. The storefront draft
   is light first, with dark tokens ready. Pick one and lock it at the page root.
2. **Fonts.** The drafts load Playfair Display and Inter from Google Fonts for convenience.
   Self host them, and consider a licensed grotesque (Founders Grotesk, Sohne) in place of
   Inter. That single swap gets most of the way to the RL voice.

---

## Status on `feat/storefront-admin-redesign`

Both decisions above are settled in the build:

- **Theme.** `.dark` now carries the storefront's paper ramp (`#faf8f3` ground, `#0d3542` ink),
  so the `class="dark"` root renders the light storefront. The admin redeclares its own ramp
  inside `.admin-theme` and is unaffected.
- **Fonts.** Inter and Playfair Display are self hosted from `public/fonts` (three variable
  woff2 files, preloaded). No request to `fonts.googleapis.com`. The Khmer and Open Sans
  families were loaded but never applied by any component, so they were dropped.

What landed from the draft:

| Draft | Shipped |
|---|---|
| Utility bar | Navy strip on the home page, slides away on scroll via `transform` |
| Nav: wordmark centred, single line | Same bar, but every destination lives in the drawer only (no duplicated list) |
| Hero: copy bottom left, one CTA + text link | Video kept as the campaign asset, same composition |
| Two editorial tiles | `CollectionsSection`, 7/5 at equal height |
| Services 5/7 with hairline rows | Same, icons removed so the rows read as text |
| Manifesto band on navy | `HouseStatement`, one house line, no invented attribution |
| Newsletter | Labels above inputs, helper text, bordered subscribe |
| Footer | Mark plus Shop and Visit columns, hairline legal row |

Deliberate deviations: the "New arrivals" product bento is not on the home page yet (the
collections page owns the catalogue); the section rail stays, restyled for the light theme;
runway and journal keep their real photography instead of placeholder slots.

Still open: a licensed grotesque to replace Inter, and a home-page product bento once the
catalogue has stock worth showing.