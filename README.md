# Ali Hosseini — The Architecture of Intelligence

An immersive, scroll-driven portfolio for Ali Hosseini, Technical Product Manager | Data & AI.

## Experience

The site is built as a continuous spatial narrative: Raw Signals → Data Structures → Relationships → Intelligence → Decisions → Impact. A Three.js scene travels through six procedural environments while editorial chapters explain the product philosophy.

## Stack

- Semantic HTML, CSS and native JavaScript modules
- Three.js 0.160 via jsDelivr import map
- Procedural geometry, InstancedMesh, spatial line systems, physical materials and scroll-driven camera choreography
- No build step; deployable from the repository root with GitHub Pages

## Run locally

Serve the repository root over HTTP:

```bash
python -m http.server 8000
```

Open http://localhost:8000. ES modules require HTTP(S), not a direct file URL.

## Deployment

Configure GitHub Pages to deploy from the desired branch and `/ (root)`. The site has no framework build requirement.

## Accessibility and performance

- Responsive mobile composition with reduced device pixel ratio and lower geometry density
- `prefers-reduced-motion` support
- Static fallback if WebGL initialization fails
- Scroll and pointer listeners are passive; rendering pauses when the canvas is outside the viewport
- Three.js resources and observers are disposed on page exit

Project descriptions are intentionally limited to known product and architecture context. No customer names, outcome metrics or unsupported claims are added.
