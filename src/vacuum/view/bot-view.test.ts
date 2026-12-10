import { describe, expect, it } from "vitest"
import { gridToWorld } from "../../iso"
import { CleanerBot, DROP_SECONDS } from "../bot"
import { CLEANERS } from "../cleaners"
import { FloorMap } from "../floor"
import { BOT_SCALE, BotView, DROP_HEIGHT, dropHeight } from "./bot-view"

function deploy() {
  const tiles = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
  ]
  const bot = new CleanerBot(CLEANERS.mop, tiles, new FloorMap(2, 2), () => {})
  const botView = new BotView(bot)
  const [beam, shadow, sprite] = botView.view.children
  return { bot, botView, beam, shadow, sprite }
}

describe("dropHeight", () => {
  it("falls from the drop height to the ground, then bounces once", () => {
    expect(dropHeight(0)).toBe(DROP_HEIGHT)
    expect(dropHeight(0.75)).toBe(0)
    expect(dropHeight(0.875)).toBeGreaterThan(5)
    expect(dropHeight(1)).toBeCloseTo(0)
  })
})

describe("BotView", () => {
  it("falls from orbit with its shadow growing under it", () => {
    const { botView, shadow, sprite } = deploy()
    expect(sprite.label).toBe("vacuum/mop/idle")
    expect(sprite.y).toBe(-DROP_HEIGHT)
    expect(shadow.scale.x).toBeCloseTo(0.3)
    expect(botView.view.position).toMatchObject(gridToWorld(0.5, 0.5))
    expect(botView.view.scale.x).toBe(BOT_SCALE)
  })

  it("follows the robot and faces the way it drives", () => {
    const { bot, botView, sprite } = deploy()
    bot.update(DROP_SECONDS + 0.2)
    botView.update(0.2)
    expect(botView.view.x).toBeGreaterThan(0)
    expect(sprite.scale.x).toBe(1)
    bot.update(0.5)
    botView.update(0.5)
    expect(sprite.scale.x).toBe(-1)
    expect(botView.view.zIndex).toBeCloseTo(bot.position.x + bot.position.y)
  })

  it("beams up, fading away, and hides when done", () => {
    const { bot, botView, beam, sprite } = deploy()
    bot.update(DROP_SECONDS + 1.1)
    botView.update(0)
    expect(bot.phase).toBe("leaving")
    expect(beam.visible).toBe(true)
    expect(sprite.alpha).toBeLessThan(1)
    expect(sprite.y).toBeLessThan(0)
    bot.update(1)
    botView.update(1)
    expect(botView.view.visible).toBe(false)
  })
})
