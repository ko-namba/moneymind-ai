"use client";

import { useRouter } from "next/navigation";
import { SeedDataButton } from "@/components/SeedDataButton";

type DevSeedControlProps = {
  expenseCount: number;
};

export function DevSeedControl({ expenseCount }: DevSeedControlProps) {
  const router = useRouter();

  return (
    <SeedDataButton
      expenseCount={expenseCount}
      onSeeded={async () => {
        router.refresh();
      }}
    />
  );
}
