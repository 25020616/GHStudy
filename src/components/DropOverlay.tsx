import { AnimatePresence, motion } from 'motion/react'
import { Upload } from 'lucide-react'
import type { Subject } from '../types'

interface DropOverlayProps {
  visible: boolean
  activeSubject: Subject | null
}

export function DropOverlay({ visible, activeSubject }: DropOverlayProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="drop-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          <motion.div
            className="drop-overlay-box"
            initial={{ scale: 0.94, y: 10 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 6 }}
          >
            <span className="pv-feature-mark" style={{ width: 60, height: 60 }}>
              <Upload size={28} />
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight m-0">
              Thả file để lưu ngay vào kho
            </h2>
            <p className="text-sm text-[#b2c3e0] m-0 max-w-[38ch]">
              Tài liệu sẽ được tự động phân loại và lưu vào môn{' '}
              <strong className="text-[#cde0ff]">{activeSubject ? `${activeSubject.name} (${activeSubject.code})` : 'đang chọn'}</strong>.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
