import type { Metadata } from 'next';
import { AdminWorkspace } from '../../admin-workspace';
import { appName } from '../../brand';

export const metadata: Metadata = { title: `${appName} · Quản trị`, robots: { index: false, follow: false } };

export default function Page() {
  return <AdminWorkspace />;
}
