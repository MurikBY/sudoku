// jsdom has no ResizeObserver: this one records what it watches and fires when a test says so.
export class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  private readonly callback: ResizeObserverCallback;
  private readonly targets: Element[] = [];

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    FakeResizeObserver.instances.push(this);
  }

  observe(target: Element) {
    this.targets.push(target);
  }

  disconnect() {
    this.targets.length = 0;
  }

  // Like the browser, an observer hears only about the elements it watches.
  fireFor(target: Element) {
    if (this.targets.includes(target)) {
      this.callback([], this as unknown as ResizeObserver);
    }
  }
}
