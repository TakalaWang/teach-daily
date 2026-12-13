// SmoothUI Progress · https://smoothui.dev/r/progress.json · MIT
// Only determinate progress is needed for a fixed-length practice session.
import { Progress as Primitive } from "@base-ui/react/progress";
import { motion, useReducedMotion } from "motion/react";

export default function Progress({
  value,
  max,
}: {
  value: number;
  max: number;
}) {
  const reduce = useReducedMotion();
  const percent = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <Primitive.Root
      aria-label="作答進度"
      value={value}
      max={max}
      data-slot="progress"
    >
      <Primitive.Track
        data-slot="progress-track"
        className="relative overflow-hidden rounded-full"
      >
        <Primitive.Indicator
          data-slot="progress-indicator"
          style={{ width: "100%" }}
          render={
            <motion.div
              initial={false}
              animate={{ transform: `translateX(${percent - 100}%)` }}
              transition={
                reduce
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 230, damping: 27 }
              }
              className="block h-full w-full rounded-full"
            />
          }
        />
      </Primitive.Track>
    </Primitive.Root>
  );
}
