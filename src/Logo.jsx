import './Logo.css'
import logo from './assets/logo.png'

// Murugan's Vel: leaf blade with engraved ridge, collar rings, lotus bulb and a long shaft
function Vel() {
  return (
    <svg className="logo-vel" viewBox="0 0 44 220" aria-hidden="true">
      <defs>
        <linearGradient id="velMetal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8a6212" />
          <stop offset="0.35" stopColor="#fff3c4" />
          <stop offset="0.62" stopColor="#e8b647" />
          <stop offset="1" stopColor="#8a6212" />
        </linearGradient>
      </defs>
      <g fill="url(#velMetal)" stroke="#4a0c21" strokeWidth="0.8" strokeLinejoin="round">
        <path d="M22 2 C35 22 39 54 22 86 C5 54 9 22 22 2 Z" />
        <path d="M22 13 C30 29 32 52 22 77 C12 52 14 29 22 13 Z" fill="#b8861b" strokeWidth="0.5" />
        <ellipse cx="22" cy="90" rx="9.5" ry="3" />
        <ellipse cx="22" cy="96" rx="6" ry="2.6" />
        <ellipse cx="22" cy="101" rx="9.5" ry="3" />
        <path d="M22 103 C33 106 33 118 22 125 C11 118 11 106 22 103 Z" />
        <ellipse cx="22" cy="127" rx="6.5" ry="2.6" />
        <rect x="20" y="127" width="4" height="82" />
        <rect x="18" y="150" width="8" height="3" rx="1.5" />
        <rect x="18" y="176" width="8" height="3" rx="1.5" />
        <rect x="18" y="198" width="8" height="3" rx="1.5" />
        <path d="M18.5 208 L25.5 208 L22 219 Z" />
      </g>
      <path d="M22 10 V82" stroke="#4a0c21" strokeWidth="1" opacity="0.55" />
    </svg>
  )
}

// Logo on the left, shop name on the right, both the same height
export default function Logo() {
  return (
    <div className="logo">
      <div className="logo-emblem">
        <Vel />
        <img src={logo} alt="Vetrivel Silks peacock logo" />
      </div>

      <div className="logo-text">
        <div className="logo-line logo-tamil">வெற்றிவேல்<br />சில்க்ஸ்</div>
        <div className="logo-rule" />
        <div className="logo-line logo-eng">Vetrivel<br />Silks</div>
      </div>
    </div>
  )
}