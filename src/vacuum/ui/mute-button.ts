/**
 * A button that mutes and unmutes every sound. It shares the
 * tycoon's audio settings, so the choice is saved and the M key agrees.
 */
import type { AudioSettings } from "../../audioSettings"

export function makeMuteButton(settings: AudioSettings): HTMLButtonElement {
  const button = document.createElement("button")
  button.type = "button"
  button.className = "hud-mute"
  const sync = () => {
    button.textContent = settings.muted ? "Unmute" : "Mute"
    button.setAttribute(
      "aria-label",
      settings.muted ? "Unmute sounds" : "Mute sounds",
    )
  }
  button.addEventListener("click", () => settings.toggleMute())
  settings.onChange(sync)
  sync()
  return button
}
