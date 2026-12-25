"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface CalendarEvent {
  id: string;
  startDate: string;
  status: "a_venir" | "en_cours" | "passe";
}

const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const MONTH_LABELS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

const STATUS_DOT: Record<CalendarEvent["status"], string> = {
  a_venir: "bg-green-500",
  en_cours: "bg-blue-500",
  passe: "bg-gray-300",
};

function buildMonthGrid(year: number, month: number): Date[] {
  const first = new Date(year, month, 1);
  // Monday-first offset
  const startOffset = (first.getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - startOffset);
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    return d;
  });
}

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function EventCalendar({
  events, onMonthChange,
}: {
  events: CalendarEvent[];
  onMonthChange?: (monthKey: string) => void;
}) {
  const today = useMemo(() => new Date(), []);
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent["status"][]>();
    for (const e of events) {
      const key = dateKey(new Date(e.startDate));
      const list = map.get(key) ?? [];
      list.push(e.status);
      map.set(key, list);
    }
    return map;
  }, [events]);

  const grid = useMemo(() => buildMonthGrid(cursor.getFullYear(), cursor.getMonth()), [cursor]);

  function changeMonth(delta: number) {
    const next = new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1);
    setCursor(next);
    onMonthChange?.(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`);
  }

  const todayKey = dateKey(today);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      <h3 className="text-sm font-bold text-gray-800 mb-4">Calendrier des événements</h3>

      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={() => changeMonth(-1)}
          aria-label="Mois précédent"
          className="p-1.5 rounded-lg text-gray-400 hover:text-primary hover:bg-gray-50 transition-colors"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="text-sm font-semibold text-gray-700">
          {MONTH_LABELS[cursor.getMonth()]} {cursor.getFullYear()}
        </span>
        <button
          type="button"
          onClick={() => changeMonth(1)}
          aria-label="Mois suivant"
          className="p-1.5 rounded-lg text-gray-400 hover:text-primary hover:bg-gray-50 transition-colors"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center mb-1">
        {WEEKDAYS.map((d) => (
          <span key={d} className="text-[10px] font-semibold text-gray-400 uppercase">{d}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {grid.map((d) => {
          const inMonth = d.getMonth() === cursor.getMonth();
          const key = dateKey(d);
          const dayEvents = eventsByDay.get(key) ?? [];
          const isToday = key === todayKey;
          return (
            <div
              key={key}
              className={cn(
                "relative flex flex-col items-center justify-center h-9 rounded-lg text-xs",
                !inMonth && "text-gray-300",
                inMonth && !isToday && "text-gray-600",
                isToday && "bg-primary text-white font-bold"
              )}
            >
              <span>{d.getDate()}</span>
              {dayEvents.length > 0 && (
                <span className="absolute bottom-1 flex items-center gap-0.5">
                  {dayEvents.slice(0, 3).map((status, i) => (
                    <span key={i} className={cn("w-1 h-1 rounded-full", isToday ? "bg-white" : STATUS_DOT[status])} />
                  ))}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-4 mt-4 text-[11px] text-gray-500">
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-500" /> Événement à venir</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500" /> En cours</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-gray-300" /> Passé</span>
      </div>
    </div>
  );
}
