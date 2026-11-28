import { useEffect, useRef, useState } from 'react';

export function useWakeLock(active: boolean) {
    const sentinelRef = useRef<WakeLockSentinel | null>(null);
    const [supported] = useState(() => typeof navigator !== 'undefined' && 'wakeLock' in navigator);

    useEffect(() => {
        if (!supported || !active) {
            sentinelRef.current?.release().catch(() => {});
            sentinelRef.current = null;
            return;
        }

        let cancelled = false;

        const acquire = async () => {
            try {
                const lock = await navigator.wakeLock.request('screen');
                if (cancelled) {
                    await lock.release();
                } else {
                    sentinelRef.current = lock;
                }
            } catch {
                // Fails silently on low battery or unsupported contexts
            }
        };

        acquire();

        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible' && active) acquire();
        };
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            cancelled = true;
            document.removeEventListener('visibilitychange', onVisibilityChange);
            sentinelRef.current?.release().catch(() => {});
            sentinelRef.current = null;
        };
    }, [active, supported]);

    return { supported };
}