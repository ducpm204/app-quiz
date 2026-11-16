# Companion artwork and UI sources

Ming (boy) and Lan (girl) use the six user-supplied images already in this repository.
The original filenames were `mascot-boy-{happy,thinking,wink}.png` and
`mascot-girl-{happy,thinking,wink}.png`; the current names are
`ming-{happy,thinking,wink}.png` and `lan-{happy,thinking,wink}.png`.
No artist attribution or license metadata was supplied. This records provenance only.

## Observed source behavior

Before this change, `src/app/_layout.tsx` restored the login session before showing routes.
`src/features/auth/WelcomeScreen.tsx` used an earlier mascot greeting, while `src/components/ui.tsx`
rendered Ming for every mascot. No companion selection or preference existed.
These findings come from local source inspection, not observation of another app.

## Design applied here

The first visit opens a two-card choice before session restoration. A selected card shows
its happy pose and a greeting. Confirmation saves the preference before opening the app.
Returning visitors keep their companion; Welcome and Profile allow changing it.
Both characters have identical learning features. All existing `Mascot` callers share the choice.
Wink is the default pose, happy marks positive states, and thinking is available for reflective states.

This is an original design fitted to this app's `Screen`, `Card`, `Button`, `Txt` and theme tokens.
No third-party app or UI reference was supplied or reverse engineered.
Storage follows `src/services/api/index.ts`: SecureStore on native, with localStorage on web
so this device preference persists between browser sessions. It is separate from authentication
and is never sent to the backend. Browser data removal resets the choice.

API reference: https://docs.expo.dev/versions/v57.0.0/sdk/securestore/
