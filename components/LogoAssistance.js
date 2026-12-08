// Dessin original : un ordinateur dépanné à distance. Animé en CSS (.dessin).
export default function LogoAssistance() {
  return <svg className="dessin" viewBox="0 0 400 300" role="img" aria-label="Un ordinateur dépanné à distance">
    <circle className="orbite" cx="200" cy="150" r="138" /><circle className="orbite inverse" cx="200" cy="150" r="108" />
    <g className="portable">
      <rect x="100" y="72" width="200" height="132" rx="12" fill="#0B1F44" stroke="#fff" strokeWidth="5" />
      <rect x="112" y="84" width="176" height="108" rx="5" fill="#E6EDFC" />
      <rect x="126" y="98" width="148" height="80" rx="7" fill="#fff" /><rect x="126" y="98" width="148" height="16" rx="7" fill="#1D4ED8" />
      <circle cx="136" cy="106" r="3" fill="#fff" /><circle cx="146" cy="106" r="3" fill="#FF7A66" />
      <rect x="138" y="124" width="78" height="6" rx="3" fill="#C9D3E3" /><rect x="138" y="136" width="54" height="6" rx="3" fill="#C9D3E3" />
      <rect x="138" y="156" width="124" height="10" rx="5" fill="#E6EDFC" /><rect className="progres" x="138" y="156" width="124" height="10" rx="5" fill="#22C55E" />
      <g className="coche"><circle cx="246" cy="134" r="13" fill="#22C55E" /><path d="M240 134l4 5 8-9" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></g>
      <path d="M76 210h248l-14 16a8 8 0 0 1-6 3H96a8 8 0 0 1-6-3z" fill="#fff" />
      <g className="souris"><circle className="clic" r="9" fill="none" stroke="#FF7A66" strokeWidth="3" /><path d="M0 0l0 24 6-6 5 11 5-2-5-11 8 0z" fill="#FF7A66" stroke="#fff" strokeWidth="2" strokeLinejoin="round" /></g>
    </g>
    <g className="ondes" fill="none" stroke="#FF7A66" strokeWidth="6" strokeLinecap="round"><path d="M188 48a17 17 0 0 1 24 0" /><path d="M177 36a33 33 0 0 1 46 0" /><path d="M166 24a49 49 0 0 1 68 0" /></g>
    <g transform="translate(62 96)"><g className="bulle"><circle r="31" fill="#fff" /><g fill="none" stroke="#1D4ED8" strokeWidth="5" strokeLinecap="round"><path d="M-15 4v-4a15 15 0 0 1 30 0v4" /><path d="M15 12q-2 7-12 7" /></g><rect x="-19" y="1" width="8" height="13" rx="4" fill="#1D4ED8" /><rect x="11" y="1" width="8" height="13" rx="4" fill="#1D4ED8" /></g></g>
    <g transform="translate(340 92)"><g className="bulle b2"><circle r="29" fill="#fff" /><g className="roue"><circle r="11" fill="none" stroke="#BC3C27" strokeWidth="6" /><circle r="15.5" fill="none" stroke="#BC3C27" strokeWidth="6" strokeDasharray="6.09" /></g></g></g>
    <g transform="translate(346 232)"><g className="bulle b3"><circle r="27" fill="#fff" /><path d="M0-15l13 5v9q0 11-13 17q-13-6-13-17v-9z" fill="#22C55E" /><path d="M-6 0l4 5 8-9" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></g></g>
  </svg>;
}
