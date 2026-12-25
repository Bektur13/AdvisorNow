"use client";

import { useState } from "react";
import { ChevronsUpDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PROGRAM_CATEGORY_LABELS, type ProgramCategory } from "@/lib/college-types";
import { cn } from "@/lib/utils";

export type ProgramOption = {
  id: string;
  name: string;
  category: ProgramCategory;
  /** Detailed requirements are loaded, so the dashboard can run a full degree check. */
  detailed: boolean;
};

const CATEGORY_ORDER = Object.keys(PROGRAM_CATEGORY_LABELS) as ProgramCategory[];

/** Every typed word must appear in the program's name or type ("cs" style fuzzy matches are too loose). */
function matchWords(_value: string, search: string, keywords?: string[]) {
  const haystack = (keywords ?? []).join(" ").toLowerCase();
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return words.every((w) => haystack.includes(w)) ? 1 : 0;
}

/** A searchable list of every program, grouped by type. */
export function ProgramPicker({
  programs,
  value,
  onChange,
}: {
  programs: ProgramOption[];
  value: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = programs.find((p) => p.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label="Program"
          className="w-full justify-between font-normal"
        >
          <span className={cn("truncate", !selected && "text-muted-foreground")}>
            {selected?.name ?? `Search ${programs.length} programs`}
          </span>
          <ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-80 p-0" align="start">
        <Command filter={matchWords}>
          <CommandInput placeholder="Search, e.g. computer science, nursing, AS-T" />
          <CommandList>
            <CommandEmpty>No program matches that.</CommandEmpty>
            {CATEGORY_ORDER.map((category) => {
              const items = programs.filter((p) => p.category === category);
              if (!items.length) return null;
              return (
                <CommandGroup key={category} heading={PROGRAM_CATEGORY_LABELS[category]}>
                  {items.map((p) => (
                    <CommandItem
                      key={p.id}
                      value={p.id}
                      keywords={[p.name, PROGRAM_CATEGORY_LABELS[category]]}
                      data-checked={p.id === value}
                      onSelect={() => {
                        onChange(p.id);
                        setOpen(false);
                      }}
                    >
                      <span className="min-w-0 flex-1">{p.name}</span>
                      {p.detailed && (
                        <Badge variant="secondary" className="shrink-0">
                          Full degree check
                        </Badge>
                      )}
                    </CommandItem>
                  ))}
                </CommandGroup>
              );
            })}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
