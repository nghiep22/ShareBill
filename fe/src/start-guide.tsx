'use client';

import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from './components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card';
import { isOwner, type Demo } from './model';
import { tripHref } from './workspace-route';
import { appName } from './brand';

export function StartGuide({ data, alwaysOpen = false }: { data?: Demo; alwaysOpen?: boolean }) {
  const key = 'sharebill-start-guide:' + (data?.remote?.tripId ?? 'trips');
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    try { setDismissed(localStorage.getItem(key) === 'hidden'); } catch { setDismissed(false); }
  }, [key]);
  if (dismissed && !alwaysOpen) return null;
  return <Card className="card start-guide">
    <CardHeader>
      <CardTitle asChild><h2>{data ? 'Bắt đầu chuyến đi' : `Bắt đầu với ${appName}`}</h2></CardTitle>
      {!alwaysOpen && <Button type="button" variant="ghost" size="icon" aria-label="Đóng hướng dẫn bắt đầu" onClick={() => {
        setDismissed(true);
        try { localStorage.setItem(key, 'hidden'); } catch { /* Keep the choice for this tab. */ }
      }}><X size={18} aria-hidden /></Button>}
    </CardHeader>
    <CardContent>
      <p>{data ? 'Người trả là người đã ứng tiền. Chọn những người cùng chia từng khoản trước khi lưu.' : 'Tạo chuyến đi, mời bạn và thêm khoản chi đầu tiên. Khi nhận link hoặc QR mời, mở link để tham gia đúng chuyến.'}</p>
      <div className="money-actions">
        {data && data.remote?.expenseCount === 0 && <Button asChild><a href={tripHref(data, 'them-khoan-chi')}>Thêm khoản chi đầu tiên</a></Button>}
        {data && isOwner(data) && <Button variant="outline" asChild><a href={tripHref(data, 'loi-moi')}>Mời bạn</a></Button>}
        {!data && <Button asChild><a href="#tao-chuyen">Tạo chuyến đầu tiên</a></Button>}
      </div>
    </CardContent>
  </Card>;
}
