"use client";

import { useState } from "react";
import { updateTenderStatus } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

const STATUSES = [
  "GO",
  "NO_GO",
  "MAYBE",
  "EVALUATE",
  "BIDDING",
  "SUBMITTED",
];

interface Props {
  tenderId: string;
  currentStatus: string;
}

export default function StatusDropdown({ tenderId, currentStatus }: Props) {
  const [status, setStatus] = useState(currentStatus);
  const [loading, setLoading] = useState(false);

  const handleChange = async (value: string) => {
    try {
      setLoading(true);
      await updateTenderStatus(tenderId, value);
      setStatus(value);
      toast.success("Status updated successfully");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Select value={status} onValueChange={handleChange} disabled={loading}>
      <SelectTrigger className="w-[160px]">
        <SelectValue placeholder="Select status" />
      </SelectTrigger>

      <SelectContent>
        {STATUSES.map((s) => (
          <SelectItem key={s} value={s}>
            {s.replace("_", "-")}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
