import React from 'react';

interface LogoProps {
  className?: string;
  showText?: boolean;
  light?: boolean;
}

export const CacuacoLogo: React.FC<LogoProps> = ({ className = "h-12 w-12", showText = true, light = false }) => {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className={`relative flex items-center justify-center rounded-full transition-all duration-300 ${className}`}>
        {/* Highly enriched, official-style SVG crest matching the requested design with deep colors */}
        <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-md" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            {/* Highly saturated Sunset Gradient */}
            <linearGradient id="crest-sky-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#D32F2F" /> {/* Rich Red-Orange */}
              <stop offset="35%" stopColor="#F57C00" /> {/* Saturated Orange */}
              <stop offset="70%" stopColor="#FBC02D" /> {/* Golden Yellow */}
              <stop offset="100%" stopColor="#FFF59D" /> {/* Bright soft yellow */}
            </linearGradient>
            
            {/* Rich Dark Sea Gradient */}
            <linearGradient id="crest-sea-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#4E2300" />
              <stop offset="50%" stopColor="#6D3200" />
              <stop offset="100%" stopColor="#1E0B00" />
            </linearGradient>

            {/* Radiant Sun Glow */}
            <radialGradient id="crest-sun-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="40%" stopColor="#FFEE58" stopOpacity="0.95" />
              <stop offset="75%" stopColor="#F57C00" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#E64A19" stopOpacity="0" />
            </radialGradient>

            {/* Circular text paths for curved labels */}
            {/* Top arc: from left (14, 60) to right (106, 60) - radius 46 */}
            <path id="crest-text-path-top" d="M 14,60 A 46,46 0 0,1 106,60" fill="none" />
            
            {/* Bottom arc: from right (106, 60) to left (14, 60) - radius 46.5 */}
            <path id="crest-text-path-bottom" d="M 106,60 A 46.5,46.5 0 0,1 14,60" fill="none" />
          </defs>

          {/* 1. Outer Deep Royal Blue Ring Border with rich golden strokes */}
          <circle cx="60" cy="60" r="57" fill="#0D47A1" stroke="#FFD54F" strokeWidth="1.25" />
          <circle cx="60" cy="60" r="54" fill="none" stroke="#FFFFFF" strokeWidth="1" />
          <circle cx="60" cy="60" r="51.5" fill="none" stroke="#FFFFFF" strokeWidth="0.5" strokeDasharray="1.5 1.5" opacity="0.6" />

          {/* 2. Inner circular landscape masked to keep within bounds */}
          <mask id="crest-inner-mask">
            <circle cx="60" cy="60" r="41" fill="#FFFFFF" />
          </mask>
          
          <g mask="url(#crest-inner-mask)">
            {/* Sky (Upper half) */}
            <rect x="18" y="18" width="84" height="42" fill="url(#crest-sky-grad)" />
            
            {/* Sea (Lower half) */}
            <rect x="18" y="60" width="84" height="42" fill="url(#crest-sea-grad)" />
            
            {/* Glowing Sunset Sun */}
            <circle cx="60" cy="60" r="22" fill="url(#crest-sun-glow)" />
            <circle cx="60" cy="55" r="5" fill="#FFFFFF" />
            
            {/* Vibrant sea wave reflection highlights */}
            <path d="M 20,62 H 100" stroke="#FFE082" strokeWidth="0.75" opacity="0.6" />
            <path d="M 24,65 H 96" stroke="#FFB74D" strokeWidth="0.75" opacity="0.5" />
            <path d="M 30,69 H 90" stroke="#FF8F00" strokeWidth="1" opacity="0.7" />
            <path d="M 36,73 H 84" stroke="#6D3200" strokeWidth="1.25" />
            <path d="M 42,78 H 78" stroke="#1E0B00" strokeWidth="1.5" />

            {/* Rocky shore silhouettes with higher resolution contours */}
            <path d="M 18,98 L 28,82 L 38,80 L 46,84 L 54,83 L 68,83 L 76,79 L 84,82 L 92,85 L 102,98 Z" fill="#1C0E05" />

            {/* Golden backlight reflecting through water tower columns */}
            <path d="M 42,74 L 78,74 L 78,100 L 42,100 Z" fill="#FFF59D" opacity="0.4" filter="blur(2px)" />

            {/* Supporting Columns (Pillars) with black outlines and yellow fill */}
            {/* Colonnade glow */}
            <path d="M 43,76 L 77,76 L 77,100 L 43,100 Z" fill="#FFF9C4" opacity="0.45" />
            
            {/* Individual Columns & Arches matching the structure */}
            <path d="M 43,83 C 43,78 46,78 46,83 L 46,101 M 49,83 C 49,78 52,78 52,83 L 52,101 M 55,82 C 55,77 58,77 58,82 L 58,101 M 62,82 C 62,77 65,77 65,82 L 65,101 M 68,83 C 68,78 71,78 71,83 L 71,101 M 74,83 C 74,78 77,78 77,83 L 77,101" stroke="#1C0A00" strokeWidth="1.5" strokeLinecap="round" />
            
            {/* Golden column highlights */}
            <path d="M 44,84 L 44,101 M 50,84 L 50,101 M 56,83 L 56,101 M 64,83 L 64,101 M 70,84 L 70,101 M 76,84 L 76,101" stroke="#FFF59D" strokeWidth="0.75" opacity="0.9" />

            {/* Horizontal Ring Beams/Arches */}
            <path d="M 42,92 Q 60,94 78,92" stroke="#1C0A00" strokeWidth="1.5" fill="none" />
            <path d="M 42,92 Q 60,94 78,92" stroke="#FFF59D" strokeWidth="0.5" fill="none" opacity="0.8" />
            
            <path d="M 40,101 Q 60,103 80,101" stroke="#1C0A00" strokeWidth="2" fill="none" />

            {/* Water Tank (Caixa d'Água) structure */}
            {/* Funnel bottom */}
            <path d="M 42,75 L 78,75 L 75,80 L 45,80 Z" fill="#E2C482" stroke="#1C0A00" strokeWidth="1.5" />
            {/* Main Cylindrical body */}
            <path d="M 33,55 C 33,51 87,51 87,55 L 87,70 C 87,74 33,74 33,70 Z" fill="#F4D03F" stroke="#1C0A00" strokeWidth="1.5" />
            {/* Rounded top dome cap */}
            <path d="M 33,55 C 33,49 87,49 87,55 Z" fill="#CBB035" stroke="#1C0A00" strokeWidth="1.5" />

            {/* Little cupola/vent on top */}
            <rect x="58" y="47" width="4" height="2.5" rx="0.5" fill="#9A8220" stroke="#1C0A00" strokeWidth="1.25" />

            {/* Tank Shadow/Reflection overlay for 3D appearance */}
            <path d="M 34,55 C 34,52 45,52 45,55 L 45,70 C 45,73 34,73 34,70 Z" fill="#FFFFFF" opacity="0.25" />
            <path d="M 75,55 C 75,52 86,52 86,55 L 86,70 C 86,73 75,73 75,70 Z" fill="#1C0A00" opacity="0.15" />

            {/* Stylized rounded "cacuaco" text exactly like the photo */}
            <text x="60" y="65" fill="#1C0A00" fontSize="11" fontWeight="900" fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" textAnchor="middle" letterSpacing="-0.5">cacuaco</text>
          </g>

          {/* 3. Gold/Silver Inner Border Frame */}
          <circle cx="60" cy="60" r="41.5" fill="none" stroke="#FFD54F" strokeWidth="1.25" />
          <circle cx="60" cy="60" r="40" fill="none" stroke="#FFFFFF" strokeWidth="0.5" opacity="0.5" />

          {/* 4. Curved Circular Text Labels with high legibility */}
          {/* Top text: "ADMINISTRAÇÃO MUNICIPAL DE CACUACO" */}
          <text fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="5.3" fill="#FFFFFF" letterSpacing="0.8">
            <textPath href="#crest-text-path-top" startOffset="50%" textAnchor="middle">ADMINISTRAÇÃO MUNICIPAL DE CACUACO</textPath>
          </text>
          
          {/* Bottom text: "CACUACO - MUNICÍPIO REAL" */}
          <text fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="5.3" fill="#FFFFFF" letterSpacing="0.8">
            <textPath href="#crest-text-path-bottom" startOffset="50%" textAnchor="middle">CACUACO - MUNICÍPIO REAL</textPath>
          </text>
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col min-w-0">
          <span className={`font-sans font-bold text-xs sm:text-sm tracking-tight leading-none uppercase truncate max-w-[150px] xs:max-w-none ${light ? 'text-white' : 'text-[#212529]'}`}>
            Adm. Municipal de Cacuaco
          </span>
          <span className={`font-sans text-[9px] sm:text-[11px] font-medium tracking-wide mt-0.5 truncate max-w-[150px] xs:max-w-none ${light ? 'text-blue-200' : 'text-[#5C677D]'}`}>
            Cacuaco Digital
          </span>
        </div>
      )}
    </div>
  );
};
