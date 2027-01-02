import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { pingHealth } from '@/api/healthApi';
import { AnimatedBrandSplash } from '@/components/common/AnimatedBrandSplash';
import { cn } from '@/utils/utils';

function UnauthenticatedLayout() {
  const [isServerReady, setIsServerReady] = useState(false);

  useEffect(() => {
    let isMounted = true;
    pingHealth().finally(() => {
      if (isMounted) {
        setIsServerReady(true);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <>
      <AnimatedBrandSplash isReady={isServerReady} onBypass={() => setIsServerReady(true)} />
      <div
        className={cn(
          'motion-safe:transition-[opacity,transform] duration-500 ease-out',
          isServerReady
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-2 pointer-events-none'
        )}
      >
        <Outlet />
      </div>
    </>
  );
}

export default UnauthenticatedLayout;
