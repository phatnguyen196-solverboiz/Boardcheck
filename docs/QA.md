# Bootstrap verification

Date: 2026-11-27, Asia/Bangkok. Scope: software integration, not model accuracy.

## Automated checks

`npm run check` runs TypeScript, Vitest and the production build. There are 43 passing tests
across five files covering invalid image/graph input, evidence and reference integrity,
missing configuration, provider refusals/incomplete/malformed output, sanitized errors,
concurrent-upload limits, PINN readiness, service metadata, version and target validation.
PINN/vision provider responses in these tests are mocks, not accuracy evidence.

Build succeeds. The lazy Three.js chunk is about 501 kB minified and produces a non-blocking
size warning; the initial workbench is split from it. On this Windows host, sandboxed
esbuild could not read an ancestor directory. The check/build passed through the approved
executor outside that filesystem limit. No global permission or source workaround was added.

## Browser checks performed

Chrome used a temporary headless automation profile, not a personal browser profile.
Desktop width 1440 and mobile widths 390/320 were checked:

1. Actual local status shows the missing key. A valid photo previews correctly and paid
   analysis stays disabled until configuration exists.
2. Browser-only intercepted fixtures exercise upload/request, component selection, evidence,
   unknowns, HTML/SVG redraw and dashed inferred connections. Test results are not shipped UI data.
3. The Three.js canvas renders and component selection links to details.
4. An API failure displays its error and restores the analysis button.
5. At width 320 there is no horizontal overflow. Primary text is 16 px and PINN prerequisites
   are localized into Vietnamese. No browser `pageerror` was observed in these flows.

## Still to verify

- Live vision on real PCB photos: no project API key has been supplied.
- Vision quality: requires the permissioned benchmark and correction-effort evaluation.
- Noise/fault accuracy: no trained PINN weights or scientific validation report are present.
- Public hosting, authentication, persistent sessions and data lifecycle: BC-110.

Re-run relevant checks after changes. Model release requires the separate gates in VALIDATION.md.
