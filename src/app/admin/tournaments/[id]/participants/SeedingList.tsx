"use client";
import { useState, useTransition } from "react";
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext, verticalListSortingStrategy, useSortable, arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { reseedEntries } from "./actions";

export type SeedRow = { id: number; name: string };

function Row({ row, seed }: { row: SeedRow; seed: number }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: row.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1 }}
      className="adm-seed-row"
      {...attributes}
      {...listeners}
    >
      <span className="adm-seed-handle" aria-hidden>⠿</span>
      <span className="adm-seed-num">{seed}</span>
      <span className="adm-seed-name">{row.name}</span>
    </li>
  );
}

export function SeedingList({
  tournamentId, initial,
}: {
  tournamentId: number;
  initial: SeedRow[];
}) {
  const [rows, setRows] = useState(initial);
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = rows.findIndex((r) => r.id === active.id);
    const newIndex = rows.findIndex((r) => r.id === over.id);
    const prev = rows;
    const next = arrayMove(rows, oldIndex, newIndex);
    setRows(next);
    setErr(null);
    startTransition(async () => {
      const res = await reseedEntries(tournamentId, next.map((r) => r.id));
      if ("error" in res) {
        setRows(prev);
        setErr(res.error);
      }
    });
  }

  return (
    <div>
      <p className="adm-seed-hint">Trage participanții pentru a seta seeding-ul.{pending && " Salvez…"}</p>
      {err && <div className="adm-msg adm-msg-err">{err}</div>}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={rows.map((r) => r.id)} strategy={verticalListSortingStrategy}>
          <ul className="adm-seed-list">
            {rows.map((row, i) => (
              <Row key={row.id} row={row} seed={i + 1} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
    </div>
  );
}
