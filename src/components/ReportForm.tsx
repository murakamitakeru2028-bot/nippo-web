"use client";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { TaskItem } from "@/app/page";
import TaskRow from "./TaskRow";

type Props = {
  date: string;
  onDateChange: (d: string) => void;
  tasks: TaskItem[];
  onAddTask: () => void;
  onUpdateTask: (id: string, updated: Partial<TaskItem>) => void;
  onRemoveTask: (id: string) => void;
  onReorderTasks: (oldIndex: number, newIndex: number) => void;
  reflection: string;
  onReflectionChange: (v: string) => void;
};

export default function ReportForm({
  date,
  onDateChange,
  tasks,
  onAddTask,
  onUpdateTask,
  onRemoveTask,
  onReorderTasks,
  reflection,
  onReflectionChange,
}: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = tasks.findIndex((t) => t.id === active.id);
    const newIndex = tasks.findIndex((t) => t.id === over.id);
    onReorderTasks(oldIndex, newIndex);
  };

  return (
    <div className="space-y-4">
      {/* 日付 */}
      <Section label="日付">
        <input
          type="date"
          value={date}
          onChange={(e) => onDateChange(e.target.value)}
          className="text-sm rounded-xl px-3 py-2 border-0 focus:outline-none focus:ring-2 bg-white w-full"
          style={{ color: "var(--apple-label)", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}
        />
      </Section>

      {/* タスク */}
      <Section
        label="タスク"
        action={
          <button
            onClick={onAddTask}
            className="text-sm font-medium transition-colors"
            style={{ color: "var(--apple-blue)" }}
          >
            ＋ 追加
          </button>
        }
      >
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={tasks.map((t) => t.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-2">
              {tasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onUpdate={onUpdateTask}
                  onRemove={onRemoveTask}
                  removable={tasks.length > 1}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </Section>

      {/* 振り返り */}
      <Section label="振り返り">
        <textarea
          value={reflection}
          onChange={(e) => onReflectionChange(e.target.value)}
          placeholder="今日の振り返りを入力..."
          rows={4}
          maxLength={500}
          className="w-full text-sm rounded-xl px-3 py-2.5 border-0 resize-none focus:outline-none focus:ring-2 bg-white"
          style={{
            color: "var(--apple-label)",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
          }}
        />
        <p className="text-right text-xs mt-1" style={{ color: "var(--apple-secondary)" }}>
          {reflection.length} / 500
        </p>
      </Section>
    </div>
  );
}

/* セクションラッパー */
function Section({
  label,
  action,
  children,
}: {
  label: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center justify-between px-1 mb-2">
        <span
          className="text-xs font-semibold uppercase tracking-wide"
          style={{ color: "var(--apple-secondary)" }}
        >
          {label}
        </span>
        {action}
      </div>
      {children}
    </div>
  );
}
