// --- SERVICE WORKER REGISTRATION & AUTO-UPDATE (SHARED WITH FCM) ---
let swRegistrationPromise = null;
let pendingReload = false;

const isGuardBusy = () => {
    const hasUnsavedText = ['obsDesc', 'incDesc', 'broadSubject', 'broadBody']
        .some(id => (document.getElementById(id)?.value || '').trim().length > 0);
    const cameraActive = !!stream || !!document.getElementById('photo-data')?.value;
    const readerOpen = document.getElementById('msg-reader')?.style.display === 'block';
    return hasUnsavedText || cameraActive || readerOpen;
};

const applyPendingUpdate = () => {
    if (pendingReload && !isGuardBusy()) {
        pendingReload = false;
        window.location.reload();
    }
};

if ('serviceWorker' in navigator) {
    let refreshing = false;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        if (isGuardBusy()) {
            pendingReload = true;
            return;
        }
        refreshing = true;
        window.location.reload();
    });

    swRegistrationPromise = navigator.serviceWorker
        .register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => {
            reg.update().catch(() => {});

            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'visible') {
                    reg.update().catch(() => {});
                    applyPendingUpdate();
                }
            });

            setInterval(() => {
                reg.update().catch(() => {});
                applyPendingUpdate();
            }, 5 * 60 * 1000);

            return reg;
        })
        .catch((err) => {
            console.error("Service Worker registration failed:", err);
            return null;
        });
}
