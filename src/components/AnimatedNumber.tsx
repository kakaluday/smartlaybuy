"use client";

import NumberFlow from "@number-flow/react";
import { nzdFormat, numberFlowTiming } from "@/lib/motion";

type MoneyProps = {
  cents: number;
  className?: string;
};

export function AnimatedMoney({ cents, className }: MoneyProps) {
  return (
    <NumberFlow
      className={className}
      locales="en-NZ"
      format={nzdFormat}
      value={cents / 100}
      transformTiming={numberFlowTiming.transformTiming}
      spinTiming={numberFlowTiming.spinTiming}
      opacityTiming={numberFlowTiming.opacityTiming}
    />
  );
}

export function AnimatedInteger({
  value,
  className,
  suffix,
  prefix,
}: {
  value: number;
  className?: string;
  suffix?: string;
  prefix?: string;
}) {
  return (
    <NumberFlow
      className={className}
      locales="en-NZ"
      value={value}
      prefix={prefix}
      suffix={suffix}
      transformTiming={numberFlowTiming.transformTiming}
      spinTiming={numberFlowTiming.spinTiming}
      opacityTiming={numberFlowTiming.opacityTiming}
    />
  );
}
