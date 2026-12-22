import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { findKing, isKingInCheck } from '../engine/board'
import type { GameState, Piece, Pos } from '../engine/types'

interface Props {
  game: GameState
  orientation: 'w' | 'b'
  selected: Pos | null
  moveSquares: Pos[]
  targetSquares: Pos[]
  lastMove: { from: Pos; to: Pos } | null
  onSquare: (p: Pos) => void
}

interface PieceEntry {
  group: THREE.Group
  target: THREE.Vector3
  key: string
}

interface PieceMats {
  white: THREE.MeshStandardMaterial
  black: THREE.MeshStandardMaterial
  whiteBase: THREE.MeshStandardMaterial
  blackBase: THREE.MeshStandardMaterial
  gold: THREE.MeshStandardMaterial
  stoneW: THREE.MeshStandardMaterial
  stoneB: THREE.MeshStandardMaterial
  green: THREE.MeshStandardMaterial
  creeperFace: THREE.MeshStandardMaterial
  cube: THREE.MeshStandardMaterial
  cubeFace: THREE.MeshStandardMaterial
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
  tiles: THREE.Mesh[]
  mats: PieceMats
  raf: number
  onSquare: (p: Pos) => void
  textures: THREE.Texture[]
}

const tileX = (c: number) => c - 3.5
const tileZ = (r: number) => r - 3.5
const world = (r: number, c: number) => new THREE.Vector3(tileX(c), 0, tileZ(r))

function woodTexture(base: string, grainAlpha: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const g = canvas.getContext('2d')!
  g.fillStyle = base
  g.fillRect(0, 0, 128, 128)
  for (let i = 0; i < 34; i++) {
    g.strokeStyle = `rgba(70, 40, 15, ${grainAlpha * (0.4 + Math.random() * 0.6)})`
    g.lineWidth = 0.6 + Math.random() * 1.4
    g.beginPath()
    let y = Math.random() * 128
    g.moveTo(0, y)
    for (let x = 0; x <= 128; x += 8) {
      y += (Math.random() - 0.5) * 3
      g.lineTo(x, y)
    }
    g.stroke()
  }
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(255, 235, 200, ${0.03 + Math.random() * 0.05})`
    g.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 8, 1 + Math.random() * 2)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function creeperTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const g = canvas.getContext('2d')!
  g.fillStyle = '#57a63e'
  g.fillRect(0, 0, 64, 64)
  for (let i = 0; i < 220; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(30,80,20,0.18)' : 'rgba(150,220,120,0.15)'
    g.fillRect(Math.floor(Math.random() * 16) * 4, Math.floor(Math.random() * 16) * 4, 4, 4)
  }
  g.fillStyle = '#16250f'
  g.fillRect(12, 16, 14, 14)
  g.fillRect(38, 16, 14, 14)
  g.fillRect(22, 38, 20, 8)
  g.fillRect(27, 46, 10, 12)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function cubeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const g = canvas.getContext('2d')!
  g.fillStyle = '#2f6fd0'
  g.fillRect(0, 0, 64, 64)
  g.fillStyle = 'rgba(255,255,255,0.12)'
  g.fillRect(0, 0, 64, 6)
  g.fillStyle = '#8fe3ff'
  g.fillRect(14, 20, 12, 12)
  g.fillRect(38, 20, 12, 12)
  g.fillStyle = 'rgba(0,0,0,0.25)'
  g.fillRect(0, 56, 64, 8)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function buildMaterials(): { mats: PieceMats; textures: THREE.Texture[] } {
  const texCreeper = creeperTexture()
  const texCube = cubeTexture()
  const mats: PieceMats = {
    white: new THREE.MeshStandardMaterial({ color: 0xf1e9d6, roughness: 0.35, metalness: 0.1 }),
    black: new THREE.MeshStandardMaterial({ color: 0x2b2d36, roughness: 0.38, metalness: 0.35 }),
    whiteBase: new THREE.MeshStandardMaterial({ color: 0xd8cfb8, roughness: 0.5, metalness: 0.15 }),
    blackBase: new THREE.MeshStandardMaterial({ color: 0x1a1b21, roughness: 0.5, metalness: 0.3 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd9a94c, roughness: 0.28, metalness: 0.75 }),
    stoneW: new THREE.MeshStandardMaterial({ color: 0xc9c4b4, roughness: 0.7, metalness: 0.05 }),
    stoneB: new THREE.MeshStandardMaterial({ color: 0x3a3d46, roughness: 0.7, metalness: 0.1 }),
    green: new THREE.MeshStandardMaterial({ color: 0x57a63e, roughness: 0.6, metalness: 0.05 }),
    creeperFace: new THREE.MeshStandardMaterial({ map: texCreeper, roughness: 0.6 }),
    cube: new THREE.MeshStandardMaterial({ color: 0x2f6fd0, roughness: 0.35, metalness: 0.3 }),
    cubeFace: new THREE.MeshStandardMaterial({ map: texCube, roughness: 0.35, metalness: 0.3 }),
  }
  return { mats, textures: [texCreeper, texCube] }
}

function addMesh(
  group: THREE.Group,
  geometry: THREE.BufferGeometry,
  material: THREE.Material | THREE.Material[],
  x: number,
  y: number,
  z: number,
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

function createPieceMesh(piece: Piece, m: PieceMats): THREE.Group {
  const group = new THREE.Group()
  group.scale.setScalar(1.12)
  const body = piece.color === 'w' ? m.white : m.black
  const base = piece.color === 'w' ? m.whiteBase : m.blackBase
  const stone = piece.color === 'w' ? m.stoneW : m.stoneB

  addMesh(group, new THREE.CylinderGeometry(0.36, 0.4, 0.1, 20), base, 0, 0.05, 0)

  switch (piece.type) {
    case 'p':
      addMesh(group, new THREE.CylinderGeometry(0.12, 0.24, 0.4, 18), body, 0, 0.3, 0)
      addMesh(group, new THREE.SphereGeometry(0.16, 20, 16), body, 0, 0.58, 0)
      break
    case 'r':
      addMesh(group, new THREE.CylinderGeometry(0.23, 0.28, 0.5, 18), body, 0, 0.31, 0)
      addMesh(group, new THREE.CylinderGeometry(0.29, 0.29, 0.09, 18), body, 0, 0.6, 0)
      for (const [dx, dz] of [[-0.19, 0], [0.19, 0], [0, -0.19], [0, 0.19]]) {
        addMesh(group, new THREE.BoxGeometry(0.1, 0.15, 0.1), body, dx, 0.71, dz)
      }
      break
    case 'n':
      addMesh(group, new THREE.CylinderGeometry(0.2, 0.28, 0.36, 18), body, 0, 0.24, 0)
      addMesh(group, new THREE.BoxGeometry(0.26, 0.34, 0.46), body, 0, 0.52, 0.02, [-0.3, 0, 0])
      addMesh(group, new THREE.BoxGeometry(0.18, 0.16, 0.2), body, 0, 0.62, 0.26, [-0.2, 0, 0])
      addMesh(group, new THREE.BoxGeometry(0.07, 0.18, 0.07), body, 0.09, 0.7, -0.06, [-0.3, 0, 0.1])
      addMesh(group, new THREE.BoxGeometry(0.07, 0.18, 0.07), body, -0.09, 0.7, -0.06, [-0.3, 0, -0.1])
      break
    case 'b':
      addMesh(group, new THREE.CylinderGeometry(0.2, 0.22, 0.06, 18), body, 0, 0.16, 0)
      addMesh(group, new THREE.ConeGeometry(0.24, 0.56, 18), body, 0, 0.42, 0)
      addMesh(group, new THREE.SphereGeometry(0.09, 16, 12), body, 0, 0.73, 0)
      break
    case 'q':
      addMesh(group, new THREE.CylinderGeometry(0.17, 0.28, 0.44, 20), body, 0, 0.28, 0)
      addMesh(group, new THREE.SphereGeometry(0.19, 20, 16), body, 0, 0.57, 0)
      addMesh(group, new THREE.TorusGeometry(0.16, 0.03, 8, 20), m.gold, 0, 0.72, 0, [Math.PI / 2, 0, 0])
      addMesh(group, new THREE.SphereGeometry(0.05, 12, 8), m.gold, 0, 0.8, 0)
      break
    case 'k':
      addMesh(group, new THREE.CylinderGeometry(0.2, 0.29, 0.48, 20), body, 0, 0.3, 0)
      addMesh(group, new THREE.SphereGeometry(0.18, 20, 16), body, 0, 0.6, 0)
      addMesh(group, new THREE.BoxGeometry(0.07, 0.24, 0.07), m.gold, 0, 0.8, 0)
      addMesh(group, new THREE.BoxGeometry(0.2, 0.07, 0.07), m.gold, 0, 0.84, 0)
      break
    case 'archer':
      addMesh(group, new THREE.ConeGeometry(0.24, 0.5, 16), body, 0, 0.32, 0)
      addMesh(group, new THREE.SphereGeometry(0.11, 16, 12), body, 0, 0.64, 0)
      addMesh(
        group,
        new THREE.TorusGeometry(0.24, 0.028, 8, 20, Math.PI * 1.15),
        m.gold, 0.26, 0.42, 0.06, [0, Math.PI / 2, 0.5],
      )
      break
    case 'creeper':
      addMesh(
        group,
        new THREE.BoxGeometry(0.6, 0.6, 0.6),
        [m.green, m.green, m.green, m.green, m.creeperFace, m.green],
        0, 0.42, 0,
      )
      break
    case 'tower':
      addMesh(group, new THREE.CylinderGeometry(0.3, 0.34, 0.6, 18), stone, 0, 0.4, 0)
      for (const [dx, dz] of [[-0.19, 0], [0.19, 0], [0, -0.19], [0, 0.19]]) {
        addMesh(group, new THREE.BoxGeometry(0.12, 0.16, 0.12), stone, dx, 0.78, dz)
      }
      addMesh(group, new THREE.BoxGeometry(0.14, 0.22, 0.06), m.gold, 0, 0.42, 0.34)
      break
    case 'soldier':
      addMesh(group, new THREE.CylinderGeometry(0.15, 0.18, 0.2, 14), body, 0, 0.18, 0)
      addMesh(group, new THREE.SphereGeometry(0.13, 16, 12), body, 0, 0.38, 0)
      addMesh(group, new THREE.BoxGeometry(0.16, 0.2, 0.06), m.gold, 0, 0.3, 0.17)
      break
    case 'cube':
      addMesh(
        group,
        new THREE.BoxGeometry(0.52, 0.52, 0.52),
        [m.cube, m.cube, m.cube, m.cube, m.cubeFace, m.cube],
        0, 0.36, 0,
      )
      break
    default:
      break
  }
  return group
}

/** Освобождает только геометрию: материалы фигур общие и живут до размонтирования. */
function disposeGeometries(group: THREE.Object3D): void {
  group.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (mesh.geometry) mesh.geometry.dispose()
  })
}

function rebuildHighlights(ctx: SceneCtx, props: Props): void {
  const group = ctx.highlights
  while (group.children.length) {
    const child = group.children.pop() as THREE.Mesh
    child.geometry.dispose()
    const mat = child.material as THREE.Material
    mat.dispose()
  }

  const addPlane = (p: Pos, color: number, opacity: number, y: number) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.94, 0.94),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
    )
    mesh.rotation.x = -Math.PI / 2
    mesh.position.set(tileX(p.c), y, tileZ(p.r))
    group.add(mesh)
  }
  const addRing = (p: Pos, inner: number, outer: number, color: number, opacity: number, y: number) => {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(inner, outer, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }),
    )
    mesh.rotation.x = -Math.PI / 2
    mesh.position.set(tileX(p.c), y, tileZ(p.r))
    group.add(mesh)
  }
  const addDot = (p: Pos, color: number, radius: number, y: number) => {
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 24),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide }),
    )
    mesh.rotation.x = -Math.PI / 2
    mesh.position.set(tileX(p.c), y, tileZ(p.r))
    group.add(mesh)
  }

  // Зона башни
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = props.game.board[r][c]
      if (p?.type !== 'tower' || (p.towerTurns ?? 0) <= 0) continue
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          const rr = r + dr, cc = c + dc
          if (rr < 0 || rr > 7 || cc < 0 || cc > 7) continue
          if (props.game.board[rr][cc]?.type === 'tower') continue
          addPlane({ r: rr, c: cc }, 0x78ffbe, 0.07, 0.006)
        }
    }

  if (props.lastMove) {
    addPlane(props.lastMove.from, 0xffcd6e, 0.16, 0.008)
    addPlane(props.lastMove.to, 0xffcd6e, 0.2, 0.008)
  }
  for (const p of props.targetSquares) {
    addPlane(p, 0x64d2ff, 0.2, 0.01)
    addRing(p, 0.38, 0.46, 0x9fe6ff, 0.95, 0.012)
  }
  for (const p of props.moveSquares) {
    const occupied = !!props.game.board[p.r][p.c]
    if (occupied) addRing(p, 0.32, 0.44, 0x38c172, 0.95, 0.012)
    else addDot(p, 0x38c172, 0.13, 0.012)
  }
  if (props.selected) {
    addRing(props.selected, 0.36, 0.47, 0xffd166, 0.98, 0.014)
  }
  const color = props.game.sides[props.game.turn]
  const king = findKing(props.game.board, color)
  if (king && isKingInCheck(props.game.board, color)) {
    addPlane(king, 0xff4b4b, 0.28, 0.016)
    addRing(king, 0.36, 0.48, 0xff6b6b, 0.95, 0.017)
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
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    host.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120)
    camera.position.set(0, 9.8, 9.8)
    camera.lookAt(0, 0, 0.4)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, 0, 0.4)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.enablePan = false
    controls.minDistance = 9
    controls.maxDistance = 26
    controls.minPolarAngle = 0.25
    controls.maxPolarAngle = Math.PI * 0.46
    controls.update()

    scene.add(new THREE.HemisphereLight(0xfff3d6, 0x20242e, 1.15))
    const sun = new THREE.DirectionalLight(0xffe7bd, 2.3)
    sun.position.set(8, 14, 10)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.camera.left = -8
    sun.shadow.camera.right = 8
    sun.shadow.camera.top = 8
    sun.shadow.camera.bottom = -8
    sun.shadow.camera.near = 1
    sun.shadow.camera.far = 40
    sun.shadow.bias = -0.0005
    scene.add(sun)
    const fill = new THREE.DirectionalLight(0x9fc4ff, 0.85)
    fill.position.set(-9, 7, -7)
    scene.add(fill)

    const boardGroup = new THREE.Group()
    scene.add(boardGroup)
    const piecesGroup = new THREE.Group()
    boardGroup.add(piecesGroup)
    const highlights = new THREE.Group()
    boardGroup.add(highlights)

    const { mats, textures } = buildMaterials()

    // Основание и рамка
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 1 }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.52
    floor.receiveShadow = true
    scene.add(floor)

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(8.75, 0.22, 8.75),
      new THREE.MeshStandardMaterial({ color: 0x33261a, roughness: 0.55, metalness: 0.25 }),
    )
    frame.position.y = -0.16
    frame.receiveShadow = true
    frame.castShadow = true
    boardGroup.add(frame)

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(8.95, 0.1, 8.95),
      new THREE.MeshStandardMaterial({ color: 0x9a7a3f, roughness: 0.35, metalness: 0.7 }),
    )
    trim.position.y = -0.3
    boardGroup.add(trim)

    // Клетки
    const lightTex = woodTexture('#e9d6b2', 0.09)
    const darkTex = woodTexture('#a3744a', 0.14)
    textures.push(lightTex, darkTex)
    const lightMat = new THREE.MeshStandardMaterial({ map: lightTex, roughness: 0.68, metalness: 0.04 })
    const darkMat = new THREE.MeshStandardMaterial({ map: darkTex, roughness: 0.68, metalness: 0.04 })
    const tileGeo = new THREE.BoxGeometry(0.97, 0.1, 0.97)
    const tiles: THREE.Mesh[] = []
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        const tile = new THREE.Mesh(tileGeo, (r + c) % 2 === 0 ? lightMat : darkMat)
        tile.position.set(tileX(c), -0.05, tileZ(r))
        tile.receiveShadow = true
        tile.userData = { r, c }
        boardGroup.add(tile)
        tiles.push(tile)
      }

    // Невидимая плоскость для кликов: попадает всегда, даже в шов между клетками
    const hitPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 8),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    )
    hitPlane.rotation.x = -Math.PI / 2
    hitPlane.position.y = 0.002
    boardGroup.add(hitPlane)

    // Клики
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
      if (r >= 0 && r < 8 && c >= 0 && c < 8) {
        const ctx = ctxRef.current
        ctx?.onSquare({ r, c })
      }
    }
    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointerup', onPointerUp)
    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault())

    const resize = () => {
      const w = host.clientWidth || 640
      const h = host.clientHeight || w
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    let observer: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(resize)
      observer.observe(host)
    }

    const ctx: SceneCtx = {
      renderer, scene, camera, controls, boardGroup, piecesGroup, highlights,
      pieces: new Map(), tiles, mats, raf: 0,
      onSquare: props.onSquare,
      textures,
    }
    ctxRef.current = ctx

    const animate = () => {
      ctx.raf = requestAnimationFrame(animate)
      controls.update()
      for (const entry of ctx.pieces.values()) {
        entry.group.position.lerp(entry.target, 0.2)
      }
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(ctx.raf)
      observer?.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      for (const entry of ctx.pieces.values()) disposeGeometries(entry.group)
      disposeGeometries(boardGroup)
      Object.values(mats).forEach((m) => m.dispose())
      textures.forEach((t) => t.dispose())
      controls.dispose()
      renderer.dispose()
      host.removeChild(renderer.domElement)
      ctxRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Синхронизация фигур, ориентации и подсветки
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
          entry = { group, target: new THREE.Vector3(tileX(c), 0, tileZ(r)), key }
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
  }, [props.game, props.orientation, props.selected, props.moveSquares, props.targetSquares, props.lastMove, props.onSquare])

  if (failed) {
    return (
      <div className="board3d-host board3d-failed">
        WebGL недоступен в этом браузере. Включите аппаратное ускорение или перейдите на 2D.
      </div>
    )
  }

  return <div className="board3d-host" ref={hostRef} />
}

export default Board3D
