"use client"

import { AnimatePresence, motion } from "framer-motion"
import { CircleAlert } from "lucide-react"

/** A form-level error (wrong password, server down, too many attempts). */
export function FormAlert({ message }: { message: string | null }) {
  return (
    <div aria-live="assertive">
      <AnimatePresence initial={false}>
        {message ? (
          <motion.div
            key={message}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <p className="flex items-start gap-2.5 rounded-lg border border-signal/30 bg-signal/8 px-3.5 py-3 text-sm text-signal">
              <CircleAlert className="mt-0.5 size-4 shrink-0" />
              {message}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
