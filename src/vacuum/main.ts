// Entry point for vacuum.html: only creates the Pixi Application, loads the
// art and starts the game. Keep logic in vacuum-game.ts so it stays testable.
import { Application } from "pixi.js"
import { resolveArtChoices } from "./art/art-choices"
import { ART_CONFIG } from "./art/art-config"
import { loadArt } from "./art/load-art"
import { VacuumInput } from "./input"
import { LEVEL_1 } from "./levels/level-1"
import { LEVEL_2 } from "./levels/level-2"
import { parseLevel } from "./levels/level-format"
import { BACKGROUND_COLOR, GAME_TITLE, VacuumGame } from "./vacuum-game"

;(async () => {
  // Dev-only: `?level=2` opens level 2 right away, for reviewing it.
  const query = new URLSearchParams(location.search)
  const isLevel2 = import.meta.env.DEV && query.get("level") === "2"
  const level = isLevel2 ? LEVEL_2 : LEVEL_1
  document.title = `${GAME_TITLE} · ${level.name}`
  const app = new Application()
  await app.init({
    background: BACKGROUND_COLOR,
    resizeTo: window,
    antialias: true,
  })
  document.getElementById("pixi-container")!.appendChild(app.canvas)

  const art = resolveArtChoices(ART_CONFIG, location.search)
  await loadArt(art)

  const game = new VacuumGame(parseLevel(level), app.screen, art)
  app.stage.addChild(game.view)
  document.body.append(game.dock.element)
  // Refit now that the dock's height is known.
  game.resize(app.screen.width, app.screen.height)
  new VacuumInput(game).bind(app.canvas)
  app.ticker.add((time) => game.update(time.deltaMS / 1_000))
  // Dev-only handle for capture scripts that step frames by hand.
  if (import.meta.env.DEV) Object.assign(window, { vacuum: { app, game } })
  app.renderer.on("resize", (width, height) => game.resize(width, height))
})()
