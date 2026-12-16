import { useState } from "react";

type UseNewGameDialogArgs = {
  playLocked: boolean;
  onClose: () => void;
};

// Another device taking the game closes the window, and Home says why. Unlocking leaves it shut.
export function useNewGameDialog({ playLocked, onClose }: UseNewGameDialogArgs) {
  const [open, setOpen] = useState(false);
  if (open && playLocked) {
    setOpen(false);
  }
  return {
    open,
    show: () => setOpen(true),
    close: () => {
      setOpen(false);
      onClose();
    },
  };
}
