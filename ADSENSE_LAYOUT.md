# Future ad layout (not enabled)

The site is currently designed for people researching study, skilled career
pathways and visas in Australia. No Google ad scripts, empty ad frames or
paid placements are added by this UX change. Keep the site usable without ads.

## Candidate placements after approval

- Long university, visa and guide pages: test one in-content responsive unit
  between substantive sections, **after** the useful summary and initial
  requirements. Do not put an ad inside a fact grid, deadline table,
  application/checklist UI or link list.
- Wide desktop (1536px+): a future separate right resource/ad area can
  accommodate a vertical ad, only if it fits outside the article and is
  clearly separated from the existing tools. Use actual available width and
  fill data; hide the optional rail at smaller widths. Do not make an ad
  sticky without verifying the applicable Google format and rules.
- Short or thin course pages: no default in-content ad. If the page lacks
  substantive useful content, exclude it entirely. Avoid ads on search,
  login, legal, calculator and form/quiz interaction screens.
- Mobile: content first; space for a responsive unit after a substantial
  section, never a sticky overlay on buttons or the cookie banner. No blank
  space until ads are actually enabled.

## Launch gate

- Confirm site approval using the correct publisher ID, commercially permitted
  hosting, Google-certified CMP where required, and permitted CSP/ad loading.
- Use clearly labeled advertising, separate from internal site tools and
  apply/next/back/pagination controls. Never encourage clicks. Maintain
  more useful content than advertising and keep first-screen information visible.
- Reserve sufficient size before a unit loads, using the actual chosen
  format and observed fill; check layout stability, mobile widths, and
  performance. Test the ad container and its no-consent/no-fill behavior.
- Measure real UX and revenue before increasing density. Do not guess RPM.
  If a placement harms reading or increases accidental clicks, remove it.

Official references:
- https://support.google.com/adsense/answer/1346295
- https://support.google.com/adsense/answer/6219980
- https://developers.google.com/publisher-tag/guides/minimize-layout-shift
