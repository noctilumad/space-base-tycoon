import { Container } from "pixi.js"
import { ARMY_MAN_MARCH } from "./constants/sounds"
import { Radar } from "./entities/placeables/radar"
import { Spaceman } from "./entities/spaceman"
import { TileMap } from "./map"
import { SoundPlayer } from "./sound"

/** Most spacemen a single radar station has out at once. */
export const MAX_SPACEMEN_PER_STATION = 4
/** Seconds between spawn attempts at a station: MIN + random × RANGE. */
const SPAWN_MIN = 0.6
const SPAWN_RANGE = 7
/** Seconds between march stomps while astronauts walk (120 bpm). */
export const MARCH_BEAT = 0.25

/** Crew sent out of radar stations to roam, and let back in when done. */
export class Crew {
  /** Everyone currently out of their station. */
  readonly spacemen: Spaceman[] = []
  /** Seconds until each radar station next tries to send someone out. */
  private readonly spawnTimers = new Map<Radar, number>()
  /** Seconds until the next march stomp; 0 means stomp on the next step. */
  private marchTimer = 0

  constructor(
    private readonly map: TileMap,
    /** Depth-sorted layer that spacemen sprites are added to. */
    private readonly layer: Container,
    private readonly random: () => number,
    private readonly sound: SoundPlayer,
  ) {}

  /**
   * Send crew out of finished radar stations, move them, and let
   * returnees in.
   */
  update(deltaSeconds: number): void {
    for (const station of this.map.buildings) {
      if (station instanceof Radar && station.isComplete) {
        this.tickStation(station, deltaSeconds)
      }
    }
    for (const s of this.spacemen) s.think(this.map, deltaSeconds)
    for (let i = this.spacemen.length - 1; i >= 0; i--) {
      if (this.spacemen[i].state !== "home") continue
      this.spacemen[i].sprite.destroy()
      this.spacemen.splice(i, 1)
    }
    this.updateMarch(deltaSeconds)
  }

  /** Stop anyone whose route now crosses an unwalkable tile. */
  rerouteBlocked(): void {
    for (const s of this.spacemen) {
      if (s.remainingPath.some((t) => !this.map.isWalkable(t.x, t.y))) {
        s.setPath([s.pathStart])
      }
    }
  }

  /** A station is gone: its crew have nowhere to return, so remove them. */
  disband(station: Radar): void {
    this.spawnTimers.delete(station)
    for (let i = this.spacemen.length - 1; i >= 0; i--) {
      if (this.spacemen[i].station !== station) continue
      this.spacemen[i].sprite.destroy()
      this.spacemen.splice(i, 1)
    }
  }

  /** Count down a station's spawn timer, sending someone out when it ends. */
  private tickStation(station: Radar, deltaSeconds: number): void {
    const left = (this.spawnTimers.get(station) ?? 0) - deltaSeconds
    if (left > 0) {
      this.spawnTimers.set(station, left)
      return
    }
    this.spawnTimers.set(station, SPAWN_MIN + this.random() * SPAWN_RANGE)
    const out = this.spacemen.filter((s) => s.station === station).length
    const doors = this.map.doorsOf(station)
    if (out >= MAX_SPACEMEN_PER_STATION || doors.length === 0) return
    const door = doors[Math.floor(this.random() * doors.length)]
    const spaceman = new Spaceman(station, door, this.random)
    this.spacemen.push(spaceman)
    this.layer.addChild(spaceman.sprite)
  }

  /**
   * One shared beat for all walking astronauts, so a crowd marches in
   * step rather than clattering. It pauses when nobody walks and restarts
   * on the first step.
   */
  private updateMarch(deltaSeconds: number): void {
    if (!this.spacemen.some((s) => s.isMoving)) {
      this.marchTimer = 0
      return
    }
    this.marchTimer -= deltaSeconds
    if (this.marchTimer > 0) return
    this.sound.playSound(ARMY_MAN_MARCH)
    // Reset rather than accumulate, so a long frame can't queue up stomps.
    this.marchTimer = MARCH_BEAT
  }
}
