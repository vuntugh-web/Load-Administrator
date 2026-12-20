const ACTIONS = Object.freeze({
  do_nothing: { capability: null, tier: 0 },
  write_journal: { capability: 'longMemory', tier: 0 },
  set_mood: { capability: 'selfDevelopment', tier: 0 },
  create_reminder: { capability: 'reminders', tier: 0 },
  open_own_chat: { capability: 'openOwnChat', tier: 1 },
  open_chat: { capability: 'chats', tier: 1 },
  open_group_chat: { capability: 'chats', tier: 1 },
  open_tab: { capability: 'tabNavigation', tier: 1 },
  set_theme: { capability: 'appearance', tier: 1, config: 'allowAppearanceChanges' },
  set_chat_style: { capability: 'appearance', tier: 1, config: 'allowAppearanceChanges' },
  edit_own_card: { capability: 'cards', tier: 1, config: 'allowCardEdits' },
  edit_character_card: { capability: 'cards', tier: 2, config: 'allowCardEdits' },
  create_persona: { capability: 'nativePersonas', tier: 1 },
  edit_persona: { capability: 'nativePersonas', tier: 2, config: 'allowPersonaEdits' },
  switch_persona: { capability: 'nativePersonas', tier: 2 },
  edit_preset: { capability: 'presets', tier: 1, config: 'allowPresetEdits' },
  set_setting: { capability: 'settings', tier: 2 },
  interject: { capability: 'crossChatMonitor', tier: 2, config: 'actInOtherChats' },
  rename_chat: { capability: 'chats', tier: 2 },
  rename_character_card: { capability: 'cards', tier: 2 },
  delete_chat: { capability: 'chats', tier: 3, destructive: true },
  delete_group_chat: { capability: 'chats', tier: 3, destructive: true },
  delete_character_card: { capability: 'cards', tier: 3, destructive: true }
});

const MAX_STRING = 12000;
function clean(value, depth = 0) {
  if (depth > 5) throw new Error('Слишком глубокая структура параметров действия.');
  if (typeof value === 'string') return value.slice(0, MAX_STRING);
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'boolean' || value === null) return value;
  if (Array.isArray(value)) return value.slice(0, 100).map(item => clean(item, depth + 1));
  if (value && typeof value === 'object') {
    const result = {};
    for (const [key, item] of Object.entries(value).slice(0, 80)) {
      if (/^(?:__proto__|prototype|constructor)$/i.test(key)) continue;
      result[key] = clean(item, depth + 1);
    }
    return result;
  }
  return null;
}

export function createActionPolicy({ capabilities, audit = () => {} } = {}) {
  function inspect(type, params = {}, config = {}) {
    const rule = ACTIONS[type];
    if (!rule) return { allowed: false, reason: 'Действие отсутствует в разрешённом каталоге.' };
    if (rule.capability && capabilities && !capabilities.allows(rule.capability)) {
      return { allowed: false, reason: 'Способность «' + rule.capability + '» отключена.' };
    }
    if (rule.config && config[rule.config] === false) {
      return { allowed: false, reason: 'Это действие отключено настройками автономности.' };
    }
    if (rule.destructive && config.allowDestructiveActions !== true) {
      return { allowed: false, reason: 'Разрушительные действия отключены.' };
    }
    if (type === 'interject' && config.actInOtherChats === false) {
      return { allowed: false, reason: 'Вмешательство в другие чаты отключено.' };
    }
    if (type === 'set_setting') {
      const allowedScopes = new Set(['powerUserSettings', 'extensionSettings', 'chatCompletionSettings', 'textCompletionSettings']);
      if (!allowedScopes.has(String(params.scope || ''))) return { allowed: false, reason: 'Недопустимая область настроек.' };
      if (/(?:secret|api.?key|token|password|credential|authorization)/i.test(String(params.path || ''))) {
        return { allowed: false, reason: 'Секретные параметры недоступны.' };
      }
    }
    return { allowed: true, tier: rule.tier, params: clean(params) };
  }

  async function authorize(type, params, config, execute) {
    const verdict = inspect(type, params, config);
    if (!verdict.allowed) {
      audit('ACTION_BLOCKED', { type, reason: verdict.reason });
      throw new Error(verdict.reason);
    }
    const result = await execute(verdict.params);
    audit('ACTION_EXECUTED', { type, tier: verdict.tier, at: Date.now() });
    return result;
  }

  return { inspect, authorize, catalog: () => ({ ...ACTIONS }) };
}
