import { AlertDialog } from "radix-ui";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import SmoothButton from "./smoothui/smooth-button";

type Message = {
  title: string;
  description: string;
  action?: string;
  danger?: boolean;
};
export function useNotice() {
  const [message, set] = useState<
    (Message & { resolve: (v: boolean) => void }) | null
  >(null);
  function ask(options: Message) {
    return new Promise<boolean>((resolve) => set({ ...options, resolve }));
  }
  function dismiss(value: boolean) {
    message?.resolve(value);
    set(null);
  }
  return {
    ask,
    notice: message && (
      <Notice
        {...message}
        close={() => dismiss(false)}
        accept={() => dismiss(true)}
      />
    ),
  };
}

export function Notice({
  title,
  description,
  action,
  danger,
  close,
  accept,
  cancel = "取消",
  review,
}: Message & {
  close: () => void;
  accept: () => void;
  cancel?: string;
  review?: () => void;
}) {
  const reduce = useReducedMotion();
  return (
    <AlertDialog.Root
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay asChild>
          <motion.div
            className="shade notice-shade"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.17 }}
          />
        </AlertDialog.Overlay>
        <AlertDialog.Content asChild>
          <motion.div
            className="notice-box"
            initial={reduce ? false : { opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{
              opacity: 0,
              scale: 0.96,
              transition: { duration: reduce ? 0 : 0.15 },
            }}
            transition={{ type: "spring", stiffness: 365, damping: 28 }}
          >
            <AlertDialog.Title>{title}</AlertDialog.Title>
            <AlertDialog.Description>{description}</AlertDialog.Description>
            {review && (
              <button className="review-missing" onClick={review}>
                前往未答題
              </button>
            )}
            <div className="notice-actions">
              {action && (
                <AlertDialog.Cancel className="outline">
                  {cancel}
                </AlertDialog.Cancel>
              )}
              <SmoothButton
                variant="solid"
                className={danger ? "primary danger" : "primary"}
                onClick={accept}
              >
                {action || "知道了"}
              </SmoothButton>
            </div>
          </motion.div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
