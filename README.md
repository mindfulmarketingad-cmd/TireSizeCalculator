# TireSizeCalculator

Free one-page tire size calculator. Metric overall diameter, in inches, is:

`rim + 2 * (width * aspect / 100) / 25.4`

P and LT prefixes do not change the geometry. Flotation sizes such as `33x12.50R15` supply the overall diameter directly. `11R22.5` uses the published nominal diameter of 41.5 inches.

`SITE_URL` in `src/site.js` is the only absolute origin. Internal links stay relative. Change that constant and run the build to refresh the canonical URL, Open Graph URL, sitemap, and robots.txt. Until the domain is final it is `https://thetiresizecalculator.com`.

```bash
npm test
npm run build
```

Vercel publishes the `dist/` folder.
