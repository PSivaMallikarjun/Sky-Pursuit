# Sky Pursuit

A standalone browser flight game. Serve this directory with `python3 -m http.server 8000` and open http://localhost:8000. Use a modern WebGL2 browser. Deploy the repository root on Vercel as a static site with no build command.

Drag or use WASD or arrow keys to steer. Keep a target within the green sight for 0.32 seconds. A missed intercept costs one of five lives. Three interceptions advance each sector. Escape pauses or resumes. Best score stays in the browser.

## Rendering

The jet uses standard metallic and rough materials. Ridged rock meshes, instanced trees and towers, lit window textures, explosion particles, a 30-component wave shader, a screen-space mirrored color pass over city and ocean, a ray-marched vapor shell, layered cloud sprites, translucent light shafts and horizontal exhaust flares follow the eleven cues in the supplied reel. The reflected color lookup approximates geometry and the clouds and light shafts use sprites. City windows use a generated texture without interiors or traffic.

Three.js r160 is bundled locally under the included THREE-LICENSE.
