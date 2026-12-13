import { AnimatePresence } from "motion/react";
import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Sheet } from "./ui";

interface InstallPrompt extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}

// The browser can offer installation while the question bank is still loading.
let early: InstallPrompt | undefined;
function capture(event: Event) {
  event.preventDefault();
  early = event as InstallPrompt;
}
window.addEventListener("beforeinstallprompt", capture);

function standalone() {
  return (
    matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function useInstallation() {
  const [installed, setInstalled] = useState(standalone);
  const [prompt, save] = useState<InstallPrompt>();
  useEffect(() => {
    window.removeEventListener("beforeinstallprompt", capture);
    if (early) {
      save(early);
      early = undefined;
    }
    const offer = (event: Event) => {
      event.preventDefault();
      save(event as InstallPrompt);
    };
    const finish = () => {
      save(undefined);
      setInstalled(true);
    };
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", finish);
    return () => {
      window.removeEventListener("beforeinstallprompt", offer);
      window.removeEventListener("appinstalled", finish);
    };
  }, []);
  return { installed, prompt, clear: () => save(undefined) };
}

export function Install({
  installed,
  prompt,
  clear,
}: ReturnType<typeof useInstallation>) {
  const [help, show] = useState(false);
  if (installed) return null;
  const apple =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  async function install() {
    if (!prompt) return show(true);
    clear();
    try {
      await prompt.prompt();
    } catch {
      show(true);
    }
  }
  return (
    <>
      <button className="line" onClick={install}>
        安裝教檢日常
        <Download />
      </button>
      <AnimatePresence>
        {help && (
          <Sheet name="安裝教檢日常" close={() => show(false)}>
            <p>
              {apple
                ? "在 Safari 開啟本站，點「分享」→「加入主畫面」，開啟「作為網頁 App 打開」後點「加入」。"
                : /Android/.test(navigator.userAgent)
                  ? "在 Chrome 開啟本站，點右上角選單 →「加到主畫面」→「安裝」。"
                  : "在 Chrome 或 Edge 開啟本站，從網址列或選單選擇安裝。Mac 的 Safari 可選「檔案」→「加入 Dock」。"}
            </p>
          </Sheet>
        )}
      </AnimatePresence>
    </>
  );
}
