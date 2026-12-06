import { describe, expect, it, vi } from "vitest"
import { ART_CONFIG } from "../art/art-config"
import { Dock } from "./dock"

function newDock() {
  const actions = { select: vi.fn(), rotate: vi.fn(), deploy: vi.fn() }
  const dock = new Dock(ART_CONFIG, actions)
  const buttons = [...dock.element.querySelectorAll("button")]
  const button = (text: string) =>
    buttons.find((each) => each.textContent?.includes(text))
  return { dock, actions, buttons, button }
}

describe("Dock", () => {
  it("has a button per robot with its icon, name, area and hotkey", () => {
    const { buttons } = newDock()
    expect(buttons.map((button) => button.textContent)).toEqual([
      "Rotate",
      "Deploy",
      "Dust Buster2×21",
      "Grit Gulper1×32",
      "Moon Mop1×33",
      "Toy Grabber1×14",
      "Grav-Lift2×25",
      "Space Buffer3×36",
    ])
    expect(buttons[2].querySelector("img")?.getAttribute("src")).toBe(
      `${import.meta.env.BASE_URL}assets/vacuum/vacuum/canister-idle.svg`,
    )
  })

  it("asks the game to select, rotate and deploy", () => {
    const { actions, button } = newDock()
    button("Moon Mop")?.click()
    button("Rotate")?.click()
    button("Deploy")?.click()
    expect(actions.select).toHaveBeenCalledWith("mop")
    expect(actions.rotate).toHaveBeenCalled()
    expect(actions.deploy).toHaveBeenCalled()
  })

  it("marks the selected robot and shows only the buttons that apply", () => {
    const { dock, button } = newDock()
    dock.update({ selected: "mop", hint: "Try the mop", canDeploy: false })
    expect(button("Moon Mop")?.getAttribute("aria-pressed")).toBe("true")
    expect(button("Dust Buster")?.getAttribute("aria-pressed")).toBe("false")
    expect(button("Rotate")?.hidden).toBe(false)
    expect(button("Deploy")?.hidden).toBe(true)
    expect(dock.element.querySelector("[role=status]")?.textContent).toBe(
      "Try the mop",
    )

    dock.update({ selected: "vacuum", hint: null, canDeploy: true })
    expect(button("Rotate")?.hidden).toBe(true)
    expect(button("Deploy")?.hidden).toBe(false)
    expect(dock.element.querySelector("[role=status]")?.textContent).toBe("")
  })
})
