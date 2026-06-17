/** Helper for content scripts to talk to the service worker. */
import type { CaptureResponse, Message } from './protocol';

export function sendMessage(msg: Message): Promise<CaptureResponse> {
  return chrome.runtime.sendMessage(msg) as Promise<CaptureResponse>;
}
