# harshpanchal.xyz

My portfolio: one page with a 3D line map behind it. Scrolling moves a train from job to job, then opens a laptop and turns two phones to show my projects.

See it at [harshpanchal.xyz](https://harshpanchal.xyz).

## How it works

- **The words come first.** The page is ordinary HTML, complete without the 3D. People with an older device, a short window or no JavaScript get the same words, with the app screenshots as plain pictures.
- **The 3D loads afterwards,** as a separate download. `scene/film.ts` turns the scroll position into a place on the map, and `scene/stage.ts` draws it. A new frame is drawn only while something is changing.
- **The map is built from the job list.** Adding a job to `content/site.ts` gives it a station, with no change to the 3D code.
- **It follows the visitor's settings** for light or dark, and for less movement.
- **There's no server.** The site is built into plain files and hosted on GitHub Pages.

It's made with Next.js, React, TypeScript, three.js and plain CSS.

## Where things are

| Folder | What's in it |
|---|---|
| `content/` | Every word and link on the page, in one file |
| `app/` | The page, its styles, and the page for wrong addresses |
| `components/` | The parts of the page |
| `scene/` | The 3D: the map, trains, laptop and phones |
| `lib/` | The theme, the gliding links, and when to use 3D |
| `public/` | The resume and the screenshots |

## Running it

You need Node.js 24.

```
npm install
npm run dev
```

Then open http://localhost:3000. `npm run lint` checks the code, and `npm run build` writes the finished site to `out/`.

Every push to `main` is checked, built and published by GitHub Actions. If a step fails, the live site stays as it was.
