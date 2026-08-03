# Business Requirements — Homepage Hero Video

**Project:** gotorq.com — Homepage hero background video
**Owner:** Chad Staiger (Torq)
**Prepared for:** Web development
**Status:** Draft for implementation
**Asset:** `dallas-hero-montage.mp4`

---

## 1. Summary

Add an ambient, auto-playing background video to the **homepage hero** on gotorq.com — an aerial "Dallas montage" that loops silently behind the existing headline, subhead, and calls to action. The goal is a more dynamic, premium first impression that reinforces Torq's AI-native positioning and Dallas identity, **without** harming page performance, accessibility, or the primary conversion path ("Book a consultation").

The video is decorative. All meaning (headline, value prop, CTAs) must remain in text and must stay fully legible and usable on top of the video.

## 2. Objectives & success measures

| Objective | How we'll know it worked |
|---|---|
| More premium, modern first impression | Hero renders the looping video on supported browsers/devices |
| No performance regression | Largest Contentful Paint (LCP) ≤ 2.5s on 4G; Lighthouse Performance not lower than the current homepage |
| Conversion protected | "Book a consultation" CTA remains the most prominent element and is clickable at all breakpoints |
| Inclusive by default | Users with reduced-motion or autoplay restrictions get a clean static hero, not a broken one |

## 3. Scope

**In scope**
- The background video on the **homepage hero only**.
- A static poster fallback and reduced-motion handling.
- Responsive behavior across desktop, tablet, and mobile.

**Out of scope**
- Any other page or section.
- Audio, video controls, or user-initiated playback.
- The 46-second Torq brand film (`torq-commercial.mp4`) — separate asset, separate placement.
- Analytics/event instrumentation (can be added later if desired — see Open Questions).

## 4. Asset & specifications

| Property | Value |
|---|---|
| File | `dallas-hero-montage.mp4` |
| Resolution | 1920 × 1080 (16:9) |
| Codec | H.264 (High), yuv420p |
| Frame rate | 30 fps |
| Duration | 54 s (loops) |
| Audio | None (silent) |
| Size | ~14.4 MB |
| Poster | `dallas-poster.jpg` (first-frame still) |

**Download / source**
- Video: https://artieperez1.github.io/customdesigns/dallas-hero-montage.mp4
- Poster: https://artieperez1.github.io/customdesigns/dallas-poster.jpg

> **Recommendation:** before launch, also produce a **WebM/VP9** version (smaller on Chrome/Firefox) and a **compressed ~720p mobile variant** (target < 4 MB). See NFR-1.

## 5. Functional requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-1 | The video autoplays on page load, **muted**, and **loops** continuously. | Must |
| FR-2 | The video plays **inline** on mobile (never takes over fullscreen). | Must |
| FR-3 | A **poster image** displays before the video is ready and remains if the video fails to load or autoplay. | Must |
| FR-4 | The video sits **behind** the hero content (headline, subhead, CTAs) and never intercepts clicks/taps. | Must |
| FR-5 | A **dark scrim/overlay** sits between video and text so text meets contrast requirements on any frame. | Must |
| FR-6 | The video **covers** the hero area (`object-fit: cover`) with no letterboxing or distortion, and stays centered, at every breakpoint. | Must |
| FR-7 | If the user prefers reduced motion (`prefers-reduced-motion: reduce`), the video **does not autoplay**; the static poster is shown instead. | Must |
| FR-8 | If autoplay is blocked by the browser, the hero degrades gracefully to the poster (no blank/black area, no error). | Must |
| FR-9 | On constrained conditions (`Save-Data` header/hint or a known slow connection), serve the poster or the lighter variant instead of the full video. | Should |

## 6. Non-functional requirements

- **NFR-1 · Performance.** The **poster image is the LCP element** and must load fast (optimized JPG/WebP, appropriately sized). The video must not block first render — use `preload="none"` (or `metadata`) and let it start after the hero paints. Provide `<source>` entries so browsers pick the smallest they support (WebM before MP4). Mobile should receive a lighter file or the poster.
- **NFR-2 · Accessibility.** Video is decorative → mark it `aria-hidden="true"`; no captions required (silent, no speech). Text over the video must meet **WCAG 2.1 AA** contrast (≥ 4.5:1 for body, ≥ 3:1 for large text) — the scrim (FR-5) ensures this. Reduced-motion is honored (FR-7). Keyboard focus and CTA behavior are unaffected.
- **NFR-3 · Browser support.** Latest two versions of Chrome, Safari, Firefox, Edge, plus iOS Safari and Android Chrome. `muted` + `playsinline` are mandatory for autoplay on Safari/iOS.
- **NFR-4 · Delivery.** Serve from the site's CDN with `Content-Type: video/mp4` (and `video/webm`), long-lived cache headers, and HTTP range-request support so the browser can stream/seek.
- **NFR-5 · Resilience.** No layout shift when the video loads (reserve the hero's dimensions). No console errors in any target browser.

## 7. Reference implementation

This is how it is wired in the prototype homepage — a working starting point, not a mandate on your stack.

**Prototype markup (current):**
```html
<video autoplay muted loop playsinline poster="dallas-poster.jpg" src="dallas-hero-montage.mp4"></video>
```

**Recommended production version** (multi-source, decorative, reduced-motion aware):
```html
<div class="hero-media" aria-hidden="true">
  <video
    class="hero-video"
    autoplay muted loop playsinline
    preload="none"
    poster="dallas-poster.jpg">
    <source src="dallas-hero-montage.webm" type="video/webm">
    <source src="dallas-hero-montage.mp4"  type="video/mp4">
  </video>
  <div class="hero-scrim"></div>
</div>
```

```css
.hero-media { position: absolute; inset: 0; overflow: hidden; z-index: 0; }
.hero-video { width: 100%; height: 100%; object-fit: cover; display: block; }
/* Scrim keeps text legible on bright frames (FR-5) */
.hero-scrim {
  position: absolute; inset: 0;
  background: linear-gradient(180deg, rgba(6,9,16,.55), rgba(6,9,16,.35) 45%, rgba(6,9,16,.7));
}
.hero-content { position: relative; z-index: 1; } /* headline, subhead, CTAs */

/* Reduced motion: hide the video, show the poster (FR-7) */
@media (prefers-reduced-motion: reduce) {
  .hero-video { display: none; }
  .hero-media { background: #06090f center/cover no-repeat url("dallas-poster.jpg"); }
}
```

```js
// Optional: skip the video on data-saver / very slow links (FR-9, NFR-1)
const c = navigator.connection;
if (c && (c.saveData || /2g/.test(c.effectiveType))) {
  document.querySelector('.hero-video')?.remove();
}
```

## 8. Acceptance criteria

- [ ] Video autoplays muted, loops seamlessly, and plays inline on desktop **and** mobile.
- [ ] Poster shows before load and remains on load/autoplay failure — no blank or black hero.
- [ ] Headline, subhead, and CTAs are legible (AA contrast) and fully clickable over the video.
- [ ] Video covers the hero with no bars or distortion, responsive at mobile / tablet / desktop.
- [ ] `prefers-reduced-motion: reduce` shows the static poster and does not autoplay.
- [ ] No layout shift when the video loads; no console errors in target browsers.
- [ ] LCP ≤ 2.5s on a throttled 4G profile; Lighthouse Performance not below the current homepage.
- [ ] Verified on Chrome, Safari, Firefox, Edge, iOS Safari, Android Chrome.

## 9. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Browser blocks autoplay | Require `muted`; always ship the poster fallback (FR-3, FR-8). |
| Large file hurts mobile load/data | WebM + ~720p mobile variant; `Save-Data`/slow-link gating (FR-9, NFR-1). |
| Motion sensitivity | `prefers-reduced-motion` shows static poster (FR-7). |
| Text unreadable on bright frames | Dark scrim/overlay between video and text (FR-5). |
| Layout shift / CLS penalty | Reserve hero dimensions; poster fills before video (NFR-5). |

## 10. Open questions

1. Should the 54s loop be **trimmed** to a shorter, tighter cut (e.g., 15–20s) for a smaller file and faster loop?
2. Do you want us to **produce the WebM + mobile variants**, or will they be supplied?
3. Any **analytics** event on hero video play/failure?
4. Confirm the **CTA hierarchy** stays exactly as today (primary = "Book a consultation").

---

*Appendix — the same requirements are published as a shareable web page; ask the owner for the link.*
