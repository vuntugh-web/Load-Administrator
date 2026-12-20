export function createTavernAdapter(initialContext) {
  const context = () => {
    try { return globalThis.SillyTavern?.getContext?.() || initialContext || {}; }
    catch { return initialContext || {}; }
  };
  function subscribe(name, handler) {
    const c = context();
    const type = c.event_types?.[name];
    if (!type || typeof c.eventSource?.on !== 'function') return () => {};
    c.eventSource.on(type, handler);
    return () => {
      try { (globalThis.SillyTavern?.getContext?.() || c).eventSource?.removeListener?.(type, handler); }
      catch {}
    };
  }
  function snapshot() {
    const c = context();
    return {
      chatId: c.chatId ?? null,
      characterId: c.characterId ?? null,
      characterCount: Array.isArray(c.characters) ? c.characters.length : 0,
      groupCount: Array.isArray(c.groups) ? c.groups.length : 0,
      hasPresetManager: typeof c.getPresetManager === 'function',
      hasQuietGeneration: typeof c.generateQuietPrompt === 'function'
    };
  }
  return { context, subscribe, snapshot };
}
