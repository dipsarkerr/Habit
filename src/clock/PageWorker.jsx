import { Head, Leg } from './TimerWorker'
import './PageWorker.css'

// Drawn pointing forward. The shoulder and elbow are turned in the CSS.
function Arm({ className, children }) {
  return <g className={className}><line className="sleeve" x1="26" y1="28" x2="8" y2="28" />
    <g className="fore">{children}<line className="sleeve" x1="8" y1="28" x2="-6" y2="28" /><circle className="skin" cx="-10" cy="28" r="4" /></g>
  </g>
}

// Stands to the right of a page and pulls it down by hand. The CSS has a pose for every activity in routines.js.
export function PageWorker({ unit, value, changed, activity }) {
  return <svg className={`worker-figure page-worker ${unit} ${activity}`} viewBox="0 0 46 86">
    <ellipse className="shadow" cx="25" cy="83" rx="19" ry="2.5" />
    <g className="person">
      <g transform="translate(-17 0)"><Leg far tilt={12} /><Leg tilt={-12} /></g>
      <g className={`torso ${changed ? 'pulling' : ''}`} key={value}>
        <Arm className="arm-far" />
        <line className="shirt" x1="26" y1="27" x2="26" y2="43" />
        <g className="head"><Head x={25} y={11} /></g>
        <Arm className="arm">
          <g className="prop mug"><path d="M-15 19h9v10h-9z" /><path className="handle" d="M-15 21.5h-3v5h3" /></g>
          <g className="prop paper"><path d="M-20 9l10 3 10-3v21l-10 3-10-3z" /><path className="print" d="M-10 12v21M-17 15l4 1M-17 19l4 1M-17 23l4 1M-7 16l4-1M-7 20l4-1M-7 24l4-1" /></g>
        </Arm>
      </g>
    </g>
    <g className="snore"><text x="0" y="0">z</text><text x="0" y="0">z</text><text x="0" y="0">z</text></g>
  </svg>
}
