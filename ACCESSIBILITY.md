# Accessibility statement

## Our commitment
We want BizFlow to be usable by everyone, including people who use assistive technologies.

## Standard
We target **WCAG 2.2 level AA** for every user interface we ship (web UI, docs site, CLI output where applicable).

## Supported environments
- Latest two versions of Chrome, Firefox, Safari and Edge
- Screen readers: NVDA (Windows), VoiceOver (macOS/iOS), TalkBack (Android)
- Keyboard-only navigation, 200% zoom, reduced motion, high-contrast modes

## How we check
Playwright end-to-end tests run in CI; automated axe-core checks are not in CI yet. Manual keyboard and screen-reader passes before each release.

## Known limitations
No accessibility audit has been completed yet; findings will be tracked in issues labelled `accessibility`.

## Report a barrier
Open an issue with the label `accessibility`, or use the private contact in SUPPORT.md.
We acknowledge reports within 5 working days and prioritise fixes that block access.

_Last reviewed: 2026-12-15_
