"use client";

import { motion } from "motion/react";
import type { ComponentProps } from "react";
import { springSnappy } from "@/lib/motion";

type ButtonProps = ComponentProps<typeof motion.button>;

export function PressableButton({ children, disabled, ...props }: ButtonProps) {
  return (
    <motion.button
      whileHover={disabled ? undefined : { y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={springSnappy}
      disabled={disabled}
      {...props}
    >
      {children}
    </motion.button>
  );
}
