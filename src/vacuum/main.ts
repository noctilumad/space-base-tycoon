// Entry point for vacuum.html: only creates the Pixi Application, loads the
// art and starts the game. Keep logic in vacuum-game.ts so it stays testable.
import { Application } from "pixi.js"
import { resolveArtChoices } from "./art/art-choices"
import { ART_CONFIG } from "./art/art-config"
import { loadArt } from "./art/load-art"
import { VacuumInput } from "./input"
import { LEVEL_1 } from "./levels/level-1"
import { parseLevel } from "./levels/level-format"
import { BACKGROUND_COLOR, GAME_TITLE, VacuumGame } from "./vacuum-game"

;(async () => {
  document.title = `${GAME_TITLE} · ${LEVEL_1.name}`
  const app = new Application()
  await app.init({
    background: BACKGROUND_COLOR,
    resizeTo: window,
    antialias: true,
  })
  document.getElementById("pixi-container")!.appendChild(app.canvas)

  await loadArt(resolveArtChoices(ART_CONFIG, location.search))

  const game = new VacuumGame(parseLevel(LEVEL_1), app.screen)
  app.stage.addChild(game.view)
  new VacuumInput(game).bind(app.canvas)
  app.renderer.on("resize", (width, height) => game.resize(width, height))
})()
