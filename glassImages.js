// Generates exact visual SVG diagrams of each tempered glass shape,
// cutout (punch-hole, waterdrop, wide notch, Dynamic Island, home button),
// earpiece speaker slot, and flat vs 3D curved edge profile.

function renderTemperedGlassSvg(group, large = false) {
  const shape = group.cutoutShape || "punch-center";
  const isCurved = shape === "curved-punch" || (group.edgeType || "").toLowerCase().includes("curved");
  const isHomeButton = shape === "home-button";
  const w = 130;
  const h = 236;

  // Inner screen cutout / border geometry
  let topCutout = "";
  let bottomDetail = "";
  let curvedEdges = "";

  if (isCurved) {
    curvedEdges = `
      <path d="M18 18 Q10 118 18 218" stroke="#a855f7" stroke-width="2.5" fill="none" stroke-dasharray="4 3" opacity="0.75"/>
      <path d="M112 18 Q120 118 112 218" stroke="#a855f7" stroke-width="2.5" fill="none" stroke-dasharray="4 3" opacity="0.75"/>
      <rect x="14" y="10" width="102" height="216" rx="18" fill="none" stroke="#c084fc" stroke-width="1.5" opacity="0.6"/>
    `;
  }

  // Earpiece speaker grille
  const speakerSlot = isHomeButton
    ? `<rect x="52" y="21" width="26" height="3.5" rx="1.75" fill="#334155"/>`
    : `<rect x="50" y="15" width="30" height="2.6" rx="1.3" fill="#475569"/>`;

  if (shape === "punch-center" || shape === "curved-punch") {
    topCutout = `
      ${speakerSlot}
      <circle cx="65" cy="27" r="4.2" fill="#0f172a" stroke="#38bdf8" stroke-width="1.2"/>
      <circle cx="65" cy="27" r="1.6" fill="#38bdf8" opacity="0.65"/>
    `;
  } else if (shape === "punch-left") {
    topCutout = `
      ${speakerSlot}
      <circle cx="30" cy="27" r="4.4" fill="#0f172a" stroke="#38bdf8" stroke-width="1.2"/>
      <circle cx="30" cy="27" r="1.7" fill="#38bdf8" opacity="0.65"/>
    `;
  } else if (shape === "waterdrop") {
    topCutout = `
      ${speakerSlot}
      <path d="M53 16 Q65 16 65 25 Q65 31 65 31 Q65 31 65 25 Q65 16 77 16 Z" fill="#0f172a"/>
      <path d="M51 16 C56 16, 58 31, 65 31 C72 31, 74 16, 79 16" fill="#0f172a" stroke="#38bdf8" stroke-width="1.1"/>
      <circle cx="65" cy="24" r="2.1" fill="#38bdf8" opacity="0.7"/>
    `;
  } else if (shape === "wide-notch") {
    topCutout = `
      <path d="M36 14 L94 14 L91 27 Q90 31 86 31 L44 31 Q40 31 39 27 Z" fill="#0f172a" stroke="#38bdf8" stroke-width="1.1"/>
      <rect x="54" y="19" width="22" height="2.6" rx="1.3" fill="#64748b"/>
      <circle cx="81" cy="22" r="2.2" fill="#38bdf8" opacity="0.75"/>
    `;
  } else if (shape === "dynamic-island") {
    topCutout = `
      ${speakerSlot}
      <rect x="44" y="22" width="42" height="11" rx="5.5" fill="#0f172a" stroke="#38bdf8" stroke-width="1.2"/>
      <circle cx="77" cy="27.5" r="2.3" fill="#38bdf8" opacity="0.75"/>
    `;
  } else if (shape === "home-button") {
    topCutout = `
      <rect x="16" y="12" width="98" height="28" rx="10" fill="#0f172a" opacity="0.9"/>
      ${speakerSlot}
      <circle cx="43" cy="22.5" r="2.5" fill="#38bdf8" opacity="0.75"/>
      <circle cx="65" cy="14" r="1.5" fill="#64748b"/>
    `;
    bottomDetail = `
      <rect x="16" y="196" width="98" height="28" rx="10" fill="#0f172a" opacity="0.9"/>
      <circle cx="65" cy="210" r="9.5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5"/>
    `;
  }

  const gradId = `glassGrad-${group.id}-${large ? "lg" : "sm"}`;
  const cls = large ? "glass-svg-large" : "glass-svg-thumb";

  return `
    <svg class="${cls}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Tempered glass shape for ${group.code}: ${group.cutout}, ${group.edgeType}">
      <defs>
        <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.95"/>
          <stop offset="45%" stop-color="#f8fafc" stop-opacity="0.98"/>
          <stop offset="100%" stop-color="#bae6fd" stop-opacity="0.9"/>
        </linearGradient>
      </defs>

      <!-- Outer black frame / glass edge -->
      <rect x="10" y="6" width="110" height="224" rx="18" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>

      <!-- Clear glass surface -->
      <rect x="15" y="11" width="100" height="214" rx="14" fill="url(#${gradId})" stroke="#38bdf8" stroke-width="1"/>

      <!-- Diagonal glass reflection -->
      <path d="M22 45 L108 15 L108 55 L22 95 Z" fill="#ffffff" opacity="0.55"/>
      <path d="M22 145 L108 105 L108 125 L22 165 Z" fill="#ffffff" opacity="0.38"/>

      ${curvedEdges}
      ${topCutout}
      ${bottomDetail}

      <!-- Center dimension badge -->
      <rect x="25" y="103" width="80" height="26" rx="6" fill="#0f172a" fill-opacity="0.78"/>
      <text x="65" y="114.5" text-anchor="middle" fill="#f8fafc" font-family="Inter, sans-serif" font-size="8.5" font-weight="700">${group.screenSize}</text>
      <text x="65" y="124.5" text-anchor="middle" fill="#93c5fd" font-family="Inter, sans-serif" font-size="7" font-weight="600">${isCurved ? "3D CURVED" : "FLAT 2.5D"}</text>
    </svg>
  `;
}
