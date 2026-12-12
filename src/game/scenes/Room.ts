import Phaser from 'phaser'
import type { RoomObject } from '../../content/maps'
import type { Prop } from '../../engine/types'
import type { RoomBridge, WorldView } from '../bridge'
import { canWalk, center, directions, distance, offset, point } from '../world/grid'
import type { Direction } from '../world/grid'

const spriteIndex: Record<Prop, number> = {
  sign: 0, body: 1, exit: 2, chest: 3, update: 4, base: 5, descend: 6, return: 7, rune: 8,
}
const directionColumn: Record<Direction, number> = { down: 0, up: 1, left: 2, right: 3 }
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const asset = (path: string) => `${import.meta.env.BASE_URL}assets/${path}`

export class RoomScene extends Phaser.Scene {
  private player?: Phaser.GameObjects.Sprite
  private shadow?: Phaser.GameObjects.Ellipse
  private markers?: Phaser.GameObjects.Graphics
  private effect?: Phaser.GameObjects.Rectangle
  private propLayer?: Phaser.GameObjects.Container
  private position = point(3, 9)
  private facing: Direction = 'down'
  private held?: Direction
  private moving = false
  private nextMoveAt = 0
  private queuedMove?: Direction
  private interactOnArrival = false
  private target?: RoomObject
  private view: WorldView
  private stepCount = 0

  constructor(private readonly folder: string, private readonly bridge: RoomBridge) {
    super('Room')
    this.view = bridge.initial()
  }

  preload() {
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, this.bridge.error)
    this.load.image('room', asset(`${this.folder}/room.png`))
    this.load.spritesheet('player', asset('common/hero.png'), { frameWidth: 16, frameHeight: 16 })
    this.load.spritesheet('props', asset('common/props.png'), { frameWidth: 16, frameHeight: 16 })
  }

  create() {
    if (!['room', 'player', 'props'].every((name) => this.textures.exists(name))) return
    this.add.image(0, 0, 'room').setOrigin(0)
    this.propLayer = this.add.container(0, 0).setDepth(2)
    this.markers = this.add.graphics().setDepth(1)
    this.shadow = this.add.ellipse(0, 0, 11, 5, 0x141921, 0.55).setDepth(3)
    this.player = this.add.sprite(0, 0, 'player', 0).setDepth(4)
    this.view = this.bridge.initial()
    this.position = this.view.room.spawn
    this.placePlayer()
    this.drawObjects()
    this.bridge.ready()
  }

  update() {
    if (this.held && !this.moving && performance.now() >= this.nextMoveAt) this.move(this.held)
  }

  hold(direction?: Direction) {
    this.held = direction
  }

  steer(direction: Direction) {
    this.hold(direction)
    if (!this.moving) this.move(direction)
  }

  clearInput() {
    this.hold()
    this.queuedMove = undefined
    this.interactOnArrival = false
  }

  refreshScale() {
    if (this.player) this.scale.refresh()
  }

  sync(view: WorldView) {
    const previous = this.view
    this.view = view
    if (!this.player) return
    if (view.blocked) this.clearInput()
    if (previous.revision === view.revision && previous.runId === view.runId) return

    const target = previous.room.objects.find((object) => object.id === view.action?.choiceId)
    const changedFrame = previous.frameId && view.frameId && previous.frameId !== view.frameId
    const restart = previous.runId !== view.runId || previous.variantId !== view.variantId
    const roomChanged = previous.room !== view.room
    if (restart || changedFrame || !canWalk(this.position, view.room.blocked, view.room.objects)) {
      this.stopMotion()
      const landing = point(12, 8)
      this.position = !restart && changedFrame && canWalk(landing, view.room.blocked, view.room.objects) ? landing : view.room.spawn
      this.placePlayer()
    }
    if (roomChanged || restart) this.drawObjects()
    else if (previous.previewChoiceId !== view.previewChoiceId) this.updateTarget()
    if (view.action && view.action !== previous.action && target) this.pulse(target, view.action.correct)
  }

  private placePlayer() {
    this.player?.setPosition(center(this.position.x), center(this.position.y) - 2).setFrame(directionColumn[this.facing])
    this.shadow?.setPosition(center(this.position.x), center(this.position.y) + 5)
  }

  private stopMotion() {
    if (this.player) this.tweens.killTweensOf(this.player)
    if (this.shadow) this.tweens.killTweensOf(this.shadow)
    this.moving = false
    this.nextMoveAt = 0
    this.clearInput()
  }

  private drawObjects() {
    this.propLayer?.removeAll(true)
    for (const object of this.view.room.objects) {
      const { x, y } = object
      const sprite = this.add.image(center(x), center(y) - 1, 'props', spriteIndex[object.prop])
      sprite.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.select(object))
      this.propLayer?.add(sprite)
    }
    this.updateTarget()
  }

  private updateTarget() {
    const adjacent = this.view.room.objects.filter((object) => distance(this.position, object) === 1)
      .sort((left, right) => left.id.localeCompare(right.id))
    const facing = offset(this.position, directions[this.facing])
    const target = adjacent.find((object) => distance(object, facing) === 0) ?? adjacent[0]
    if (target?.id !== this.target?.id || target?.label !== this.target?.label) this.bridge.nearby(target)
    this.target = target
    this.markers?.clear()
    for (const object of this.view.room.objects) {
      const selected = object === target
      const preview = object.id === this.view.previewChoiceId
      this.markers?.fillStyle(0x161b24, 0.9).fillRect(object.x * 16 - 1, object.y * 16 - 1, 18, 18)
      this.markers?.lineStyle(preview ? 2 : 1, preview ? 0x8ed5ac : selected ? 0xf2d58a : 0xd2c7b2, preview || selected ? 1 : 0.73)
        .strokeRect(object.x * 16 - 1, object.y * 16 - 1, 18, 18)
    }
  }

  move(direction: Direction) {
    if (!this.player || !this.shadow || this.view.blocked) return
    if (this.moving) {
      this.queuedMove = direction
      return
    }
    this.facing = direction
    const next = offset(this.position, directions[direction])
    if (!canWalk(next, this.view.room.blocked, this.view.room.objects)) {
      this.player.setFrame(directionColumn[direction])
      this.updateTarget()
      return
    }

    this.position = next
    if (reducedMotion()) {
      this.placePlayer()
      this.updateTarget()
      this.nextMoveAt = performance.now() + 105
      return
    }
    this.moving = true
    this.stepCount++
    this.player.setFrame(directionColumn[direction] + (this.stepCount % 2 === 0 ? 4 : 8))
    const x = center(next.x)
    const y = center(next.y)
    this.tweens.add({ targets: this.shadow, x, y: y + 5, duration: 115 })
    this.tweens.add({
      targets: this.player, x, y: y - 2, duration: 115,
      onComplete: () => {
        this.moving = false
        this.player?.setFrame(directionColumn[this.facing])
        this.updateTarget()
        if (this.interactOnArrival) {
          this.interactOnArrival = false
          this.interact()
        } else if (this.queuedMove) {
          const queued = this.queuedMove
          this.queuedMove = undefined
          this.move(queued)
        }
      },
    })
  }

  interact() {
    if (this.view.blocked || !this.player) return
    if (this.moving) {
      this.interactOnArrival = true
      this.queuedMove = undefined
      return
    }
    if (this.target) this.select(this.target)
    else this.bridge.message('Move next to a marked object to interact.')
  }

  private select(object: RoomObject) {
    if (this.moving || this.view.blocked) return
    if (distance(this.position, object) !== 1) {
      this.bridge.message('Move next to this object.')
      return
    }
    this.bridge.commit({ id: object.id, runId: this.view.runId, revision: this.view.revision })
  }

  private pulse(object: RoomObject, correct: boolean) {
    if (reducedMotion()) return
    if (this.effect) {
      this.tweens.killTweensOf(this.effect)
      this.effect.destroy()
    }
    const border = this.add.rectangle(center(object.x), center(object.y), 20, 20)
      .setStrokeStyle(2, correct ? 0x8ed5ac : 0xffb4aa).setDepth(5)
    this.effect = border
    this.tweens.add({
      targets: border, alpha: 0, scale: 1.2, duration: 230,
      onComplete: () => {
        border.destroy()
        this.effect = undefined
      },
    })
  }
}
