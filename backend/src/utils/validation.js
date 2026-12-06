// Validate optional foreign-key IDs before passing them to SQL.
export function parseId(value) {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function validOwnedGroup(groupId, userId, ownsGroup) {
    if (groupId === undefined || groupId === null || groupId === '') return true;
    const id = parseId(groupId);
    return Boolean(id && await ownsGroup(id, userId));
}
