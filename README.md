# Luma — Sparkling Lime Scroll Story

![Luma Sparkling Lime](https://fsu.creght.com/site/2121561300969459712/1797136989607__luma_cover.jpg)

[Use in Talizen](https://talizen.com/tpl/81?intent=use&source=templates_store) · [Live website](https://qhei6xxqjvki.site.talizen.com/) · [Template details](https://motion.talizen.com/templates/luma-sparkling-lime)

A chilled bottle opens over a swimming pool. Follow a bubble past a slice of lime and an ice cube, emerge at the waterline and land on a serving guide. The six scenes share a real-time Three.js canvas. Luma is a fictional brand.

## Run locally

Use a current Node.js LTS. Run `npm install` then `npm run dev`. Run `npm run build` for a type-checked production build. The standalone output is dist/index.html, with fonts, shaders and imagery included. It can be opened directly in a browser or hosted on a static server.

## Make it yours

- Edit the chapter controls, serving steps, headings and button destinations in src/main.tsx. Change the document title, description and icon in index.html. The product button leads to serving notes. No shop, payment provider, product database or order processing is included.
- Update the printed bottle label in words() and the opening and closing titles in headline() in src/textures.ts. The bottle, cap, ice, mint and lime use procedural geometry and materials. Edit their profiles and appearance in src/models.ts and the GLSL files.
- In src/ocean.ts, pose() maps normalized scroll progress to the camera framing, object transforms, lighting and particle positions. Keep chapter anchors in src/main.tsx aligned with the camera positions. src/style.css defines the scroll distance, navigation and responsive layout.
- Replace the wide and portrait images in src/stills after changing the brand or look. Keep their filenames. These are also used when WebGL 2 is unavailable or visitors prefer reduced motion. The serving guide has its own wide-serve.webp.
- Audio starts off. The opening, fizz and ice sounds in src/sound.ts are synthesized in the browser. Click or tap to release bubbles. The chapter controls work with a keyboard.

## Licence

The template is free under the [MIT License](LICENSE), including for commercial projects. Keep the third-party acknowledgements in NOTICE.txt and the generated HTML. React and Three.js are MIT-licensed. DM Sans and Instrument Serif are distributed by Fontsource under the SIL Open Font License. The package includes its own image files.
