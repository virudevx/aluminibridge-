"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { TextArea } from "@/components/ui/Field";

interface ManualCopyModalProps {
  text: string | null;
  onClose: () => void;
}

/**
 * Accessible fallback dialog shown when navigator.clipboard.writeText is blocked.
 */
export function ManualCopyModal({ text, onClose }: ManualCopyModalProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (text === null) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [text, onClose]);

  if (text === null) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="clipboard-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
    >
      <Card className="w-full max-w-lg shadow-xl">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle id="clipboard-modal-title">Copy Message Manually</CardTitle>
          <button
            type="button"
            aria-label="Close manual copy dialog"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-[#475569]">
            Automatic clipboard access was blocked by your browser. Select and copy the
            text below before pasting on LinkedIn.
          </p>
          <TextArea
            ref={textareaRef}
            rows={6}
            readOnly
            value={text}
            aria-label="Message text to copy"
          />
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              textareaRef.current?.focus();
              textareaRef.current?.select();
            }}
          >
            Select all
          </Button>
          <Button variant="primary" size="sm" onClick={onClose}>
            Done
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
