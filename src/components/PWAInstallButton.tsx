import {Check, Copy, Download, Smartphone, WifiOff, X} from 'lucide-react';
import {useState} from 'react';
import {createPortal} from 'react-dom';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isInstalled) {
    return null;
  }

  const appUrl =
    typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#18181B] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#27272A] whitespace-nowrap cursor-pointer"
      >
        {isInstallable ? (
          <>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Install App</span>
          </>
        ) : (
          <>
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mobile / APK</span>
          </>
        )}
      </button>

      {showGuide &&
        createPortal(
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 p-4">
            <div className="w-full max-w-md rounded-2xl border border-[#DFDDD4] bg-white p-6 shadow-lg">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#18181B]">
                  Install on Phone or Export APK
                </h2>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install guide"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E2DC] text-[#52525B] hover:text-[#18181B] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 space-y-4 text-xs leading-relaxed text-[#52525B]">
                {isIOS ? (
                  <div className="rounded-xl bg-[#FAFAF8] p-4">
                    <div className="font-semibold text-[#18181B]">
                      Install on iPhone / iPad
                    </div>
                    <p className="mt-1">
                      1. Open this app in Safari and tap the <strong>Share</strong> icon.
                      <br />
                      2. Scroll down and tap <strong>Add to Home Screen</strong>.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#FAFAF8] p-4">
                    <div className="font-semibold text-[#18181B]">
                      Option 1 — Install Directly on Android (No APK Needed)
                    </div>
                    <p className="mt-1">
                      Open the app URL in Chrome on your phone, tap the <strong>⋮</strong> menu,
                      and choose <strong>Install app</strong> (works offline with its own icon).
                    </p>
                  </div>
                )}

                <div className="rounded-xl bg-[#FAFAF8] p-4">
                  <div className="font-semibold text-[#18181B]">
                    Option 2 — Build an Android .APK File
                  </div>
                  <p className="mt-1">
                    This web workspace cannot compile native Android binaries directly, but the app
                    is now a full PWA ready to wrap:
                  </p>
                  <p className="mt-1.5">
                    1. Copy your published Shared App URL below.
                    <br />
                    2. Paste it into <strong>pwabuilder.com</strong> and select{' '}
                    <strong>Package for Stores → Android → Download APK</strong>.
                  </p>

                  {appUrl && (
                    <div className="mt-3 flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={appUrl}
                        className="w-full rounded-lg border border-[#E4E2DC] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#18181B]"
                      />
                      <button
                        type="button"
                        onClick={handleCopyUrl}
                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[#E4E2DC] bg-white px-2.5 text-[11px] font-semibold text-[#18181B] hover:border-[#18181B] cursor-pointer"
                      >
                        {copied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="min-h-[40px] rounded-xl bg-[#18181B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#27272A] cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-4 right-4 z-30 flex items-center gap-2 rounded-lg border border-[#F59E0B] bg-[#FEF3C7] px-3 py-1.5 text-xs font-semibold text-[#92400E] shadow-xs">
      <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Offline Mode</span>
    </div>
  );
}
