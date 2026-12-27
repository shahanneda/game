# Tory Ave

[Play on shahan.ca](https://shahan.ca/game/)

Explore a Coquitlam block in WebGL 2. Walk up the steps to visit the living room, play the piano with 1–8, or try five free throws in the driveway. Hold Space and release in the green zone. Use WASD and drag to move and look around. R resets the view, P saves a photo, H toggles the interface and ? opens help.

## Running locally

Serve this directory with `python3 -m http.server 8000` and visit http://localhost:8000. All runtime dependencies and textures are included. GitHub Pages serves the main branch at the repository root.

## Scene and sources

The house and driveway are modelled from visual references. The weather menu switches between daylight, sunset and rain. The wet street and driveway use one planar reflection with animated surface ripples. The interior is an interpretation of the shared rooms. The surrounding buildings use simplified bounds and estimated roof forms. The slope is interpolated from contour readings. Nearby maples use branching geometry and animated leaf clusters. Distant trees use crossed planes. Generated texture sheets supply details on windows, siding, roofs, the carpet and fireplace. These approximations are intended for play.

* Contains information licensed under the [Open Government Licence – Coquitlam](https://www.coquitlam.ca/894/Open-Government-Licence). © City of Coquitlam. [Building outlines](https://www.arcgis.com/home/item.html?id=fb00e2c0b27e471da76571e466cece21) converted to local bounds in lots.js, [contours](https://www.arcgis.com/home/item.html?id=8a33f5cdaf3a433a91cb69f57533dfeb) and [aerial imagery](https://geodata.coquitlam.ca/arcgis/rest/services/CachedServices/Imagery_2026/MapServer).
* [Poly Haven](https://polyhaven.com/) CC0 textures, HDR skies and models [Sofa 03](https://polyhaven.com/a/sofa_03), [Potted Plant 02](https://polyhaven.com/a/potted_plant_02) and [Potted Plant 04](https://polyhaven.com/a/potted_plant_04). Asset names correspond to filenames in assets.
* [Three.js](https://threejs.org/) r180, MIT, see THREE-LICENSE.txt. Addon module imports use local paths.
* [N8AO](https://github.com/N8python/n8ao) 2.1.2, CC0, see AO-LICENSE.txt. The bundled modules ao.min.js and loader.min.js include Three.js FXAA and GLTFLoader respectively.
