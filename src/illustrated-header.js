// ---------------------------------------------------------------------------
// Illustrated header
// ---------------------------------------------------------------------------

// Night picture: forced by illustration_theme, else Home Assistant's dark mode alone (a light theme keeps the day
// picture after sunset).
export const isNight = (hass, config) => {
  const theme = config?.illustration_theme;
  if (theme === "night") return true;
  if (theme === "day") return false;
  return !!hass?.themes?.darkMode;
};

// The illustration's colours and animations, day and night: the house and its garden (banner-scene.js).
export const BANNER_STYLE = `
  .banner { position: relative; overflow: hidden; height: 90px; --pr-g: 10px; container: pr-banner / inline-size; --pr-k: 1; color: #17202c;
            background: #dbeefb; }
  .banner.night { color: #f2f5fa; background: #16233d; }
  .pr-walls { position: absolute; inset: 0; }
  /* The house (256 × 90, and 30 more above), smaller on a narrow card, still standing on the lawn. */
  .pr-scene { position: absolute; right: 0; bottom: calc(10px * (1 - var(--pr-k))); width: calc(256px * var(--pr-k)); height: calc(120px * var(--pr-k)); overflow: hidden;
              -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 14%); mask-image: linear-gradient(90deg, transparent 0, #000 14%); }
  /* The round icon and the title on the sky at the left, up to where the scene starts. */
  .htext { position: absolute; left: 12px; top: 0; bottom: 10px; right: calc(222px * var(--pr-k));
           display: flex; align-items: center; gap: 12px; min-width: 0; }
  .banner .logo { align-self: center; background: rgba(255,255,255,.62); box-shadow: inset 0 0 0 1px rgba(47,125,225,.18); }
  .banner.night .logo { color: color-mix(in srgb, var(--c) 72%, #fff); background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
  .banner .titles { display: flex; flex-direction: column; gap: 1px; }
  .banner .name { font-size: 18px; font-weight: 500; }
  /* A long summary ("Nikogo nie ma w domu") wraps between words on a narrow card rather than being cut. */
  .banner .sub { font-size: 13px; line-height: 16px; color: #3f4b5b; white-space: normal; }
  /* Three lines at most, all that the banner holds above its lawn: the rest of a long list of people is in its tooltip.
     Less specific than the rule of show_subtitle: false, which hides it. */
  .banner :not(.below) > .sub { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
  .banner.night .sub { color: #c3ccda; }
  .banner .titles { flex: 1 1 0; min-width: 0; }
  .banner .chip.st { color: color-mix(in srgb, var(--c) 45%, #0d2a45); background: color-mix(in srgb, var(--c) 18%, rgba(255,255,255,.78)); }
  .banner.night .chip.st { color: color-mix(in srgb, var(--c) 35%, #ffffff); background: color-mix(in srgb, var(--c) 30%, rgba(8,18,38,.55)); }
  .banner .chip.st .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--c); flex: none; }
  @container pr-banner (max-width: 200px) {
    .banner .chip.st { padding: 0; width: 16px; height: 16px; justify-content: center; }
    .banner .chip.st .txt { display: none; }
  }
  /* Detail button (mini card): a small frosted round button in the banner's top right corner. */
  .banner .zoom { position: absolute; z-index: 2; top: 5px; right: 5px; margin: 0; width: 24px; height: 24px; color: #33506b;
                  background: rgba(255,255,255,.55); box-shadow: inset 0 0 0 1px rgba(255,255,255,.7); backdrop-filter: blur(4px); }
  .banner.night .zoom { color: #fff; background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
  .banner .zoom:hover { color: #33506b; background: rgba(255,255,255,.75); }
  .banner.night .zoom:hover { color: #fff; background: rgba(255,255,255,.22); }
  @container pr-banner (max-width: 419px) { .pr-scene, .htext { --pr-k: .84; } }
  @container pr-banner (max-width: 359px) { .pr-scene, .htext { --pr-k: .68; } }
  /* Narrow card: no room for the house beside the text, the sky and the lawn stay. */
  @container pr-banner (max-width: 300px) { .pr-scene { display: none; } .htext { right: 36px; } }
  /* Very narrow (a phone's 6 columns): the icon goes too, like the classic header's, the title keeps its room. */
  @container pr-banner (max-width: 224px) { .htext > .logo { display: none; } }
  /* The card keeps a natural width in a box sized by its content (see the full card's same rule). */
  :host::before { content: ""; display: grid; grid-template-columns: minmax(0, 360px); height: 0; }
  .pr-tail { transform-box: fill-box; transform-origin: 0 100%; animation: pr-tail 1.6s ease-in-out infinite alternate; }
  .pr-body { animation: pr-breathe 4s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 100%; }
  @keyframes pr-tail { from { transform: rotate(-8deg); } to { transform: rotate(10deg); } }
  @keyframes pr-breathe { 50% { transform: scaleY(1.015); } }
  @media (prefers-reduced-motion: reduce) { .pr-tail, .pr-body { animation: none !important; } }
`;
