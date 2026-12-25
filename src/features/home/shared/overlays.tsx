import React from "react";
import { motion } from "framer-motion";
import { AlertCircle, AlertTriangle } from "lucide-react";
import { C, GhostBtn } from "@/features/home/shared/ui-kit";

export function ConfirmDialog({
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive,
  onConfirm,
  onCancel,
}: {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Backdrop onClose={onCancel}>
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.15 }}
        className="bg-card rounded-2xl shadow-2xl w-full max-w-md border"
        style={{ borderColor: C.border }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5">
          <div className="flex items-start gap-3">
            {destructive ? (
              <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-red-100">
                <AlertTriangle size={18} className="text-red-600" />
              </div>
            ) : (
              <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-amber-100">
                <AlertCircle size={18} className="text-amber-600" />
              </div>
            )}
            <div className="flex-1">
              <div className="text-base font-bold" style={{ color: C.navy }}>
                {title}
              </div>
              <div className="text-sm mt-1.5 leading-relaxed" style={{ color: C.slate }}>
                {description}
              </div>
            </div>
          </div>
        </div>
        <div
          className="px-5 py-3 border-t flex items-center justify-end gap-2"
          style={{ borderColor: C.border, background: C.bg }}
        >
          <GhostBtn onClick={onCancel}>{cancelLabel}</GhostBtn>
          <button
            onClick={onConfirm}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold text-[var(--ev-on-action)] transition-colors"
            style={{ background: destructive ? C.red : C.primary }}
          >
            {confirmLabel}
          </button>
        </div>
      </motion.div>
    </Backdrop>
  );
}

export function Backdrop({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      style={{ background: "var(--ev-overlay)", backdropFilter: "blur(2px)" }}
      onClick={onClose}
    >
      {children}
    </motion.div>
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`w-full min-h-[150px] resize-y rounded-lg border bg-[var(--ev-muted)] p-3 text-sm leading-relaxed outline-none transition-all focus:bg-card focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 ${className ?? ""}`}
      style={{ borderColor: C.border, color: C.navy, overflowWrap: "anywhere" }}
    />
  );
}
