export interface Entity {
  // the game loop will call this for you. Calculate logic based on the time elapsed since game start
  update(deltaSeconds: number): void
}
