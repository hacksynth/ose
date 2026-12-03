import { Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';

export default function Loading() {
  return (
    <main className="py-12">
      <Card className="flex min-h-64 items-center justify-center p-10 text-center">
        <div>
          <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin text-ink" />
          <p className="text-sm font-medium text-ink">正在加载工作台...</p>
          <p className="geist-body-sm mt-1">请稍候</p>
        </div>
      </Card>
    </main>
  );
}
