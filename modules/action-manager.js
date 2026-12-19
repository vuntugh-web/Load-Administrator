// Actions are proposals only in v0.1. No destructive execution is implemented.
export function proposeAction(storage,{type,target,reason,details={}}) {
    return storage.queueAction({type,target,reason,details});
}