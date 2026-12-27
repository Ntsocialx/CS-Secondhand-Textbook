# Remember the contact-sharing choice

Approved by the owner as a follow-up to `IMPROVE_MARKETPLACE_DESIGN_AND_USABILITY.md`.

## Goal

A seller's choice to share contact details must survive sign-in, and its wording must name
everything that is revealed: email as well as WhatsApp/phone.

## Changes

- `POST /api/auth/login` records POPIA consent but no longer writes
  `contact_display_consent`. Any `displayContactDetails` value sent by a client is ignored.
- `GET /api/users/me` returns `contact_display_consent` to the account owner.
- `PATCH /api/users/me` accepts an optional boolean `displayContactDetails`; other types
  return HTTP 400, and omitting it leaves the choice unchanged.
- The choice is made at registration and changed on Profile. It is removed from sign-in.
- Wording: "Allow my email and WhatsApp/phone details to be shown to verified campus buyers."

## Must not change

Contact sharing stays off by default, optional, and separate from POPIA consent. The contact
endpoint still checks it on every reveal and records the reveal. No schema change.

## Validation

Client lint, types, and build; server tests; sign-in, profile, and invalid-value requests
against the Express routes.
