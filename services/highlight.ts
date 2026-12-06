export const applyTextHighlight = (): boolean => {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return false;
  try {
    const ranges = Array.from({ length: sel.rangeCount }, (_, i) => sel.getRangeAt(i));
    const highlight = new (window as any).Highlight(...ranges);
    (CSS as any).highlights.set('user-highlight', highlight);
    return true;
  } catch {
    return false;
  }
};

export const clearTextHighlight = () => {
  try {
    (CSS as any).highlights.delete('user-highlight');
  } catch {}
};
