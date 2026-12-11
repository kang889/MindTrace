import Phaser from 'phaser'
import { height, width } from './world/grid'
import type { RoomScene } from './scenes/Room'

export function startGame(parent: HTMLElement, scene: RoomScene) {
  return new Phaser.Game({
    type: Phaser.AUTO,
    width,
    height,
    parent,
    backgroundColor: '#151c23',
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    banner: false,
    input: { keyboard: false, gamepad: false },
    audio: { noAudio: true },
    scene: [scene],
  })
}
