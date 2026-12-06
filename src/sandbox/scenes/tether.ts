import { Game } from "../../game"
import { makeMap, Scene } from "../scene"

/**
 * Crew tethered to their radar station, with habitats around it for the
 * ropes to wrap on. Each rope is reeled in once its spaceman is back.
 */
export const radarTethers: Scene = {
  id: "radar-tethers",
  name: "Radar / Tethers",
  // The first spacemen roam ~30s, walk back, then get reeled in.
  loop: 50,
  zoom: 1.25,
  build({ random, viewport }) {
    const map = makeMap(12, 12)
    map.place("radar", 5, 5)
    for (const [x, y] of [
      [3, 3],
      [8, 4],
      [4, 8],
      [8, 8],
    ]) {
      map.place("habitat", x, y)
    }
    return new Game({
      map,
      robotTiles: [
        { x: 0, y: 11 },
        { x: 1, y: 11 },
      ],
      random,
      viewport,
    })
  },
}
