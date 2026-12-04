'use client';


import { Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from './components/ui/button';

export type ExpenseButtonPosition = { x: number; y: number };
export const defaultExpensePosition: ExpenseButtonPosition = { x: 0.5, y: 1 };
export const expensePositionKey = 'sharebill-expense-button-position';

function buttonPositionStyle(position: ExpenseButtonPosition) {
  return {
    left: `${position.x * 100}%`,
    top: `${position.y * 100}%`,
    transform: `translate3d(-${position.x * 100}%, -${position.y * 100}%, 0)`,
  };
}

export function FloatingExpense({ href, position, onMove }: {
  href: string; position: ExpenseButtonPosition; onMove: (position: ExpenseButtonPosition) => void;
}) {
  const [current, setCurrent] = useState(position);
  const area = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    id: number; x: number; y: number; width: number; height: number;
    origin: ExpenseButtonPosition; position: ExpenseButtonPosition;
  } | undefined>(undefined);
  const moved = useRef(false);
  useEffect(() => { setCurrent(position); }, [position]);

  return <div className="expense-button-area" ref={area}>
    <Button asChild><a className="floating-expense" href={href} aria-label="Thêm khoản chi" draggable={false}
      style={buttonPositionStyle(current)}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0 || !area.current) return;
        moved.current = false;
        const bounds = area.current.getBoundingClientRect();
        drag.current = {
          id: event.pointerId, x: event.clientX, y: event.clientY, origin: current, position: current,
          width: Math.max(1, bounds.width - event.currentTarget.offsetWidth),
          height: Math.max(1, bounds.height - event.currentTarget.offsetHeight),
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const start = drag.current;
        if (!start || start.id !== event.pointerId) return;
        const dx = event.clientX - start.x, dy = event.clientY - start.y;
        if (!moved.current && Math.hypot(dx, dy) < 8) return;
        moved.current = true;
        start.position = {
          x: Math.max(0, Math.min(1, start.origin.x + dx / start.width)),
          y: Math.max(0, Math.min(1, start.origin.y + dy / start.height)),
        };
        // Keep pointer movement independent of React rendering and network updates.
        Object.assign(event.currentTarget.style, buttonPositionStyle(start.position));
      }}
      onPointerUp={event => {
        const start = drag.current;
        if (!start || start.id !== event.pointerId) return;
        drag.current = undefined;
        if (moved.current) { setCurrent(start.position); onMove(start.position); }
      }}
      onPointerCancel={event => {
        if (drag.current) Object.assign(event.currentTarget.style, buttonPositionStyle(drag.current.origin));
        drag.current = undefined;
      }}
      onClick={event => { if (moved.current && event.detail > 0) event.preventDefault(); }}>
      <Plus size={26} aria-hidden />
    </a></Button>
  </div>;
}
