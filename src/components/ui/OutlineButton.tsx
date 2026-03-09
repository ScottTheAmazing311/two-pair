'use client';

import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { ButtonHTMLAttributes, ReactNode } from 'react';

interface OutlineButtonProps {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: ButtonHTMLAttributes<HTMLButtonElement>['type'];
  className?: string;
  loading?: boolean;
}

export default function OutlineButton({
  children,
  onClick,
  disabled = false,
  type = 'button',
  className = '',
  loading = false,
}: OutlineButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      whileHover={isDisabled ? undefined : { scale: 1.03 }}
      whileTap={isDisabled ? undefined : { scale: 0.97 }}
      className={`
        relative inline-flex items-center justify-center gap-2
        px-6 py-3 rounded-lg
        bg-transparent
        border border-gold/60
        text-gold font-body font-semibold text-sm
        transition-all duration-200
        ${isDisabled
          ? 'opacity-50 cursor-not-allowed saturate-50'
          : 'hover:bg-gold/10 hover:border-gold cursor-pointer'
        }
        ${loading ? 'animate-pulse' : ''}
        ${className}
      `}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </motion.button>
  );
}
