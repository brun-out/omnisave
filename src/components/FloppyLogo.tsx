import React from 'react';

interface FloppyLogoProps {
  size?: number;
  className?: string;
}

export const FloppyLogo: React.FC<FloppyLogoProps> = ({ size = 46, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 72 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      shapeRendering="crispEdges"
      aria-label="OmniSave retro 3.5-inch floppy disk logo"
      className={`drop-shadow-[0_3px_6px_rgba(0,0,0,0.28)] select-none shrink-0 ${className}`}
    >
      {/* Crisp white outer die-cut pixel-art sticker border (with top-right chamfer) */}
      <path
        d="M4 3 H60 V4 H63 V7 H66 V10 H68 V12 V68 H4 V3 Z"
        fill="#FFFFFF"
      />
      {/* Subtle sticker edge shadow rim */}
      <path
        d="M5 67 H67 V12 H68 V68 H4 V67 Z"
        fill="#E4E4E7"
      />

      {/* Matte black 3.5-inch floppy disk body (x=6..65, y=6..65, chamfered top-right) */}
      <path
        d="M6 6 H59 V8 H61 V10 H63 V12 H65 V65 H6 V6 Z"
        fill="#18181B"
      />
      {/* Subtle matte bevel highlight on top & left edge */}
      <rect x="7" y="7" width="51" height="1" fill="#27272A" />
      <rect x="7" y="7" width="1" height="57" fill="#27272A" />
      {/* Write-protect & HD indicator notches */}
      <rect x="9" y="59" width="3" height="3" fill="#09090B" />
      <rect x="59" y="59" width="3" height="3" fill="#09090B" />

      {/* Recessed track for sliding shutter */}
      <rect x="17" y="6" width="34" height="22" fill="#09090B" />

      {/* Metallic silver sliding shutter */}
      <rect x="20" y="6" width="29" height="21" fill="#D4D4D8" />
      {/* Metallic shading & specular highlights */}
      <rect x="20" y="6" width="29" height="2" fill="#F4F4F5" />
      <rect x="20" y="8" width="2" height="19" fill="#E4E4E7" />
      <rect x="46" y="8" width="3" height="19" fill="#A1A1AA" />
      <rect x="20" y="25" width="29" height="2" fill="#71717A" />
      {/* Dark cutout window inside silver shutter */}
      <rect x="25" y="9" width="8" height="14" fill="#18181B" />
      <rect x="26" y="10" width="6" height="12" fill="#27272A" />

      {/* Large white label on disk front (x=10..61, y=34..62) */}
      <rect x="10" y="34" width="51" height="28" fill="#FFFFFF" />
      {/* Crisp top accent strip on label */}
      <rect x="10" y="34" width="51" height="3" fill="#18181B" />
      <rect x="10" y="37" width="51" height="1" fill="#D4D4D8" />

      {/* Bold pixel-art wordmark "OmniSave" centered on white label */}
      <g fill="#18181B">
        <rect x="14" y="41" width="3" height="1" />
        <rect x="32" y="41" width="1" height="1" />
        <rect x="36" y="41" width="4" height="1" />
        <rect x="13" y="42" width="1" height="1" />
        <rect x="17" y="42" width="1" height="1" />
        <rect x="35" y="42" width="1" height="1" />
        <rect x="13" y="43" width="1" height="1" />
        <rect x="17" y="43" width="1" height="1" />
        <rect x="19" y="43" width="2" height="1" />
        <rect x="22" y="43" width="1" height="1" />
        <rect x="25" y="43" width="4" height="1" />
        <rect x="32" y="43" width="1" height="1" />
        <rect x="35" y="43" width="1" height="1" />
        <rect x="42" y="43" width="3" height="1" />
        <rect x="47" y="43" width="1" height="1" />
        <rect x="51" y="43" width="1" height="1" />
        <rect x="54" y="43" width="3" height="1" />
        <rect x="13" y="44" width="1" height="1" />
        <rect x="17" y="44" width="1" height="1" />
        <rect x="19" y="44" width="1" height="1" />
        <rect x="21" y="44" width="1" height="1" />
        <rect x="23" y="44" width="1" height="1" />
        <rect x="25" y="44" width="1" height="1" />
        <rect x="29" y="44" width="1" height="1" />
        <rect x="32" y="44" width="1" height="1" />
        <rect x="36" y="44" width="3" height="1" />
        <rect x="45" y="44" width="1" height="1" />
        <rect x="47" y="44" width="1" height="1" />
        <rect x="51" y="44" width="1" height="1" />
        <rect x="53" y="44" width="1" height="1" />
        <rect x="57" y="44" width="1" height="1" />
        <rect x="13" y="45" width="1" height="1" />
        <rect x="17" y="45" width="1" height="1" />
        <rect x="19" y="45" width="1" height="1" />
        <rect x="21" y="45" width="1" height="1" />
        <rect x="23" y="45" width="1" height="1" />
        <rect x="25" y="45" width="1" height="1" />
        <rect x="29" y="45" width="1" height="1" />
        <rect x="32" y="45" width="1" height="1" />
        <rect x="39" y="45" width="1" height="1" />
        <rect x="42" y="45" width="4" height="1" />
        <rect x="47" y="45" width="1" height="1" />
        <rect x="51" y="45" width="1" height="1" />
        <rect x="53" y="45" width="5" height="1" />
        <rect x="13" y="46" width="1" height="1" />
        <rect x="17" y="46" width="1" height="1" />
        <rect x="19" y="46" width="1" height="1" />
        <rect x="21" y="46" width="1" height="1" />
        <rect x="23" y="46" width="1" height="1" />
        <rect x="25" y="46" width="1" height="1" />
        <rect x="29" y="46" width="1" height="1" />
        <rect x="32" y="46" width="1" height="1" />
        <rect x="39" y="46" width="1" height="1" />
        <rect x="41" y="46" width="1" height="1" />
        <rect x="45" y="46" width="1" height="1" />
        <rect x="48" y="46" width="1" height="1" />
        <rect x="50" y="46" width="1" height="1" />
        <rect x="53" y="46" width="1" height="1" />
        <rect x="14" y="47" width="3" height="1" />
        <rect x="19" y="47" width="1" height="1" />
        <rect x="21" y="47" width="1" height="1" />
        <rect x="23" y="47" width="1" height="1" />
        <rect x="25" y="47" width="1" height="1" />
        <rect x="29" y="47" width="1" height="1" />
        <rect x="32" y="47" width="1" height="1" />
        <rect x="35" y="47" width="4" height="1" />
        <rect x="42" y="47" width="4" height="1" />
        <rect x="49" y="47" width="1" height="1" />
        <rect x="54" y="47" width="3" height="1" />
      </g>

      {/* Neat, small pixel-art infinity symbol (∞) centered below "OmniSave" */}
      <g fill="#52525B">
        <rect x="30" y="52" width="3" height="1" />
        <rect x="38" y="52" width="3" height="1" />
        <rect x="29" y="53" width="1" height="1" />
        <rect x="33" y="53" width="2" height="1" />
        <rect x="36" y="53" width="2" height="1" />
        <rect x="41" y="53" width="1" height="1" />
        <rect x="29" y="54" width="1" height="1" />
        <rect x="35" y="54" width="1" height="1" />
        <rect x="41" y="54" width="1" height="1" />
        <rect x="29" y="55" width="1" height="1" />
        <rect x="33" y="55" width="2" height="1" />
        <rect x="36" y="55" width="2" height="1" />
        <rect x="41" y="55" width="1" height="1" />
        <rect x="30" y="56" width="3" height="1" />
        <rect x="38" y="56" width="3" height="1" />
      </g>
    </svg>
  );
};
