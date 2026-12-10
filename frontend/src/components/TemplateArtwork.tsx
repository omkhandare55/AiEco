interface TemplateArtworkProps {
  id: string;
}

export function TemplateArtwork({ id }: TemplateArtworkProps) {
  if (id.includes('quad') || id.includes('drone')) {
    return (
      <svg width="210" height="145" viewBox="0 0 210 145" fill="none" style={{ position: 'relative', zIndex: 2 }}>
        <path d="M48 34L162 111M162 34L48 111" stroke="#1C1C1C" strokeWidth="10" strokeLinecap="round" />
        <rect x="78" y="49" width="54" height="47" rx="10" fill="#1C1C1C" stroke="#FFF" strokeWidth="1.5" />
        <rect x="89" y="60" width="32" height="25" rx="4" fill="#2d9b6d" />
        <circle cx="48" cy="34" r="22" stroke="#1C1C1C" strokeWidth="2" strokeDasharray="4 4" fill="#ffffff55" />
        <circle cx="162" cy="34" r="22" stroke="#1C1C1C" strokeWidth="2" strokeDasharray="4 4" fill="#ffffff55" />
        <circle cx="48" cy="111" r="22" stroke="#1C1C1C" strokeWidth="2" strokeDasharray="4 4" fill="#ffffff55" />
        <circle cx="162" cy="111" r="22" stroke="#1C1C1C" strokeWidth="2" strokeDasharray="4 4" fill="#ffffff55" />
        <circle cx="48" cy="34" r="6" fill="#1C1C1C" />
        <circle cx="162" cy="34" r="6" fill="#1C1C1C" />
        <circle cx="48" cy="111" r="6" fill="#1C1C1C" />
        <circle cx="162" cy="111" r="6" fill="#1C1C1C" />
      </svg>
    );
  }

  if (id.includes('robot') || id.includes('servo') || id.includes('shutter')) {
    return (
      <svg width="210" height="145" viewBox="0 0 210 145" fill="none" style={{ position: 'relative', zIndex: 2 }}>
        <circle cx="105" cy="72" r="50" fill="#1C1C1C" stroke="#fff" strokeWidth="2" />
        <circle cx="105" cy="72" r="38" fill="#262624" stroke="#f39783" strokeWidth="1.5" />
        <circle cx="105" cy="72" r="17" fill="#3a3a36" />
        <circle cx="105" cy="72" r="6" fill="#f1cb58" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <rect
            key={deg}
            x="102"
            y="28"
            width="6"
            height="12"
            rx="2"
            fill="#d46b38"
            transform={`rotate(${deg} 105 72)`}
          />
        ))}
        <rect x="135" y="62" width="38" height="20" rx="4" fill="#0b5fff" stroke="#fff" strokeWidth="1.5" />
      </svg>
    );
  }

  if (id.includes('bench') || id.includes('bms') || id.includes('macro')) {
    return (
      <svg width="210" height="145" viewBox="0 0 210 145" fill="none" style={{ position: 'relative', zIndex: 2 }}>
        <rect x="26" y="24" width="158" height="98" rx="16" fill="#1C1C1C" stroke="#fff" strokeWidth="1.8" />
        <rect x="42" y="40" width="76" height="44" rx="6" fill="#0f291e" stroke="#2d9b6d" strokeWidth="1.5" />
        <text x="50" y="60" fill="#8bffbd" fontSize="13" fontFamily="monospace" fontWeight="700">12.00V</text>
        <text x="50" y="76" fill="#f1cb58" fontSize="10" fontFamily="monospace">2.450 A</text>
        <circle cx="152" cy="64" r="18" fill="#2f2f2c" stroke="#aaa" strokeWidth="2" />
        <line x1="152" y1="64" x2="162" y2="52" stroke="#f1cb58" strokeWidth="3" strokeLinecap="round" />
        <circle cx="54" cy="103" r="6" fill="#e86b58" />
        <circle cx="76" cy="103" r="6" fill="#4f4f4b" />
        <rect x="128" y="96" width="42" height="12" rx="4" fill="#2d9b6d" />
      </svg>
    );
  }

  // Default PCB + Sensor + OLED board graphic (matches CO2 monitor / IoT carrier boards)
  return (
    <svg width="210" height="145" viewBox="0 0 210 145" fill="none" style={{ position: 'relative', zIndex: 2 }}>
      <rect x="34" y="22" width="142" height="101" rx="14" fill="#1E2B26" stroke="#FFFFFF" strokeWidth="1.8" />
      {/* Gold mounting holes */}
      <circle cx="44" cy="32" r="3.5" fill="#F1CB58" />
      <circle cx="166" cy="32" r="3.5" fill="#F1CB58" />
      <circle cx="44" cy="113" r="3.5" fill="#F1CB58" />
      <circle cx="166" cy="113" r="3.5" fill="#F1CB58" />
      {/* OLED Screen */}
      <rect x="48" y="40" width="66" height="44" rx="6" fill="#0B0B0D" stroke="#53534F" strokeWidth="1.2" />
      <text x="56" y="60" fill="#8BFFBD" fontSize="11" fontFamily="monospace" fontWeight="700">418 ppm</text>
      <text x="56" y="74" fill="#CFE6F2" fontSize="8" fontFamily="monospace">23.4C 46%</text>
      {/* MCU QFN */}
      <rect x="124" y="44" width="34" height="34" rx="4" fill="#151517" stroke="#D46B38" strokeWidth="1.4" />
      <circle cx="130" cy="50" r="1.8" fill="#F1CB58" />
      {/* USB-C connector */}
      <rect x="92" y="109" width="26" height="14" rx="3" fill="#B5B5B0" stroke="#1C1C1C" strokeWidth="1.2" />
      {/* Copper traces */}
      <path d="M114 60H124M141 78V96H68V84" stroke="#E28C65" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
