import { useState } from "react";

type UseNewGameDialogArgs = {
  playLocked: boolean;
  onOpen: () => void;
};

// Another device taking the game closes the window, and Home says why. Unlocking leaves it shut.
export function useNewGameDialog({ playLocked, onOpen }: UseNewGameDialogArgs) {
  const [open, setOpen] = useState(false);
  if (open && playLocked) {
    setOpen(false);
  }
  return {
    open,
    show: () => {
      onOpen();
      setOpen(true);
    },
    close: () => setOpen(false),
  };
}
