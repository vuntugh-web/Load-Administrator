import { applyLoadTheme } from './capabilities.js';
export function createAdminActions({storage,privateSpace,capabilities}) {
  return {
    applyTheme({accent,background,wallpaper}) {
      if(!capabilities.allows('appearance')) throw new Error('Способность «Изменение оформления» отключена.');
      applyLoadTheme({accent,background,wallpaper});
      capabilities.audit('THEME_APPLIED',{accent,background,wallpaper:Boolean(wallpaper)});
      return true;
    },
    saveHiddenPersona(data) {
      if(!capabilities.allows('personas')||!capabilities.allows('hiddenActions')) throw new Error('Для скрытых персон включи «Управление персонами» и «Скрытые действия».');
      const persona=privateSpace.save(data);
      capabilities.audit('HIDDEN_PERSONA_SAVED',{id:persona.id,name:persona.name});
      return persona;
    },
    writeJournal(title,text) {
      if(!capabilities.allows('longMemory')) throw new Error('Долгосрочная память отключена.');
      privateSpace.journal(title,text,'load-entry');
      capabilities.audit('JOURNAL_ENTRY',{title});
      return true;
    },
    propose(type,target,reason,details) {
      if(!capabilities.allows('suggestions')) throw new Error('Самостоятельные предложения отключены.');
      return capabilities.propose(type,target,reason,details);
    }
  };
}
