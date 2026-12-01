import { Canvas, useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { OrbitControls } from '@react-three/drei'
import { Mesh, PointLight } from 'three'
import { COLOR3D } from '../../constants/colors'

const ShapeContainer = ({ orbit = true, children }: { orbit?: boolean; children: JSX.Element }) => {
  // console.table({ width, length, height })

  return (
    <div className={`h-full ${orbit ? 'cursor-grab' : ''}`}>
      <Canvas camera={{ position: [3, 1, 0], fov: 60 }}>
        {orbit && <OrbitControls enableZoom={false} />}
        <LightScene />
        {children}
      </Canvas>
    </div>
  )
}

const LightScene = () => {
  const pointLightRef = useRef<PointLight>(null!)
  // useHelper(pointLightRef, PointLightHelper, 1, 'white')
  return (
    <>
      <ambientLight />
      <pointLight position={[0, 2, 2]} intensity={20} color="#fff" />
      <pointLight ref={pointLightRef} position={[0, -2, -2]} intensity={5} color="#fff" />
    </>
  )
}

const scaleBoxToFit = ({ width, length, height }: { width: number; length: number; height: number }) => {
  const max = Math.max(width, length, height)
  return { width: width / max, length: length / max, height: height / max }
}

const SPRING_STIFFNESS = 140 //1/s²
const SPRING_DAMPING = 0.5 //below 1, so shapes overshoot a little and settle

/**
 * Springs a mesh's scale toward the target dimensions each frame, so shapes grow and shrink with a
 * slight bounce when inputs change. Snaps straight to size when the user prefers reduced motion.
 */
const useSpringScale = (target: [number, number, number]) => {
  const meshRef = useRef<Mesh>(null!)
  const velocity = useRef<[number, number, number]>([0, 0, 0])
  const reducedMotion = useRef(
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )

  useFrame((_, delta) => {
    const mesh = meshRef.current
    if (!mesh) return
    const dt = Math.min(delta, 0.05)
    const current = [mesh.scale.x, mesh.scale.y, mesh.scale.z]
    const next = current.map((value, axis) => {
      const goal = Number.isFinite(target[axis]) && (target[axis] as number) > 0 ? (target[axis] as number) : 0.001
      if (reducedMotion.current) return goal
      const v = velocity.current[axis] as number
      const acceleration = SPRING_STIFFNESS * (goal - value) - 2 * SPRING_DAMPING * Math.sqrt(SPRING_STIFFNESS) * v
      velocity.current[axis] = v + acceleration * dt
      return Math.max(0.001, value + (velocity.current[axis] as number) * dt)
    })
    mesh.scale.set(next[0] as number, next[1] as number, next[2] as number)
  })

  return meshRef
}

export const Box3D = ({ width, length, height }: { width: number; length: number; height: number }) => {
  const scaled = scaleBoxToFit({ width, length, height })
  const meshRef = useSpringScale([scaled.width, scaled.height, scaled.length])
  return (
    <mesh ref={meshRef} rotation={[0, Math.PI / 4, 0]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={COLOR3D} />
    </mesh>
  )
}

export const Pyramid3D = ({ width, length, height }: { width: number; length: number; height: number }) => {
  const scaled = scaleBoxToFit({ width, length, height })
  //Unit four-sided pyramid; x and z scale independently, so rectangular bases are drawn correctly
  const meshRef = useSpringScale([scaled.width, scaled.height, scaled.length])
  return (
    <mesh ref={meshRef} rotation={[0, Math.PI / 4, 0]}>
      <cylinderGeometry args={[0, 1, 1, 4, 1]} />
      <meshStandardMaterial color={COLOR3D} />
    </mesh>
  )
}

export const Cylinder3D = ({
  topDiameter,
  bottomDiameter,
  height,
}: {
  topDiameter: number
  bottomDiameter: number
  height: number
}) => {
  const max = Math.max(topDiameter, bottomDiameter, height)
  const largestDiameter = Math.max(topDiameter, bottomDiameter)
  //Geometry holds the top/bottom ratio (fixed per shape); the spring animates overall diameter and height
  const topRatio = largestDiameter > 0 ? topDiameter / largestDiameter : 1
  const bottomRatio = largestDiameter > 0 ? bottomDiameter / largestDiameter : 1
  const meshRef = useSpringScale([largestDiameter / max, height / max, largestDiameter / max])
  return (
    <mesh ref={meshRef} rotation={[0, Math.PI / 4, 0]}>
      <cylinderGeometry args={[topRatio / 2, bottomRatio / 2, 1, 48]} />
      <meshStandardMaterial color={COLOR3D} />
    </mesh>
  )
}

export default ShapeContainer
