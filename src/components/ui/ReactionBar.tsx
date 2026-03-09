'use client';

import { motion } from 'framer-motion';
import { REACTION_TYPES } from '@/lib/icons';

interface ReactionBarProps {
  pairingId: string;
  reactions: Record<string, number>;
  myReactions: string[];
  onToggle: (type: string) => void;
}

export default function ReactionBar({
  pairingId,
  reactions,
  myReactions,
  onToggle,
}: ReactionBarProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {REACTION_TYPES.map(({ key, label, Icon }) => {
        const count = reactions[key] ?? 0;
        const isActive = myReactions.includes(key);

        return (
          <motion.button
            key={`${pairingId}-${key}`}
            onClick={() => onToggle(key)}
            whileTap={{ scale: 1.25 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
            title={label}
            className={`
              inline-flex items-center gap-1.5
              px-3 py-1.5 rounded-full
              text-xs font-body font-medium
              border transition-colors duration-200
              cursor-pointer select-none
              ${isActive
                ? 'border-gold/60 bg-gold/15 text-gold'
                : 'border-white/10 bg-white/5 text-white/50 hover:border-white/20 hover:text-white/70'
              }
            `}
          >
            <Icon className="w-3.5 h-3.5" />
            {count > 0 && <span>{count}</span>}
          </motion.button>
        );
      })}
    </div>
  );
}
