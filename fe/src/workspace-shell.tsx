'use client';
import { Button } from './components/ui/button';

import {
  CalendarDays, ChevronDown, ChevronRight, CircleHelp, Ellipsis, History, LayoutGrid, Luggage,
  ReceiptText, RefreshCw, Scale, Settings2, UserRound, Users, WalletCards, WifiOff,
} from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { canWrite, dateRange, isOwner, memberFor, sharingMembers, viewerOf, type Demo } from './model';
import { Avatar, Dialog, MoneyNotices, TripPageContext } from './ui';
import { usePhoneLayout } from './responsive';
import { readWorkspaceRoute, tripHref } from './workspace-route';
import { watchPwaUpdates } from './pwa-update';
import { defaultExpensePosition, expensePositionKey, FloatingExpense, type ExpenseButtonPosition } from './floating-expense';

const tabs = [
  { id: 'tong-quan', label: 'Tổng quan', Icon: LayoutGrid },
  { id: 'chi-tieu', label: 'Chi tiêu', Icon: ReceiptText },
  { id: 'so-du', label: 'Số dư', Icon: Scale },
  { id: 'thanh-vien', label: 'Thành viên', Icon: Users },
];
const extra = [
  { id: 'lich-trinh', label: 'Lịch trình', Icon: CalendarDays },
  { id: 'hoat-dong', label: 'Hoạt động', Icon: History },
  { id: 'cai-dat', label: 'Cài đặt chuyến đi', Icon: Settings2 },
];
const phoneTabs = [tabs[1], { id: 'lich-trinh', label: 'Lịch trình', Icon: CalendarDays }, tabs[2], tabs[3]];

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

function subscribeNetwork(listener: () => void) {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
}

export function useHash() {
  return useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => '');
}

export function useOnline() {
  return useSyncExternalStore(subscribeNetwork, () => navigator.onLine, () => true);
}

export function useServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return watchPwaUpdates();
  }, []);
}

function Brand({ target }: { target: string }) {
  return <a className="brand" href={target} aria-label="ShareBill, về trang chính">
    <span className="brand-icon"><WalletCards size={23} strokeWidth={2.1} aria-hidden /></span><strong>Share<span>Bill</span></strong>
  </a>;
}

function Navigation({ desktop, active, data, onMore, moreOpen }: {
  desktop?: boolean; active: string; data: Demo; onMore?: () => void; moreOpen?: boolean;
}) {
  return <nav className={desktop ? 'side-nav' : 'bottom-nav'} aria-label={desktop ? 'Điều hướng chuyến đi' : 'Điều hướng chính'}>
    {(desktop ? [...tabs, ...extra] : phoneTabs).map(({ id, label, Icon }) =>
      <a key={id} href={tripHref(data, id)} aria-current={active === id ? 'page' : undefined}>
        <span className="nav-icon"><Icon size={20} strokeWidth={active === id ? 2.3 : 1.8} aria-hidden /></span><span>{label}</span>
      </a>)}
    {!desktop && <Button variant="ghost" type="button" aria-label="Thêm mục điều hướng" aria-haspopup="dialog" aria-expanded={moreOpen}
      className={moreOpen || extra.some(item => item.id !== 'lich-trinh' && item.id === active) ? 'nav-current' : undefined} onClick={onMore}>
      <span className="nav-icon"><Ellipsis size={21} aria-hidden /></span><span>Khác</span>
    </Button>}
  </nav>;
}

export function WorkspaceShell({ hash, route, data, profileName, publicPage, refresh, updateBusy, moneyLayout, notices, noticeError, children }: {
  hash: string; route: string; data?: Demo; profileName?: string; publicPage?: boolean; refresh?: () => void; updateBusy?: boolean; children: ReactNode;
  moneyLayout?: boolean; notices?: ReactNode; noticeError?: string;
}) {
  const form = route === 'them-khoan-chi' || route === 'sua-khoan-chi';
  const phone = usePhoneLayout();
  const active = route === 'khoan-chi' || form ? 'chi-tieu' : route === 'quyet-toan' ? 'so-du' : route === 'loi-moi' ? 'thanh-vien' : route;
  const viewer = data && memberFor(data, viewerOf(data));
  const online = useOnline();
  useServiceWorker();
  const [moreOpen, setMoreOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [expensePosition, setExpensePosition] = useState(defaultExpensePosition);
  const showExpenseButton = phone && data && canWrite(data) && ['chi-tieu', 'so-du', 'thanh-vien', 'lich-trinh'].includes(route) && !readWorkspaceRoute(hash).id;
  const main = useRef<HTMLElement>(null);
  const lastHash = useRef(hash);
  const home = data ? tripHref(data, phone ? 'chi-tieu' : 'tong-quan') : publicPage ? '#dang-nhap' : '#chuyen-di';
  const messages = <>
    {!online && <p className="inline-note workspace-notice" role="status"><WifiOff size={17} aria-hidden /> Ngoại tuyến · Cần kết nối mạng để đồng bộ</p>}
    {notices}
  </>;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(expensePositionKey) ?? 'null');
      if (saved && [saved.x, saved.y].every(value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1)) setExpensePosition(saved);
    } catch { /* Use the default position when device preferences are unavailable. */ }
  }, []);

  function moveExpenseButton(position: ExpenseButtonPosition) {
    setExpensePosition(position);
    try { localStorage.setItem(expensePositionKey, JSON.stringify(position)); } catch { /* Keep the position for this tab. */ }
  }

  useEffect(() => {
    if (lastHash.current === hash) return;
    const screenChanged = lastHash.current.split('?')[0] !== hash.split('?')[0];
    lastHash.current = hash;
    setMoreOpen(false);
    setInfoOpen(false);
    if (!screenChanged) return;
    window.scrollTo(0, 0);
    main.current?.querySelector('.money-scroll')?.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [hash]);

  return <div className={'workspace' + (form ? ' workspace-form' : '') + (publicPage ? ' workspace-public' : '') + (showExpenseButton ? ' has-expense-button' : '')} data-screen={route} data-pwa-busy={updateBusy || undefined}>
    {!publicPage && <aside className="sidebar">
      <Brand target={home} />
      <a className="trip-switcher" href="#chuyen-di?list=1" aria-current={route === 'chuyen-di' ? 'page' : undefined}>
        <span className="tile-icon"><Luggage size={19} aria-hidden /></span>
        <span><small>Chuyến đi của tôi</small><strong>{data?.trip.name ?? 'Danh sách chuyến đi'}</strong></span><ChevronDown size={17} aria-hidden />
      </a>
      {data && <Navigation desktop active={active} data={data} />}
      <a className="sidebar-help" href="#tro-giup" aria-current={route === 'tro-giup' ? 'page' : undefined}><CircleHelp size={19} aria-hidden /> Trợ giúp</a>
      <a className="sidebar-footer" href="#tai-khoan">
        {viewer ? <Avatar member={viewer} /> : <span className="avatar"><UserRound size={17} aria-hidden /></span>}
        <div><strong>{profileName ?? viewer?.name ?? 'Tài khoản'}</strong><span>{data && (isOwner(data) ? 'Chủ chuyến' : 'Thành viên')}</span></div><ChevronRight size={17} aria-hidden />
      </a>
    </aside>}
    <div className="app">
      {!phone && <header className="app-header">
        <div className={publicPage ? undefined : 'mobile-brand'}><Brand target={home} /></div>
        {!publicPage && <div className="app-breadcrumb"><a href="#chuyen-di">Chuyến đi</a>{data && <><ChevronRight size={15} aria-hidden /><strong title={data.trip.name}>{data.trip.name}</strong></>}</div>}
        <div className="header-actions">
          {publicPage ? <Button asChild variant="outline" ><a className="secondary-button compact" href={route === 'dang-ky' ? '#dang-nhap' : '#dang-ky'}>{route === 'dang-ky' ? 'Đăng nhập' : 'Đăng ký'}</a></Button> : <>
            <Button asChild variant="ghost" ><a className="icon-button mobile-trips" href="#chuyen-di" aria-label="Danh sách chuyến đi"><Luggage size={21} aria-hidden /></a></Button>
            {data && <Button asChild variant="ghost" ><a className="icon-button" href={tripHref(data, 'hoat-dong')} aria-label="Hoạt động chuyến đi" aria-current={route === 'hoat-dong' ? 'page' : undefined}><History size={21} aria-hidden /></a></Button>}
            {refresh && <Button variant="ghost" className="icon-button refresh-button" onClick={refresh} aria-label="Làm mới dữ liệu"><RefreshCw size={19} aria-hidden /></Button>}
            <Button asChild variant="ghost" ><a className="icon-button" href="#tai-khoan" aria-label="Tài khoản"><UserRound size={21} aria-hidden /></a></Button>
          </>}
        </div>
      </header>}
      <main className={'main' + (active === 'tong-quan' && data ? ' main-overview' : '')} tabIndex={-1} ref={main}>
        <MoneyNotices.Provider value={moneyLayout ? { messages, error: noticeError } : {}}>
          {!moneyLayout && messages}
          <TripPageContext.Provider value={phone && data ? { data, openInfo: () => setInfoOpen(true), home } : undefined}>
            {children}
          </TripPageContext.Provider>
          {phone && ['thanh-toan', 'quay-lai-thanh-toan', 'tham-gia'].includes(route) && <Button asChild variant="ghost" ><a className="text-button public-exit" href={publicPage ? '#dang-nhap' : '#chuyen-di?list=1'}>
            {publicPage ? 'Về ShareBill · Đăng nhập' : 'Danh sách chuyến đi'}
          </a></Button>}
        </MoneyNotices.Provider>
      </main>
    </div>
    {!publicPage && !form && data && <Navigation active={active} data={data} onMore={() => setMoreOpen(true)} moreOpen={moreOpen} />}
    {showExpenseButton && !moreOpen && !infoOpen && <FloatingExpense href={tripHref(data, 'them-khoan-chi')} position={expensePosition} onMove={moveExpenseButton} />}
    {moreOpen && data && <Dialog title="Mục khác trong chuyến đi" className="mobile-sheet more-menu-sheet" onClose={() => setMoreOpen(false)}>
      <nav className="more-nav" aria-label="Các mục khác">
        <a href="#chuyen-di?list=1"><Luggage size={20} aria-hidden /><span>Đổi chuyến</span><ChevronRight size={17} aria-hidden /></a>
        <Button variant="ghost" type="button" onClick={() => { setMoreOpen(false); setInfoOpen(true); }}><Luggage size={20} aria-hidden /><span>Thông tin chuyến đi</span><ChevronRight size={17} aria-hidden /></Button>
        {extra.filter(item => item.id !== 'lich-trinh').map(({ id, label, Icon }) =>
          <a key={id} href={tripHref(data, id)} aria-current={active === id ? 'page' : undefined} onClick={() => setMoreOpen(false)}>
            <Icon size={20} aria-hidden /><span>{label}</span><ChevronRight size={17} aria-hidden />
          </a>)}
        <a href="#tai-khoan" onClick={() => setMoreOpen(false)}><UserRound size={20} aria-hidden /><span>Tài khoản</span><ChevronRight size={17} aria-hidden /></a>
        <a href={tripHref(data, 'tro-giup') + '?from=chi-tieu'} onClick={() => setMoreOpen(false)}><CircleHelp size={20} aria-hidden /><span>Trợ giúp</span><ChevronRight size={17} aria-hidden /></a>
        {refresh && <Button variant="ghost" type="button" onClick={() => { setMoreOpen(false); refresh(); }}><RefreshCw size={20} aria-hidden /><span>Tải lại</span></Button>}
        {phone && canWrite(data) && <fieldset className="expense-button-settings">
          <legend>Vị trí nút thêm khoản chi</legend>
          <Button variant="ghost" type="button" onClick={() => moveExpenseButton({ x: 0, y: 1 })}>Bên trái</Button>
          <Button variant="ghost" type="button" onClick={() => moveExpenseButton(defaultExpensePosition)}>Đặt lại ở giữa</Button>
        </fieldset>}
      </nav>
    </Dialog>}
    {infoOpen && data && <Dialog title="Thông tin chuyến đi" className="mobile-sheet trip-information-sheet" onClose={() => setInfoOpen(false)}>
      <h3>{data.trip.name}</h3>
      <dl className="trip-info">
        <div><dt>Trạng thái</dt><dd>{data.remote?.suspended ? 'Tạm khóa' : data.trip.closed ? 'Đã chốt' : 'Đang mở'}</dd></div>
        <div><dt>Địa điểm</dt><dd>{data.trip.place || 'Chưa chọn địa điểm'}</dd></div>
        <div><dt>Ngày</dt><dd>{dateRange(data.trip)}</dd></div>
        <div><dt>Múi giờ</dt><dd>{data.trip.timezone || 'Asia/Ho_Chi_Minh'}</dd></div>
        <div><dt>Thành viên</dt><dd>{sharingMembers(data).length}</dd></div>
      </dl>
      {data.trip.note && <p className="support-message">{data.trip.note}</p>}
      {isOwner(data) && <Button asChild variant="outline" ><a className="secondary-button" href={tripHref(data, 'cai-dat')}>Cài đặt chuyến đi</a></Button>}
    </Dialog>}
  </div>;
}
