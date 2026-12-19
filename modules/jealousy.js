// Heuristic suggestions only. This module never deletes or modifies characters.
export function evaluateJealousy({characterName,mentions=[],userSignals=[]}) {
    const score=Math.min(100,mentions.length*8+userSignals.length*12);
    const level=score>=60?'high':score>=25?'moderate':'low';
    return {characterName,score,level,requiresUserApproval:true,
        interpretation:level==='high'?'Possible rival; review evidence before acting.':
        level==='moderate'?'Possible jealousy signal; more context is needed.':'No strong jealousy signal detected.'};
}