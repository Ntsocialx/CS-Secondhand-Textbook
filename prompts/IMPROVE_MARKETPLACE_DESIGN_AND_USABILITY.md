# Improve marketplace design and usability

## Goal

Make the student marketplace (`client/`) readable, distinctive, and fully usable on a phone,
and fix the functional gaps listed below. Skill: `frontend-design`.

Frontend only. No new dependencies, API routes, database changes, or scope additions. The
admin app is not part of this change.

## Problems found in the current code

Functionality:

1. No navigation below the `lg` breakpoint. Phone users cannot reach Browse, Sell, or My
   Listings from the header.
2. No sign-out control anywhere in the student app, a risk on shared campus computers.
3. The Exchanges page is not linked from the main navigation, so owners can miss requests.
4. Browse sends a request on every keystroke and never cancels old ones, so a slow earlier
   response can overwrite newer results. Changing a filter shows no loading state, and a
   failed request leaves old results on screen under the error.
5. Browse filters are not in the URL: they are lost on Back or refresh and cannot be shared.
6. `/profile` and `/exchange` are missing from `proxy.ts`. Signed out, Profile stays on
   "Loading profile..." forever.
7. The campus list in Browse and Sell offers UCT, Wits, Stellenbosch, and UP, although only
   TUT students can register.
8. "Mark as sold" is immediate, cannot be undone, and declines pending exchange requests,
   with no confirmation.
9. The header bell and chevron, and every footer link, look interactive but do nothing.
10. Profile reports success with a browser `alert()`.

Design:

1. Most supporting text is 8 to 11px, including form labels, inputs, and safety advice.
2. `body` is set to Arial, so the loaded Geist font is never used.
3. Every surface is the same white rounded card with the same shadow and tiny caps label.
4. Colours are repeated as raw hex values, and the listing card is written twice.
5. Browse filter controls are almost unstyled. "Report a problem" is as prominent as
   "Contact Seller".

## Design direction

Students look for books by course code, so the course code becomes the visual identity.

- **Signature element:** each listing has a book-spine band on its left edge carrying the
  course code in large condensed type, like a library shelf mark. It replaces the grey "No
  book photo provided" box, so listings without photos still look intentional. Everything
  else stays quiet.
- **Home:** replace the stock-photo hero with a headline and a working search field for a
  course code or title. It opens `/browse?q=...`, through sign-in when needed. Real approved
  listings follow directly below.
- **Colour tokens** (existing blue kept, navy taken from the logo):
  - ink `#1F3650`
  - action `#2864ED`
  - page `#F4F7FB`
  - line `#D5DFEB`
  - available `#13795B`
  - caution `#FFF0BF` with text `#7A4700`
  - Spine colour is chosen by category from ink, action, available, and one plum `#6B3A5B`.
- **Type:** Archivo through `next/font`, normal width for text and condensed width for spines
  and prices. Body 16px, supporting text at least 14px, nothing below 13px.
- **Layout:** left-aligned. Borders separate items; shadows only on things that float. Remove
  caps labels above headings, decorative arrows, and dot-joined metadata.

```text
Desktop listing                 Phone
+----+---------+--------------+ +------------------------+
| C  |         | Title        | | Logo              Menu |
| S  |  photo  | Good         | | [ course code / title ]|
| C  |         | Soshanguve   | | Filters (3)     Newest |
| 202|         | R 350        | | +--+-------+---------+ |
+----+---------+--------------+ | |CS| photo | Title   | |
                                +------------------------+
```

## Implementation

1. **Foundation:** define tokens, type scale, fields, buttons, and focus styles in
   `app/globals.css`; load Archivo in `app/layout.tsx`. Remove the unused automatic dark
   variables, since no page supports dark mode.
2. **Shared UI:** create one `ListingCard` for Home and Browse. Remove the unused `BookCard`
   and `BookCover` components. Leave `lib/marketplace.ts` in place.
3. **Header and footer:** add a phone menu usable by keyboard (`aria-expanded`, Escape,
   closes on navigation); add Exchanges, Profile, and Sign out; remove the inert bell and
   chevron. Footer links go only to real routes: Browse, Sell, Marketplace rules.
4. **Home:** build the search hero and listings. Keep loading, empty, error, and retry
   states.
5. **Browse:** keep filters in the URL, debounce text input by about 300ms, abort outdated
   requests, clear results on failure, and add retry. Show active filters as removable
   chips. On phones, filters open from a button showing the active count.
6. **Listing detail and seller contact:** make price, condition, campus, and Contact seller
   prominent, with Report as a quiet text link. Preserve the explicit consent step, audited
   reveal, and WhatsApp behaviour.
7. **Sell and My Listings:** improve readability, show payment and review progress as an
   ordered status, add a copy button for the payment reference, and require an inline
   confirmation before marking a listing sold.
8. **Campus options:** use one shared list of TUT campuses: Pretoria West, Arcadia, Arts,
   Soshanguve, Ga-Rankuwa, eMalahleni, Mbombela, Polokwane. Keep the existing "Tshwane
   University of Technology (TUT)" value selectable so stored listings remain filterable and
   editable. The owner must confirm the campus names.
9. **Remaining pages:** apply the same system to exchange, confirmation, report, profile,
   policies, sign-in, registration, password reset, and the consent and cookie notices.
   Replace the profile `alert()` with an inline status.
10. **Route protection:** add `/profile` and `/exchange` to `proxy.ts`, and preserve the
    requested path and query through sign-in.

Read the relevant guides in `client/node_modules/next/dist/docs/` before editing, as
`client/AGENTS.md` requires.

## Must not change

- API contracts, authorization, lockout, consent requirements, and payment or review rules.
- Public pages must not gain seller contact, payment, or review information.
- No fabricated listings, statistics, or testimonials.

## Validation

- Install locked dependencies with `npm ci`, then run client lint, type check, and production
  build. Run the existing server tests.
- Inspect pages at 375px, 768px, and 1280px: no horizontal overflow, visible keyboard focus,
  WCAG AA text contrast, reduced motion respected.
- Signed out: protected pages redirect to sign-in and return to the requested page.
- Signed in as a student: check phone menu, sign-out, search, filters with Back and refresh,
  sold confirmation, and contact reveal. Confirm that listing responses contain no private
  data and that a non-admin still cannot open admin features.
- Signed-in checks need a configured API and test database. Report any check that could not
  be run; do not use production data.
