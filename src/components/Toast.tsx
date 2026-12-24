import { AnimatePresence, motion } from 'framer-motion';
import { Check, Info, Trash2 } from 'lucide-react';
import type { ToastMessage } from '../hooks/useLeaderboardStore';

interface ToastProps {
  toast: ToastMessage | null;
}

export function Toast({ toast }: ToastProps) {
  return (
    <div className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 px-4 md:bottom-6">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="dock-shadow flex items-center gap-2 rounded-full border border-white/10 bg-[#181816] px-4 py-2.5 text-xs font-medium text-[#F4F4F0] sm:text-sm"
          >
            {toast.tone === 'success' && <Check className="h-4 w-4 text-[#E3C068]" />}
            {toast.tone === 'danger' && <Trash2 className="h-4 w-4 text-rose-400" />}
            {(!toast.tone || toast.tone === 'neutral') && (
              <Info className="h-4 w-4 text-[#B4B4AC]" />
            )}
            <span className="whitespace-nowrap">{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
