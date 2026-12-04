import { Button } from './components/ui/button';
import { NativeSelect, NativeSelectOption } from './components/ui/native-select';
import { Building2, CarFront, ChevronDown, ChevronLeft, CircleEllipsis, Compass, Ellipsis, ShoppingBag, Ticket, Utensils, X, type LucideIcon } from 'lucide-react';
import { createContext, useContext, useEffect, useRef, type ComponentPropsWithRef, type ReactNode } from 'react';
import { categories, dateRange, type Category, type Demo, type Member, money } from './model';
import { Avatar as AvatarRoot, AvatarFallback } from './components/ui/avatar';
import { Dialog as DialogRoot, DialogContent, DialogTitle } from './components/ui/dialog';

export const TripPageContext = createContext<{ data: Demo; openInfo: () => void; openMore: () => void; moreOpen: boolean; home: string } | undefined>(undefined);

export function balanceTone(net: number | undefined, withoutCosts = false) {
  if (net === undefined) return 'money-state-unavailable';
  if (withoutCosts) return 'money-state-unassigned';
  return net < 0 ? 'money-state-pay' : net > 0 ? 'money-state-receive' : 'money-state-balanced';
}

export const categoryIcons: Record<Category, LucideIcon> = {
  stay: Building2, food: Utensils, transport: CarFront, fun: Compass, tickets: Ticket, shopping: ShoppingBag, other: CircleEllipsis,
};

export function CategoryIcon({ category }: { category: Category }) {
  const Icon = categoryIcons[category];
  return <span className={`tile-icon category-${category}`}><Icon size={20} aria-hidden /></span>;
}

export function Avatar({ member }: { member?: Member }) {
  const [initial] = Array.from(member?.name ?? '');
  return <AvatarRoot className={`avatar tone-${(member?.tone ?? 0) % 5}`} aria-hidden><AvatarFallback>{initial?.toLocaleUpperCase('vi')}</AvatarFallback></AvatarRoot>;
}

export function PageTitle({ title, description, back, children }: {
  title: string; description?: string; back?: string; children?: ReactNode;
}) {
  const trip = useContext(TripPageContext);
  const backHref = trip && back?.includes('/tong-quan') ? trip.home : back;
  const tripHome = trip && ['Chi tiêu', 'Số dư & quyết toán', 'Lịch trình chuyến đi', 'Thành viên & phân quyền'].includes(title);
  const status = trip?.data.remote?.suspended ? 'suspended' : trip?.data.trip.closed ? 'archived' : 'active';
  const statusLabel = status === 'suspended' ? 'Tạm khóa' : status === 'archived' ? 'Đã chốt' : 'Đang mở';
  if (tripHome) return <div className="page-title page-title-trip">
    <div className="trip-title-content">
      <Button variant="ghost" type="button" className="trip-title-button" onClick={trip.openInfo} aria-label="Thông tin chuyến đi">
        <span>{trip.data.trip.name}</span><ChevronDown size={18} aria-hidden />
      </Button>
      <div className="trip-screen-caption"><h1>{title}</h1>{title === 'Chi tiêu' && <span> · {dateRange(trip.data.trip)}</span>}</div>
    </div>
    {title === 'Chi tiêu' && <span className="trip-state-badge" data-status={status}>{statusLabel}</span>}
    {children}
    <Button variant="ghost" className="trip-more-button icon-button" type="button" aria-label="Thêm mục điều hướng" aria-haspopup="dialog" aria-expanded={trip.moreOpen} onClick={trip.openMore}><Ellipsis size={19} aria-hidden /></Button>
  </div>;
  return <div className="page-title">
    {backHref && <Button asChild variant="ghost" ><a className="icon-button back" href={backHref} aria-label="Quay lại"><ChevronLeft size={22} aria-hidden /></a></Button>}
    <div><h1>{title}</h1>{trip ? <Button variant="ghost" type="button" className="trip-context" onClick={trip.openInfo} aria-label="Thông tin chuyến đi">
      <span>{trip.data.trip.name}</span><small data-status={trip.data.remote?.suspended ? 'suspended' : trip.data.trip.closed ? 'archived' : 'active'}>{trip.data.remote?.suspended ? 'Tạm khóa' : trip.data.trip.closed ? 'Đã chốt' : 'Đang mở'}</small>
    </Button> : description && <p>{description}</p>}</div>
    {children}
    {trip && !['Thêm khoản chi', 'Sửa khoản chi'].includes(title) && <Button variant="ghost" className="trip-more-button icon-button" type="button" aria-label="Thêm mục điều hướng" aria-haspopup="dialog" aria-expanded={trip.moreOpen} onClick={trip.openMore}><Ellipsis size={19} aria-hidden /></Button>}
  </div>;
}

export function SectionLinks({ sections }: { sections: { id: string; label: string }[] }) {
  return <nav className="section-links" aria-label="Đi tới mục trong trang">
    {sections.map(({ id, label }) => <Button variant="ghost" type="button" key={id} className="pill" onClick={() => {
      const heading = document.getElementById(id);
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: 'start' });
    }}>{label}</Button>)}
  </nav>;
}

export const MoneyNotices = createContext<{ messages?: ReactNode; error?: string }>({});

export function MoneyScreen({ header, children, footer, label, className = '', scrollKey, form }: {
  header: ReactNode; children: ReactNode; footer?: ReactNode; label: string; className?: string; scrollKey?: string;
  form?: ComponentPropsWithRef<'form'>;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  const { messages, error } = useContext(MoneyNotices);
  useEffect(() => {
    if (scrollKey !== undefined) scroll.current?.scrollTo(0, 0);
  }, [scrollKey]);
  useEffect(() => {
    if (error) scroll.current?.scrollTo(0, 0);
  }, [error]);
  const content = <>
    <div className="money-fixed">{header}</div>
    <div className="money-scroll" role="region" aria-label={label} tabIndex={0} ref={scroll}>{messages}{children}</div>
    {footer}
  </>;
  const classes = `money-screen ${className}`;
  return form ? <form {...form} className={classes}>{content}</form> : <div className={classes}>{content}</div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}

export function Amount({ value, signed = false }: { value: number; signed?: boolean }) {
  return <span className="amount">{signed && value > 0 ? '+' : ''}{money(value)}</span>;
}

export function CategorySelect({ value, onChange, remote }: { value: Category; onChange: (value: Category) => void; remote?: boolean }) {
  return <NativeSelect name="category" aria-label="Danh mục" value={value} onChange={event => onChange(event.target.value as Category)}>
    {Object.entries(categories).filter(([id]) => !remote || id !== 'fun').map(([id, label]) => <NativeSelectOption key={id} value={id}>{label}</NativeSelectOption>)}
  </NativeSelect>;
}

export const MutationFeedback = createContext<{ busy: boolean; offline?: boolean; error: string; recovery?: { label: string; href: string } }>({ busy: false, error: '' });

export function Dialog({ title, onClose, children, summary, footer, className = '' }: { title: string; onClose: () => void; children: ReactNode; summary?: ReactNode; footer?: ReactNode; className?: string }) {
  const scroll = useRef<HTMLDivElement>(null);
  const returnFocus = useRef(typeof document === 'undefined' ? null : document.activeElement as HTMLElement | null);
  const feedback = useContext(MutationFeedback);
  useEffect(() => {
    if (feedback.error || feedback.offline) scroll.current?.scrollTo({ top: 0 });
  }, [feedback.error, feedback.offline]);
  return <DialogRoot open onOpenChange={open => { if (!open && !feedback.busy) onClose(); }}>
    <DialogContent className={'sharebill-dialog ' + className} data-pwa-dialog="true" aria-describedby={undefined} showCloseButton={false}
      onCloseAutoFocus={event => { event.preventDefault(); if (returnFocus.current?.isConnected) returnFocus.current.focus({ preventScroll: true }); }}
      onPointerDownOutside={event => event.preventDefault()} onEscapeKeyDown={event => { if (feedback.busy) event.preventDefault(); }}>
    <div className="dialog-header"><DialogTitle>{title}</DialogTitle>
      <Button variant="ghost" type="button" className="icon-button" autoFocus disabled={feedback.busy} aria-label="Đóng" onClick={onClose}><X size={21} aria-hidden /></Button>
    </div>
    {summary && <div className="dialog-summary">{summary}</div>}
    <div className="dialog-scroll" ref={scroll}>
      {feedback.busy && <p role="status">Đang lưu…</p>}
      {feedback.offline && !feedback.busy && <p role="status">Cần kết nối mạng để gửi thao tác. Bạn có thể đóng cửa sổ này.</p>}
      {feedback.error && <p className="inline-note error" role="alert">{feedback.error}</p>}
      {feedback.recovery && <Button asChild variant="outline" ><a className="secondary-button" href={feedback.recovery.href}>{feedback.recovery.label}</a></Button>}
      <div className="dialog-content" inert={feedback.busy || feedback.offline || undefined}>{children}</div>
    </div>
    {footer && <div className="dialog-footer" inert={feedback.busy || feedback.offline || undefined}>{footer}</div>}
    </DialogContent>
  </DialogRoot>;
}
