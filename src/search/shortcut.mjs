export function searchShortcut(event) {
  if (event.defaultPrevented || event.repeat || event.isComposing || event.keyCode === 229 ||
      event.ctrlKey === event.metaKey || event.altKey || event.shiftKey ||
      !['k', '/'].includes(event.key.toLowerCase())) return false;
  return !event.composedPath().some(element => element.isContentEditable ||
    element.matches?.('input, textarea, select, [role="textbox"], [role="searchbox"], [role="combobox"], [role="spinbutton"], [role="slider"], .cm-editor, .monaco-editor'));
}
