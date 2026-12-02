'use client';

import {
  CalendarDays, ChevronDown, ChevronRight, CircleHelp, Ellipsis, History, LayoutGrid, Luggage,
  ReceiptText, RefreshCw, Scale, Settings2, UserRound, Users, WalletCards, WifiOff,
} from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { isOwner, memberFor, viewerOf, type Demo } from './model';
import { Avatar, Dialog, MoneyNotices } from './ui';
import { tripHref } from './workspace-route';
import { watchPwaUpdates } from './pwa-update';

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

function Navigation({ desktop, active, data, onMore, moreOpen }: { desktop?: boolean; active: string; data: Demo; onMore?: () => void; moreOpen?: boolean }) {
  return <nav className={desktop ? 'side-nav' : 'bottom-nav'} aria-label={desktop ? 'Điều hướng chuyến đi' : 'Điều hướng chính'}>
    {(desktop ? [...tabs, ...extra] : tabs).map(({ id, label, Icon }) =>
      <a key={id} href={tripHref(data, id)} aria-current={active === id ? 'page' : undefined}>
        <span className="nav-icon"><Icon size={20} strokeWidth={active === id ? 2.3 : 1.8} aria-hidden /></span><span>{label}</span>
      </a>)}
    {!desktop && <button type="button" aria-label="Thêm mục điều hướng" aria-haspopup="dialog" aria-expanded={moreOpen}
      className={extra.some(item => item.id === active) ? 'nav-current' : undefined} onClick={onMore}>
      <span className="nav-icon"><Ellipsis size={21} aria-hidden /></span><span>Thêm</span>
    </button>}
  </nav>;
}

export function WorkspaceShell({ hash, route, data, profileName, publicPage, refresh, updateBusy, moneyLayout, notices, noticeError, children }: {
  hash: string; route: string; data?: Demo; profileName?: string; publicPage?: boolean; refresh?: () => void; updateBusy?: boolean; children: ReactNode;
  moneyLayout?: boolean; notices?: ReactNode; noticeError?: string;
}) {
  const form = route === 'them-khoan-chi' || route === 'sua-khoan-chi';
  const active = route === 'khoan-chi' || form ? 'chi-tieu' : route === 'quyet-toan' ? 'so-du' : route === 'loi-moi' ? 'thanh-vien' : route;
  const viewer = data && memberFor(data, viewerOf(data));
  const online = useOnline();
  useServiceWorker();
  const [moreOpen, setMoreOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  const lastHash = useRef(hash);
  const home = data ? tripHref(data, 'tong-quan') : publicPage ? '#dang-nhap' : '#chuyen-di';
  const messages = <>
    {!online && <p className="inline-note workspace-notice" role="status"><WifiOff size={17} aria-hidden /> Ngoại tuyến · Cần kết nối mạng để đồng bộ</p>}
    {notices}
  </>;

  useEffect(() => {
    if (lastHash.current === hash) return;
    const screenChanged = lastHash.current.split('?')[0] !== hash.split('?')[0];
    lastHash.current = hash;
    setMoreOpen(false);
    if (!screenChanged) return;
    window.scrollTo(0, 0);
    main.current?.querySelector('.money-scroll')?.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [hash]);

  return <div className={'workspace' + (form ? ' workspace-form' : '') + (publicPage ? ' workspace-public' : '')} data-pwa-busy={updateBusy || undefined}>
    {!publicPage && <aside className="sidebar">
      <Brand target={home} />
      <a className="trip-switcher" href="#chuyen-di" aria-current={route === 'chuyen-di' ? 'page' : undefined}>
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
      <header className="app-header">
        <div className={publicPage ? undefined : 'mobile-brand'}><Brand target={home} /></div>
        {!publicPage && <div className="app-breadcrumb"><a href="#chuyen-di">Chuyến đi</a>{data && <><ChevronRight size={15} aria-hidden /><strong title={data.trip.name}>{data.trip.name}</strong></>}</div>}
        <div className="header-actions">
          {publicPage ? <a className="secondary-button compact" href={route === 'dang-ky' ? '#dang-nhap' : '#dang-ky'}>{route === 'dang-ky' ? 'Đăng nhập' : 'Đăng ký'}</a> : <>
            <a className="icon-button mobile-trips" href="#chuyen-di" aria-label="Danh sách chuyến đi"><Luggage size={21} aria-hidden /></a>
            {data && <a className="icon-button" href={tripHref(data, 'hoat-dong')} aria-label="Hoạt động chuyến đi" aria-current={route === 'hoat-dong' ? 'page' : undefined}><History size={21} aria-hidden /></a>}
            {refresh && <button className="icon-button refresh-button" onClick={refresh} aria-label="Làm mới dữ liệu"><RefreshCw size={19} aria-hidden /></button>}
            <a className="icon-button" href="#tai-khoan" aria-label="Tài khoản"><UserRound size={21} aria-hidden /></a>
          </>}
        </div>
      </header>
      <main className={'main' + (active === 'tong-quan' && data ? ' main-overview' : '')} tabIndex={-1} ref={main}>
        <MoneyNotices.Provider value={moneyLayout ? { messages, error: noticeError } : {}}>
          {!moneyLayout && messages}
          {children}
        </MoneyNotices.Provider>
      </main>
    </div>
    {!publicPage && !form && data && <Navigation active={active} data={data} onMore={() => setMoreOpen(true)} moreOpen={moreOpen} />}
    {moreOpen && data && <Dialog title="Mục khác trong chuyến đi" onClose={() => setMoreOpen(false)}>
      <nav className="more-nav" aria-label="Các mục khác">
        {extra.map(({ id, label, Icon }) =>
          <a key={id} href={tripHref(data, id)} aria-current={active === id ? 'page' : undefined} onClick={() => setMoreOpen(false)}>
            <Icon size={20} aria-hidden /><span>{label}</span><ChevronRight size={17} aria-hidden />
          </a>)}
        <a href="#tai-khoan" onClick={() => setMoreOpen(false)}><UserRound size={20} aria-hidden /><span>Tài khoản</span><ChevronRight size={17} aria-hidden /></a>
        <a href="#tro-giup" onClick={() => setMoreOpen(false)}><CircleHelp size={20} aria-hidden /><span>Trợ giúp</span><ChevronRight size={17} aria-hidden /></a>
      </nav>
    </Dialog>}
  </div>;
}
