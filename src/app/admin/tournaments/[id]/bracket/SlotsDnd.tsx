"use client";
import { createContext, useContext, useState, useTransition } from "react";
import {
  DndContext, DragOverlay, PointerSensor, TouchSensor, useSensor, useSensors,
  useDraggable, useDroppable, type DragEndEvent, type DragStartEvent,
} from "@dnd-kit/core";
import { moveBracketEntryAction } from "./actions";
import type { BracketEntryOption } from "./BracketView";

/*
 * Drag & drop pentru sloturile din runda 1: tragi un participant din pool
 * direct pe slotul din bracket. Tragi înapoi în pool ca să-l scoți.
 */

type Ctx = { editable: boolean; pending: boolean };
const SlotsCtx = createContext<Ctx>({ editable: false, pending: false });

export function EntryChip({ entry, from }: { entry: BracketEntryOption; from?: { matchId: number; slot: number } }) {
  const { editable } = useContext(SlotsCtx);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `entry-${entry.id}${from ? `@${from.matchId}:${from.slot}` : ""}`,
    data: { entryId: entry.id },
    disabled: !editable,
  });
  return (
    <span
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={`adm-chip${editable ? " is-draggable" : ""}${isDragging ? " is-dragging" : ""}`}
    >
      {entry.displayName}
    </span>
  );
}

/** Zona de drop pentru un slot din runda 1. Copiii sunt rândul de meci randat pe server. */
export function SlotDropZone({
  matchId, slot, occupied, children,
}: {
  matchId: number; slot: number; occupied: BracketEntryOption | null; children?: React.ReactNode;
}) {
  const { editable } = useContext(SlotsCtx);
  const { setNodeRef, isOver } = useDroppable({ id: `slot-${matchId}:${slot}`, data: { matchId, slot }, disabled: !editable });
  return (
    <div ref={setNodeRef} className={`adm-slot-drop${isOver ? " is-over" : ""}${editable ? " is-editable" : ""}`}>
      {occupied ? <EntryChip entry={occupied} from={{ matchId, slot }} /> : children ?? <span className="adm-slot-free">Trage aici</span>}
    </div>
  );
}

export function EntryPool({ entries }: { entries: BracketEntryOption[] }) {
  const { editable, pending } = useContext(SlotsCtx);
  const { setNodeRef, isOver } = useDroppable({ id: "pool", disabled: !editable });
  return (
    <div ref={setNodeRef} className={`adm-slot-pool${isOver ? " is-over" : ""}`}>
      {entries.length === 0
        ? <span className="adm-slot-free">Toți participanții sunt așezați.{pending ? " Salvez…" : ""}</span>
        : entries.map((e) => <EntryChip key={e.id} entry={e} />)}
    </div>
  );
}

export function SlotsDndProvider({
  tournamentId, editable, entries, children,
}: {
  tournamentId: number;
  editable: boolean;
  entries: BracketEntryOption[];
  children: React.ReactNode;
}) {
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [activeEntry, setActiveEntry] = useState<BracketEntryOption | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
  );

  function onDragStart(e: DragStartEvent) {
    const entryId = e.active.data.current?.entryId as number | undefined;
    setActiveEntry(entries.find((x) => x.id === entryId) ?? null);
  }

  function onDragEnd(e: DragEndEvent) {
    setActiveEntry(null);
    const { active, over } = e;
    if (!over) return;
    const entryId = active.data.current?.entryId as number | undefined;
    if (entryId == null) return;
    const target = over.id === "pool"
      ? null
      : { matchId: over.data.current!.matchId as number, slot: over.data.current!.slot as number };
    setErr(null);
    startTransition(async () => {
      const res = await moveBracketEntryAction(tournamentId, entryId, target);
      if (res.error) setErr(res.error);
    });
  }

  return (
    <SlotsCtx.Provider value={{ editable, pending }}>
      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
        {err && <div className="adm-msg adm-msg-err">{err}</div>}
        {children}
        <DragOverlay dropAnimation={null}>
          {activeEntry && <span className="adm-chip is-overlay">{activeEntry.displayName}</span>}
        </DragOverlay>
      </DndContext>
    </SlotsCtx.Provider>
  );
}
