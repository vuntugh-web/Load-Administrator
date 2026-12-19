export async function inspectTavern(context=SillyTavern.getContext()) {
    const status={
        characterCount:Array.isArray(context.characters)?context.characters.length:0,
        groupCount:Array.isArray(context.groups)?context.groups.length:0,
        activeCharacter:context.characters?.[context.characterId]?.name||null,
        activeChatId:context.chatId||null,
        currentMessages:Array.isArray(context.chat)?context.chat.length:0,
        api:context.mainApi||'unknown',
        model:typeof context.getChatCompletionModel==='function'?context.getChatCompletionModel():'not exposed',
        extensions:[],
        extensionDiscoveryAvailable:false
    };
    try {
        const headers=typeof context.getRequestHeaders==='function'?context.getRequestHeaders():{};
        const response=await fetch('/api/extensions/discover',{headers,cache:'no-store'});
        if(!response.ok)throw new Error(`HTTP ${response.status}`);
        const discovered=await response.json();
        const disabled=context.extensionSettings?.disabledExtensions||[];
        status.extensions=Array.isArray(discovered)?discovered.map(item=>({
            name:String(item.name||item.display_name||'Unknown'),
            type:String(item.type||'unknown'),
            enabled:disabled.includes(item.name)?false:null
        })): [];
        status.extensionDiscoveryAvailable=true;
    } catch(error) {
        status.extensionError=error.message;
    }
    return status;
}
