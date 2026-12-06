// Entry point for vacuum.html: only creates the Pixi Application, loads the
// art and starts the game. Keep logic in vacuum-game.ts so it stays testable.
import { Application } from "pixi.js"
import { sound } from "../sound"
import { resolveArtChoices } from "./art/art-choices"
import { ART_CONFIG } from "./art/art-config"
import { loadArt } from "./art/load-art"
import { BestStars } from "./best-stars"
import { Campaign } from "./campaign"
import { VacuumInput } from "./input"
import { LEVELS } from "./levels/level-list"
import { makeMuteButton } from "./ui/mute-button"
import { BACKGROUND_COLOR } from "./vacuum-game"

;(async () => {
  // Dev-only: `?level=2` opens level 2 right away, for reviewing it.
  const query = new URLSearchParams(location.search)
  const isLevel2 = import.meta.env.DEV && query.get("level") === "2"
  const app = new Application()
  await app.init({
    background: BACKGROUND_COLOR,
    resizeTo: window,
    antialias: true,
  })
  document.getElementById("pixi-container")!.appendChild(app.canvas)

  const art = resolveArtChoices(ART_CONFIG, location.search)
  await loadArt(art)

  const campaign = new Campaign({
    levels: LEVELS,
    startLevel: isLevel2 ? 1 : 0,
    screen: app.screen,
    art,
    page: document.body,
    bestStars: new BestStars(),
  })
  const { game } = campaign
  app.stage.addChild(game.view)
  campaign.hud.element.append(makeMuteButton(sound.settings))
  // Refit now that the HUD's and the dock's heights are known.
  campaign.resize(app.screen.width, app.screen.height)
  new VacuumInput(game).bind(app.canvas)
  app.ticker.add((time) => campaign.update(time.deltaMS / 1_000))
  // Dev-only handle for capture scripts that step frames by hand.
  const vacuum = { app, game, campaign }
  if (import.meta.env.DEV) Object.assign(window, { vacuum })
  app.renderer.on("resize", (width, height) => campaign.resize(width, height))
})()
