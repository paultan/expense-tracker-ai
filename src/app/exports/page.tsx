import type { Metadata } from 'next';
import { ExportHub } from '@/components/cloud/hub/ExportHub';

export const metadata: Metadata = { title: 'Export & share' };

export default function ExportsPage() {
  return <ExportHub />;
}
