type BackEntry = { onBack: () => void };

// The newest entry owns Telegram's back arrow; a screen pushes one, an open dialog one more.
const backStack: BackEntry[] = [];
let backButton: TelegramBackButton | null = null;
let arrowShown = false;
let syncQueued = false;

export function initTelegramBackButton(): void {
  const button = window.Telegram.WebApp.BackButton;
  // Telegram keeps the arrow across a reload of the page, so the start hides it explicitly.
  button.hide();
  arrowShown = false;
  button.onClick(runNewestHandler);
  backButton = button;
}

export function pushBackHandler(onBack: () => void): () => void {
  const entry: BackEntry = { onBack };
  backStack.push(entry);
  queueArrowSync();
  return () => {
    const index = backStack.indexOf(entry);
    if (index === -1) {
      throw new Error("back handler is not registered");
    }
    backStack.splice(index, 1);
    queueArrowSync();
  };
}

function runNewestHandler(): void {
  // A tap can still arrive after the last screen left, before the arrow is hidden.
  backStack.at(-1)?.onBack();
}

// One update after the whole commit: a screen that replaces another never blinks the close icon.
function queueArrowSync(): void {
  if (syncQueued) {
    return;
  }
  syncQueued = true;
  queueMicrotask(syncArrow);
}

function syncArrow(): void {
  syncQueued = false;
  if (backButton === null) {
    throw new Error("Telegram back button is not initialized");
  }
  const shouldShow = backStack.length > 0;
  if (shouldShow === arrowShown) {
    return;
  }
  arrowShown = shouldShow;
  if (shouldShow) {
    backButton.show();
  } else {
    backButton.hide();
  }
}
