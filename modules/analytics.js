export function summarizeScan(scan) {
    const user=scan.messages.filter(m=>m.isUser).length;
    return {character:scan.characterName,totalMessages:scan.messageCount,userMessages:user,
        characterMessages:scan.messageCount-user,scannedAt:scan.scannedAt,
        note:'Statistics only; relationship conclusions require model-assisted analysis.'};
}