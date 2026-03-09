'use client';

import { SuitSpade, SuitHeart, SuitDiamond, SuitClub } from '@/lib/icons';

export default function SuitDecoration() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* Top-left: Spade */}
      <div className="absolute -top-4 -left-4 text-gold opacity-[0.04]">
        <SuitSpade className="w-32 h-32 md:w-48 md:h-48" />
      </div>

      {/* Top-right: Heart */}
      <div className="absolute -top-4 -right-4 text-gold opacity-[0.03]">
        <SuitHeart className="w-28 h-28 md:w-44 md:h-44" />
      </div>

      {/* Bottom-left: Diamond */}
      <div className="absolute -bottom-4 -left-4 text-gold opacity-[0.03]">
        <SuitDiamond className="w-28 h-28 md:w-44 md:h-44" />
      </div>

      {/* Bottom-right: Club */}
      <div className="absolute -bottom-4 -right-4 text-gold opacity-[0.05]">
        <SuitClub className="w-32 h-32 md:w-48 md:h-48" />
      </div>
    </div>
  );
}
