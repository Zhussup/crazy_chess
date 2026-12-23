import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { findKing, isKingInCheck } from '../engine/board'
import type { GameState, Piece, Pos } from '../engine/types'
import type { Theme } from './theme'

interface Props {
  game: GameState
  orientation: 'w' | 'b'
  selected: Pos | null
  moveSquares: Pos[]
  targetSquares: Pos[]
  lastMove: { from: Pos; to: Pos } | null
  onSquare: (p: Pos) => void
  theme: Theme
}

interface PieceEntry {
  group: THREE.Group
  target: THREE.Vector3
  key: string
}

/** Общие материалы: цвета задаёт тема, меняются на лету. */
interface Mats {
  white: THREE.MeshStandardMaterial
  black: THREE.MeshStandardMaterial
  /** Детали на белой фигуре (цвет чёрных) и на чёрной (цвет белых) */
  detailOnWhite: THREE.MeshStandardMaterial
  detailOnBlack: THREE.MeshStandardMaterial
  faceCreeperW: THREE.MeshStandardMaterial
  faceCreeperB: THREE.MeshStandardMaterial
  faceCubeW: THREE.MeshStandardMaterial
  faceCubeB: THREE.MeshStandardMaterial
  tileLight: THREE.MeshStandardMaterial
  tileDark: THREE.MeshStandardMaterial
  frame: THREE.MeshStandardMaterial
  floor: THREE.MeshStandardMaterial
}

interface SceneCtx {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  controls: OrbitControls
  boardGroup: THREE.Group
  piecesGroup: THREE.Group
  highlights: THREE.Group
  pieces: Map<string, PieceEntry>
  mats: Mats
  textures: THREE.Texture[]
  raf: number
  onSquare: (p: Pos) => void
}

const tileX = (c: number) => c - 3.5
const tileZ = (r: number) => r - 3.5

function faceTexture(kind: 'creeper' | 'cube', bodyHex: string, inkHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const g = canvas.getContext('2d')!
  g.fillStyle = bodyHex
  g.fillRect(0, 0, 64, 64)
  g.fillStyle = inkHex
  if (kind === 'creeper') {
    g.fillRect(12, 14, 14, 14)
    g.fillRect(38, 14, 14, 14)
    g.fillRect(24, 30, 16, 10)
    g.fillRect(18, 38, 28, 12)
    g.fillStyle = bodyHex
    g.fillRect(26, 46, 12, 6)
  } else {
    g.strokeStyle = inkHex
    g.lineWidth = 4
    g.strokeRect(10, 10, 44, 44)
    g.fillRect(18, 20, 9, 9)
    g.fillRect(37, 20, 9, 9)
    g.fillRect(18, 38, 28, 6)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.magFilter = THREE.NearestFilter
  return tex
}

const std = (roughness = 0.55, metalness = 0.05) =>
  new THREE.MeshStandardMaterial({ color: 0xffffff, roughness, metalness })

function buildMaterials(): Mats {
  return {
    white: std(0.45),
    black: std(0.45),
    detailOnWhite: std(0.4),
    detailOnBlack: std(0.4),
    faceCreeperW: std(0.6),
    faceCreeperB: std(0.6),
    faceCubeW: std(0.5),
    faceCubeB: std(0.5),
    tileLight: std(0.9),
    tileDark: std(0.9),
    frame: std(0.7),
    floor: std(1),
  }
}

/** Перекрашивает сцену под тему. Текстуры лиц пересоздаются. */
function applyThemeToScene(ctx: SceneCtx, theme: Theme): void {
  const m = ctx.mats
  m.white.color.set(theme.pieceLight)
  m.black.color.set(theme.pieceDark)
  m.detailOnWhite.color.set(theme.pieceDark)
  m.detailOnBlack.color.set(theme.pieceLight)
  m.tileLight.color.set(theme.boardLight)
  m.tileDark.color.set(theme.boardDark)
  m.frame.color.set(theme.line)
  m.floor.color.set(theme.bg)

  ctx.textures.forEach((t) => t.dispose())
  const faces: [THREE.MeshStandardMaterial, 'creeper' | 'cube', string, string][] = [
    [m.faceCreeperW, 'creeper', theme.pieceLight, theme.pieceDark],
    [m.faceCreeperB, 'creeper', theme.pieceDark, theme.pieceLight],
    [m.faceCubeW, 'cube', theme.pieceLight, theme.pieceDark],
    [m.faceCubeB, 'cube', theme.pieceDark, theme.pieceLight],
  ]
  ctx.textures = faces.map(([mat, kind, body, ink]) => {
    const tex = faceTexture(kind, body, ink)
    mat.map = tex
    mat.needsUpdate = true
    return tex
  })
}

function addMesh(
  group: THREE.Group,
  geometry: THREE.BufferGeometry,
  material: THREE.Material | THREE.Material[],
  x: number, y: number, z: number,
  rot?: [number, number, number],
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2])
  mesh.castShadow = true
  mesh.receiveShadow = true
  group.add(mesh)
  return mesh
}

function createPieceMesh(piece: Piece, m: Mats): THREE.Group {
  const group = new THREE.Group()
  group.scale.setScalar(1.12)
  const white = piece.color === 'w'
  const body = white ? m.white : m.black
  const detail = white ? m.detailOnWhite : m.detailOnBlack

  if (piece.type !== 'car') {
    addMesh(group, new THREE.CylinderGeometry(0.36, 0.38, 0.1, 24), body, 0, 0.05, 0)
  }

  switch (piece.type) {
    case 'p':
      addMesh(group, new THREE.CylinderGeometry(0.12, 0.24, 0.4, 20), body, 0, 0.3, 0)
      addMesh(group, new THREE.SphereGeometry(0.16, 20, 16), body, 0, 0.58, 0)
      break
    case 'r':
      addMesh(group, new THREE.CylinderGeometry(0.23, 0.28, 0.5, 20), body, 0, 0.31, 0)
      addMesh(group, new THREE.CylinderGeometry(0.29, 0.29, 0.09, 20), body, 0, 0.6, 0)
      for (const [dx, dz] of [[-0.19, 0], [0.19, 0], [0, -0.19], [0, 0.19]]) {
        addMesh(group, new THREE.BoxGeometry(0.1, 0.15, 0.1), body, dx, 0.71, dz)
      }
      break
    case 'n':
      addMesh(group, new THREE.CylinderGeometry(0.2, 0.28, 0.36, 20), body, 0, 0.24, 0)
      addMesh(group, new THREE.BoxGeometry(0.26, 0.34, 0.46), body, 0, 0.52, 0.02, [-0.3, 0, 0])
      addMesh(group, new THREE.BoxGeometry(0.18, 0.16, 0.2), body, 0, 0.62, 0.26, [-0.2, 0, 0])
      addMesh(group, new THREE.BoxGeometry(0.07, 0.18, 0.07), body, 0.09, 0.7, -0.06, [-0.3, 0, 0.1])
      addMesh(group, new THREE.BoxGeometry(0.07, 0.18, 0.07), body, -0.09, 0.7, -0.06, [-0.3, 0, -0.1])
      break
    case 'b':
      addMesh(group, new THREE.CylinderGeometry(0.2, 0.22, 0.06, 20), body, 0, 0.16, 0)
      addMesh(group, new THREE.ConeGeometry(0.24, 0.56, 20), body, 0, 0.42, 0)
      addMesh(group, new THREE.SphereGeometry(0.09, 16, 12), detail, 0, 0.73, 0)
      break
    case 'q':
      addMesh(group, new THREE.CylinderGeometry(0.17, 0.28, 0.44, 20), body, 0, 0.28, 0)
      addMesh(group, new THREE.SphereGeometry(0.19, 20, 16), body, 0, 0.57, 0)
      addMesh(group, new THREE.TorusGeometry(0.16, 0.03, 8, 24), detail, 0, 0.72, 0, [Math.PI / 2, 0, 0])
      addMesh(group, new THREE.SphereGeometry(0.05, 12, 8), detail, 0, 0.8, 0)
      break
    case 'k':
      addMesh(group, new THREE.CylinderGeometry(0.2, 0.29, 0.48, 20), body, 0, 0.3, 0)
      addMesh(group, new THREE.SphereGeometry(0.18, 20, 16), body, 0, 0.6, 0)
      addMesh(group, new THREE.BoxGeometry(0.07, 0.24, 0.07), detail, 0, 0.8, 0)
      addMesh(group, new THREE.BoxGeometry(0.2, 0.07, 0.07), detail, 0, 0.84, 0)
      break
    case 'archer':
      addMesh(group, new THREE.ConeGeometry(0.24, 0.5, 16), body, 0, 0.32, 0)
      addMesh(group, new THREE.SphereGeometry(0.11, 16, 12), body, 0, 0.64, 0)
      addMesh(group, new THREE.TorusGeometry(0.24, 0.028, 8, 20, Math.PI * 1.15), detail, 0.26, 0.42, 0.06, [0, Math.PI / 2, 0.5])
      break
    case 'creeper': {
      const face = white ? m.faceCreeperW : m.faceCreeperB
      addMesh(group, new THREE.BoxGeometry(0.6, 0.6, 0.6), [body, body, body, body, face, body], 0, 0.42, 0)
      break
    }
    case 'tower':
      addMesh(group, new THREE.BoxGeometry(0.58, 0.6, 0.58), body, 0, 0.4, 0)
      for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
        addMesh(group, new THREE.BoxGeometry(0.14, 0.16, 0.14), body, dx, 0.78, dz)
      }
      addMesh(group, new THREE.BoxGeometry(0.16, 0.24, 0.02), detail, 0, 0.22, 0.3)
      break
    case 'soldier':
      addMesh(group, new THREE.CylinderGeometry(0.15, 0.18, 0.2, 14), body, 0, 0.18, 0)
      addMesh(group, new THREE.SphereGeometry(0.13, 16, 12), body, 0, 0.38, 0)
      addMesh(group, new THREE.BoxGeometry(0.16, 0.2, 0.04), detail, 0, 0.3, 0.17)
      break
    case 'cube': {
      const face = white ? m.faceCubeW : m.faceCubeB
      addMesh(group, new THREE.BoxGeometry(0.52, 0.52, 0.52), [body, body, body, body, face, body], 0, 0.36, 0)
      break
    }
    case 'car':
      // Корпус, кабина, колёса — машина стоит вдоль горизонтали
      addMesh(group, new THREE.BoxGeometry(0.82, 0.16, 0.42), body, 0, 0.16, 0)
      addMesh(group, new THREE.BoxGeometry(0.42, 0.14, 0.36), detail, -0.04, 0.31, 0)
      addMesh(group, new THREE.BoxGeometry(0.08, 0.05, 0.44), body, -0.4, 0.27, 0)
      for (const [dx, dz] of [[-0.26, 0.22], [0.26, 0.22], [-0.26, -0.22], [0.26, -0.22]]) {
        addMesh(group, new THREE.CylinderGeometry(0.1, 0.1, 0.07, 14), detail, dx, 0.1, dz, [Math.PI / 2, 0, 0])
      }
      break
    default:
      break
  }
  return group
}

/** Освобождает геометрию; материалы общие и живут до размонтирования. */
function disposeGeometries(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (mesh.geometry) mesh.geometry.dispose()
  })
}

function rebuildHighlights(ctx: SceneCtx, props: Props): void {
  const group = ctx.highlights
  while (group.children.length) {
    const child = group.children.pop() as THREE.Mesh
    child.geometry.dispose()
    ;(child.material as THREE.Material).dispose()
  }
  const accent = new THREE.Color(props.theme.accent)
  const basic = (opacity: number) =>
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide })
  const lay = (mesh: THREE.Mesh, p: Pos, y: number) => {
    mesh.rotation.x = -Math.PI / 2
    mesh.position.set(tileX(p.c), y, tileZ(p.r))
    group.add(mesh)
  }
  const plane = (p: Pos, size: number, opacity: number, y: number) =>
    lay(new THREE.Mesh(new THREE.PlaneGeometry(size, size), basic(opacity)), p, y)
  // Квадратная рамка: кольцо из 4 сегментов, повёрнутое на 45°
  const frame = (p: Pos, half: number, width: number, opacity: number, y: number) => {
    const geo = new THREE.RingGeometry((half - width) * Math.SQRT2, half * Math.SQRT2, 4, 1, Math.PI / 4)
    lay(new THREE.Mesh(geo, basic(opacity)), p, y)
  }

  const g = props.game
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = g.board[r][c]
      if (p?.type !== 'tower' || (p.towerTurns ?? 0) <= 0) continue
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          const rr = r + dr, cc = c + dc
          if (rr < 0 || rr > 7 || cc < 0 || cc > 7) continue
          plane({ r: rr, c: cc }, 0.97, 0.08, 0.004)
        }
    }
  if (props.lastMove) {
    plane(props.lastMove.from, 0.97, 0.12, 0.006)
    plane(props.lastMove.to, 0.97, 0.18, 0.006)
  }
  const frozen = new Set(g.effects.filter((e) => e.kind === 'frozen').map((e) => (e.kind === 'frozen' ? e.pieceId : '')))
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = g.board[r][c]
      if (p && frozen.has(p.id)) {
        frame({ r, c }, 0.46, 0.05, 0.95, 0.012)
        frame({ r, c }, 0.36, 0.03, 0.95, 0.012)
      }
    }
  for (const p of props.targetSquares) {
    plane(p, 0.97, 0.2, 0.008)
    frame(p, 0.48, 0.04, 0.9, 0.01)
  }
  for (const p of props.moveSquares) {
    if (g.board[p.r][p.c]) frame(p, 0.48, 0.07, 0.9, 0.01)
    else plane(p, 0.22, 0.8, 0.01)
  }
  if (props.selected) frame(props.selected, 0.48, 0.08, 1, 0.014)
  const color = g.sides[g.turn]
  const king = findKing(g.board, color)
  if (king && isKingInCheck(g.board, color)) {
    plane(king, 0.97, 0.35, 0.016)
    frame(king, 0.48, 0.08, 1, 0.018)
  }
}

export function Board3D(props: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const ctxRef = useRef<SceneCtx | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      setFailed(true)
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    host.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120)
    camera.position.set(0, 12.2, 10.6)
    camera.lookAt(0, 0, 0.15)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, 0, 0.15)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.enablePan = false
    controls.minDistance = 9
    controls.maxDistance = 26
    controls.minPolarAngle = 0.15
    controls.maxPolarAngle = Math.PI * 0.46
    controls.update()

    // Нейтральный белый свет — чтобы цвета темы не искажались
    scene.add(new THREE.HemisphereLight(0xffffff, 0x808080, 1.6))
    const sun = new THREE.DirectionalLight(0xffffff, 1.9)
    sun.position.set(6, 14, 8)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 })
    sun.shadow.bias = -0.0005
    scene.add(sun)

    const boardGroup = new THREE.Group()
    scene.add(boardGroup)
    const piecesGroup = new THREE.Group()
    boardGroup.add(piecesGroup)
    const highlights = new THREE.Group()
    boardGroup.add(highlights)

    const mats = buildMaterials()

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), mats.floor)
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.36
    floor.receiveShadow = true
    scene.add(floor)

    const frame = new THREE.Mesh(new THREE.BoxGeometry(8.3, 0.24, 8.3), mats.frame)
    frame.position.y = -0.22
    frame.receiveShadow = true
    frame.castShadow = true
    boardGroup.add(frame)

    const tileGeo = new THREE.BoxGeometry(1, 0.1, 1)
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        const tile = new THREE.Mesh(tileGeo, (r + c) % 2 === 0 ? mats.tileLight : mats.tileDark)
        tile.position.set(tileX(c), -0.05, tileZ(r))
        tile.receiveShadow = true
        boardGroup.add(tile)
      }

    // Невидимая плоскость для кликов: попадает всегда, даже в шов между клетками
    const hitPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 8),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    )
    hitPlane.rotation.x = -Math.PI / 2
    hitPlane.position.y = 0.002
    boardGroup.add(hitPlane)

    const raycaster = new THREE.Raycaster()
    let downX = 0
    let downY = 0
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX
      downY = e.clientY
    }
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return
      const rect = renderer.domElement.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      )
      raycaster.setFromCamera(ndc, camera)
      const hits = raycaster.intersectObject(hitPlane, false)
      if (!hits.length) return
      const local = boardGroup.worldToLocal(hits[0].point.clone())
      const c = Math.floor(local.x + 4)
      const r = Math.floor(local.z + 4)
      if (r >= 0 && r < 8 && c >= 0 && c < 8) ctxRef.current?.onSquare({ r, c })
    }
    const onContext = (e: Event) => e.preventDefault()
    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointerup', onPointerUp)
    renderer.domElement.addEventListener('contextmenu', onContext)

    const resize = () => {
      const w = host.clientWidth || 640
      const h = host.clientHeight || w
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    observer?.observe(host)

    const ctx: SceneCtx = {
      renderer, scene, camera, controls, boardGroup, piecesGroup, highlights,
      pieces: new Map(), mats, textures: [], raf: 0, onSquare: props.onSquare,
    }
    ctxRef.current = ctx
    applyThemeToScene(ctx, props.theme)

    const animate = () => {
      ctx.raf = requestAnimationFrame(animate)
      controls.update()
      for (const entry of ctx.pieces.values()) entry.group.position.lerp(entry.target, 0.2)
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(ctx.raf)
      observer?.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      renderer.domElement.removeEventListener('contextmenu', onContext)
      for (const entry of ctx.pieces.values()) disposeGeometries(entry.group)
      disposeGeometries(boardGroup)
      disposeGeometries(floor)
      Object.values(mats).forEach((m) => m.dispose())
      ctx.textures.forEach((t) => t.dispose())
      controls.dispose()
      renderer.dispose()
      host.removeChild(renderer.domElement)
      ctxRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Тема
  useEffect(() => {
    const ctx = ctxRef.current
    if (ctx) applyThemeToScene(ctx, props.theme)
  }, [props.theme])

  // Фигуры, ориентация, подсветка
  useEffect(() => {
    const ctx = ctxRef.current
    if (!ctx) return
    ctx.onSquare = props.onSquare
    ctx.boardGroup.rotation.y = props.orientation === 'w' ? 0 : Math.PI

    const alive = new Set<string>()
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        const piece = props.game.board[r][c]
        if (!piece) continue
        alive.add(piece.id)
        const key = `${piece.color}${piece.type}`
        let entry = ctx.pieces.get(piece.id)
        if (entry && entry.key !== key) {
          ctx.piecesGroup.remove(entry.group)
          disposeGeometries(entry.group)
          ctx.pieces.delete(piece.id)
          entry = undefined
        }
        if (!entry) {
          const group = createPieceMesh(piece, ctx.mats)
          group.position.set(tileX(c), 0, tileZ(r))
          ctx.piecesGroup.add(group)
          entry = { group, target: new THREE.Vector3(), key }
          ctx.pieces.set(piece.id, entry)
        }
        entry.target.set(tileX(c), 0, tileZ(r))
      }
    for (const [id, entry] of ctx.pieces) {
      if (alive.has(id)) continue
      ctx.piecesGroup.remove(entry.group)
      disposeGeometries(entry.group)
      ctx.pieces.delete(id)
    }
    rebuildHighlights(ctx, props)
  }, [props.game, props.orientation, props.selected, props.moveSquares, props.targetSquares, props.lastMove, props.onSquare, props.theme])

  if (failed) {
    return (
      <div className="board3d-host board3d-failed">
        WebGL недоступен в этом браузере. Включи аппаратное ускорение или переключись на 2D.
      </div>
    )
  }
  return <div className="board3d-host" ref={hostRef} />
}

export default Board3D
