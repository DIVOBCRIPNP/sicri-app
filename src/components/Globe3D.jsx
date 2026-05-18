// Globe3D — pure CSS/SVG globe, zero WebGL dependency, works everywhere
import GlobeWebGL from './GlobeWebGL.jsx'

export default function Globe3D({ data }) {
  return (
    <div className="w-full h-full">
      <GlobeWebGL data={data} />
    </div>
  )
}
