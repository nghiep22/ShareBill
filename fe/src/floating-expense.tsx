'use client';


import { Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from './components/ui/button';

export type ExpenseButtonPosition = { x: number; y: number };
export const defaultExpensePosition: ExpenseButtonPosition = { x: 0.5, y: 1 };
export const expensePositionKey = 'sharebill-expense-button-position';

export function FloatingExpense({ href, position, onMove }: {
  href: string; position: ExpenseButtonPosition; onMove: (position: ExpenseButtonPosition) => void;
}) {
  const [current, setCurrent] = useState(position);
  const area = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; origin: ExpenseButtonPosition } | undefined>(undefined);
  const moved = useRef(false);
  useEffect(() => { setCurrent(position); }, [position]);

  return <div className="expense-button-area" ref={area}>
    <Button asChild><a className="floating-expense" href={href} aria-label="Thêm khoản chi" draggable={false}
      style={{ left: `${current.x * 100}%`, top: `${current.y * 100}%`, transform: `translate(-${current.x * 100}%, -${current.y * 100}%)` }}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        moved.current = false;
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, origin: current };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const start = drag.current;
        if (!start || start.id !== event.pointerId || !area.current) return;
        const dx = event.clientX - start.x, dy = event.clientY - start.y;
        if (!moved.current && Math.hypot(dx, dy) < 8) return;
        moved.current = true;
        const bounds = area.current.getBoundingClientRect();
        const width = Math.max(1, bounds.width - event.currentTarget.offsetWidth);
        const height = Math.max(1, bounds.height - event.currentTarget.offsetHeight);
        setCurrent({ x: Math.max(0, Math.min(1, start.origin.x + dx / width)), y: Math.max(0, Math.min(1, start.origin.y + dy / height)) });
      }}
      onPointerUp={event => {
        if (drag.current?.id !== event.pointerId) return;
        drag.current = undefined;
        if (moved.current) onMove(current);
      }}
      onPointerCancel={() => { if (drag.current) setCurrent(drag.current.origin); drag.current = undefined; }}
      onClick={event => { if (moved.current && event.detail > 0) event.preventDefault(); }}>
      <Plus size={26} aria-hidden />
    </a></Button>
  </div>;
}
