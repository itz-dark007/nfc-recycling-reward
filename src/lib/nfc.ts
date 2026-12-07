export interface WebNDEFReadingEvent extends Event {
  readonly serialNumber: string;
}

export interface WebNDEFScanOptions {
  signal?: AbortSignal;
}

export interface WebNDEFReader {
  scan(options?: WebNDEFScanOptions): Promise<void>;
  onreading: ((event: WebNDEFReadingEvent) => void) | null;
  onreadingerror: ((event: Event) => void) | null;
  addEventListener(
    type: "reading",
    listener: (event: WebNDEFReadingEvent) => void,
    options?: boolean | AddEventListenerOptions
  ): void;
  addEventListener(
    type: "readingerror",
    listener: (event: Event) => void,
    options?: boolean | AddEventListenerOptions
  ): void;
}

export interface WebNDEFReaderConstructor {
  new (): WebNDEFReader;
}

declare global {
  interface Window {
    NDEFReader?: WebNDEFReaderConstructor;
  }
}

export interface WebNfcEnvironmentStatus {
  supported: boolean;
  isSecureContext: boolean;
  reason: string | null;
}

/**
 * Normalizes an NFC tag serial number (e.g., "04:37:95:0a:e4:16:90" or "0437950ae41690")
 * into uppercase colon-separated hex bytes: "04:37:95:0A:E4:16:90".
 */
export function normalizeSerialNumber(rawSerial: string): string {
  const hexOnly = rawSerial.replace(/[^0-9a-fA-F]/g, "").toUpperCase();
  if (!hexOnly || hexOnly.length % 2 !== 0) {
    throw new Error(
      `Invalid NFC serial number received${rawSerial ? ` ("${rawSerial}")` : ""}.`
    );
  }

  const bytes: string[] = [];
  for (let i = 0; i < hexOnly.length; i += 2) {
    bytes.push(hexOnly.slice(i, i + 2));
  }
  return bytes.join(":");
}

/**
 * Checks whether the current browser context supports the Web NFC API.
 */
export function checkWebNfcEnvironment(): WebNfcEnvironmentStatus {
  if (typeof window === "undefined") {
    return {
      supported: false,
      isSecureContext: false,
      reason: "Web NFC is only available in a browser context.",
    };
  }

  if (!window.isSecureContext) {
    return {
      supported: false,
      isSecureContext: false,
      reason:
        "Web NFC requires HTTPS (a secure context). Deploy to Vercel or use an HTTPS tunnel when testing on Android Chrome.",
    };
  }

  if (!("NDEFReader" in window) || typeof window.NDEFReader !== "function") {
    return {
      supported: false,
      isSecureContext: true,
      reason:
        "Web NFC (NDEFReader) is unavailable in this browser. Use Chrome on Android for real card taps, or use Simulate Tap below.",
    };
  }

  return {
    supported: true,
    isSecureContext: true,
    reason: null,
  };
}

/**
 * Translates Web NFC DOMException errors into concise operator-facing messages.
 */
export function formatWebNfcError(error: unknown): string {
  if (error instanceof DOMException) {
    switch (error.name) {
      case "NotAllowedError":
        return "NFC permission was denied. Allow NFC access in Chrome site settings and tap Scan again.";
      case "NotSupportedError":
        return "NFC hardware is disabled or unsupported on this device. Turn on NFC in Android settings or use Simulate Tap.";
      case "NotReadableError":
        return "Unable to communicate with the NFC adapter. Hold the card steady against the back of the phone.";
      case "AbortError":
        return "NFC scan was cancelled.";
      case "SecurityError":
        return "Web NFC is blocked in insecure contexts. Open the app over HTTPS.";
      default:
        return error.message || `NFC error (${error.name}).`;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Unexpected NFC scanning error.";
}
