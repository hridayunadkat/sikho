import { afterEach, describe, expect, it, vi } from "vitest";
import { requestAppUpdate } from "./app-refresh-button";

describe("requestAppUpdate", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("asks the active service worker registration to check Vercel for updates", async () => {
    const update = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: {
        getRegistration: vi.fn().mockResolvedValue({
          update,
          installing: null,
          waiting: null,
        }),
      },
    });

    await requestAppUpdate();

    expect(navigator.serviceWorker.getRegistration).toHaveBeenCalledOnce();
    expect(update).toHaveBeenCalledOnce();
  });

  it("activates a waiting update only after an explicit refresh", async () => {
    const postMessage = vi.fn();
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: {
        getRegistration: vi.fn().mockResolvedValue({
          update: vi.fn().mockResolvedValue(undefined),
          installing: null,
          waiting: { postMessage },
        }),
        addEventListener: vi.fn(
          (_event: string, listener: EventListenerOrEventListenerObject) => {
            if (typeof listener === "function") listener(new Event("controllerchange"));
          },
        ),
      },
    });

    await requestAppUpdate();

    expect(postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
  });
});
