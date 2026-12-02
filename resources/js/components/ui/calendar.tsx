"use client";

import { cn } from "@/lib/utils";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react";
import type * as React from "react";
import { DayPicker } from "react-day-picker";

const buttonClassNames =
  "relative flex size-(--cell-size) text-sm items-center justify-center text-foreground not-in-data-selected:hover:bg-secondary disabled:pointer-events-none disabled:opacity-35 [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4 transition-colors duration-150";

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  fromYear = new Date().getFullYear() - 100,
  toYear = new Date().getFullYear() + 100,
  ...props
}: React.ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      captionLayout="dropdown"
      fromYear={fromYear}
      toYear={toYear}
      className={cn(
        "p-1 w-full flex justify-center overflow-hidden",
        "[--cell-size:36px] sm:[--cell-size:34px]",
        className
      )}
      classNames={{
        months: "flex flex-col gap-y-3 justify-center",
        month: "flex flex-col gap-y-3 items-center",
        month_caption: "relative flex items-center justify-center p-0.5 w-full gap-2",
        caption_label:
          "hidden",
        nav: "absolute inset-x-0 flex items-center justify-between",
        dropdowns: "flex items-center gap-1.5 z-20",
        dropdown: "flex items-center border border-border bg-card px-2 py-1 text-[11px] tabular-nums text-foreground cursor-pointer transition-colors duration-150 hover:border-foreground/30",
        dropdown_month: "shrink-0",
        dropdown_year: "shrink-0",
        button_previous: cn(
          buttonClassNames,
          "z-10 bg-transparent text-muted-foreground hover:text-foreground"
        ),
        button_next: cn(
          buttonClassNames,
          "z-10 bg-transparent text-muted-foreground hover:text-foreground"
        ),
        month_grid: "mx-auto border-collapse",
        weekdays: "flex justify-center",
        weekday:
          "flex size-(--cell-size) items-center justify-center text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground",
        week: "flex mt-0.5 justify-center",
        day: cn(
          buttonClassNames,
          "font-normal text-foreground",
          "data-today:font-medium data-today:underline data-today:underline-offset-4",
          "data-selected:bg-primary data-selected:text-primary-foreground data-selected:font-medium",
          "data-disabled:opacity-35",
          "data-outside:text-muted-foreground"
        ),
        day_button: "size-full border-0 bg-transparent p-0 cursor-pointer",
        range_start: "",
        range_end: "",
        range_middle: "data-selected:bg-primary/10 data-selected:text-inherit",
        ...classNames,
      }}
      components={{
        Chevron: (props) => {
          if (props.orientation === "left") {
            return <ChevronLeftIcon {...props} />;
          }
          return <ChevronRightIcon {...props} />;
        },
      }}
      {...props}
    />
  );
}

export { Calendar };
