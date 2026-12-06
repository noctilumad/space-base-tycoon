import { describe, expect, it } from "vitest"
import { AudioSettings } from "../../audioSettings"
import { makeMuteButton } from "./mute-button"

describe("makeMuteButton", () => {
  it("toggles mute and says what a press will do", () => {
    const settings = new AudioSettings(null)
    const button = makeMuteButton(settings)
    expect(button.getAttribute("aria-label")).toBe("Mute sounds")
    button.click()
    expect(settings.muted).toBe(true)
    expect(button.getAttribute("aria-label")).toBe("Unmute sounds")
    settings.toggleMute()
    expect(button.getAttribute("aria-label")).toBe("Mute sounds")
  })
})
