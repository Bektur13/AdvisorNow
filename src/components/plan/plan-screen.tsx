"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useStudent } from "@/components/student-context";
import { TranscriptUpload } from "@/components/transcript/transcript-upload";
import { PlanView } from "./plan-view";
import { usePlanGenerator } from "./use-plan-generator";

/**
 * My Plan: until the student adds their courses, an upload screen. Once they
 * save their transcript, the plan is generated right away.
 */
export function PlanScreen() {
  const { transcript } = useStudent();
  const generator = usePlanGenerator();
  const [replacing, setReplacing] = useState(false);
  const [saved, setSaved] = useState(false);

  function onSaved() {
    setReplacing(false);
    setSaved(true);
    // Saving is done, so the server already has the new courses.
    void generator.generate("");
  }

  if ((!transcript && !saved) || replacing) {
    return <TranscriptUpload onSaved={onSaved} onCancel={transcript ? () => setReplacing(false) : undefined} />;
  }
  if (!transcript) {
    // Saved, waiting for the page to reload with the new courses.
    return (
      <div className="mx-auto max-w-5xl p-6 lg:p-8">
        <Card className="items-center py-16 text-center">
          <CardContent className="flex flex-col items-center gap-3">
            <Loader2 className="size-8 animate-spin text-violet-600" />
            <p className="font-medium">{generator.progress ?? "Loading your courses…"}</p>
          </CardContent>
        </Card>
      </div>
    );
  }
  return <PlanView generator={generator} onReplaceTranscript={() => setReplacing(true)} />;
}
