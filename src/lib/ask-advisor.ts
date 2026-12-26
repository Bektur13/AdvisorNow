// Lets any page send a question to the AI advisor chat in the right panel.

const EVENT = "advisornow:ask";

export function askAdvisor(question: string) {
  window.dispatchEvent(new CustomEvent<string>(EVENT, { detail: question }));
}

/** Calls `handler` with each question sent by askAdvisor. Returns a function that stops listening. */
export function onAskAdvisor(handler: (question: string) => void) {
  const listener = (e: Event) => handler((e as CustomEvent<string>).detail);
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
