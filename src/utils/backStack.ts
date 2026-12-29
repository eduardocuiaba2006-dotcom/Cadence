export interface BackStack {
  /** Registers a layer that "back" should close. Returns a function that removes it. */
  push: (onBack: () => void) => () => void;
  /** Runs the newest layer's handler. Returns false when no layer is open. */
  handleBack: () => boolean;
}

export function createBackStack(): BackStack {
  const layers: { onBack: () => void }[] = [];
  return {
    push(onBack) {
      const layer = { onBack };
      layers.push(layer);
      return () => {
        const index = layers.indexOf(layer);
        if (index !== -1) layers.splice(index, 1);
      };
    },
    handleBack() {
      const top = layers[layers.length - 1];
      top?.onBack();
      return top !== undefined;
    },
  };
}
