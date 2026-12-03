'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';

import { isTauri } from '@/lib/tauri';
import { Button } from '@/components/ui/button';

export function LandingActions() {
  const [tauri, setTauri] = useState(false);

  useEffect(() => {
    setTauri(isTauri());
  }, []);

  return (
    <div className="flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
      <Button asChild variant="pill" size="lg" className="w-full sm:w-auto">
        <Link href="/register">
          开始备考
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </Button>
      {!tauri ? (
        <Button asChild variant="pillSecondary" size="lg" className="w-full sm:w-auto">
          <a href="#features">了解功能</a>
        </Button>
      ) : null}
    </div>
  );
}
