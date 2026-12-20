// Natural Earth public-domain boundaries, simplified by world-atlas.
import { feature } from "topojson-client";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import iso from "i18n-iso-countries";
import { readFileSync, writeFileSync } from "node:fs";
const world = JSON.parse(
  readFileSync("node_modules/world-atlas/countries-110m.json"),
);
const data = feature(world, world.objects.countries);
data.features = data.features.filter((f) => f.id !== "010");
const path = geoPath(
  geoNaturalEarth1().fitExtent(
    [
      [1, 1],
      [859, 425],
    ],
    data,
  ),
).digits(1);
writeFileSync(
  "src/data/markets.json",
  JSON.stringify(
    data.features.map((f) => ({
      code: iso.numericToAlpha2(f.id) || "",
      title: f.properties.name,
      path: path(f),
    })),
  ),
);
