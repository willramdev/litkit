import type { ReactiveController, ReactiveElement } from 'lit';
import type { ControllerFactory } from '../types.ts';

type EventTargetRef = EventTarget | 'window' | 'document';

function resolveTarget(target: EventTargetRef): EventTarget {
  if (target === 'window') return window;
  if (target === 'document') return document;
  return target;
}

export class ListenController implements ReactiveController {
  host: ReactiveElement;
  target: EventTargetRef;
  event: string;
  handler: EventListenerOrEventListenerObject;
  options?: AddEventListenerOptions;

  constructor(
    host: ReactiveElement,
    target: EventTargetRef,
    event: string,
    handler: EventListenerOrEventListenerObject,
    options?: AddEventListenerOptions
  ) {
    this.host = host;
    this.target = target;
    this.event = event;
    this.handler = handler;
    this.options = options;
    host.addController(this);
  }

  hostConnected(): void {
    resolveTarget(this.target).addEventListener(this.event, this.handler, this.options);
  }

  hostDisconnected(): void {
    resolveTarget(this.target).removeEventListener(this.event, this.handler, this.options);
  }
}

/** Controller factory that manages an event listener with automatic cleanup on disconnect. */
export function listen(
  target: EventTargetRef,
  event: string,
  handler: EventListenerOrEventListenerObject,
  options?: AddEventListenerOptions,
): ControllerFactory<ListenController> {
  return (host: ReactiveElement) =>
    new ListenController(host, target, event, handler, options);
}
