'use client';

import { ReactNode } from 'react';
import SuitDecoration from '@/components/ui/SuitDecoration';

interface PageShellProps {
  children: ReactNode;
  felt?: boolean;
}

export default function PageShell({ children, felt = false }: PageShellProps) {
  return (
    <div
      className={`
        relative min-h-screen
        bg-night text-white font-body
        ${felt ? 'bg-felt-texture' : ''}
      `}
      style={
        felt
          ? {
              backgroundImage:
                'radial-gradient(ellipse at 50% 0%, rgba(26,58,42,0.4) 0%, transparent 70%)',
              backgroundColor: '#0d1117',
            }
          : undefined
      }
    >
      <SuitDecoration />

      <div className="relative z-10 mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </div>
    </div>
  );
}
