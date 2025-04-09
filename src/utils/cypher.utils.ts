type WeaponRaw = Record<string, string>;

function sanitizeNumber(value: string): number | null {
    // Trata valores como "35x8", "", "NA"
    if (!value || value === 'NA') return null;
    if (value.includes('x')) {
        const [base, multiplier] = value.split('x').map(Number);
        return base * multiplier;
    }
    const num = Number(value);
    return isNaN(num) ? null : num;
}

export function generateCypherSetFromWeapon(w: WeaponRaw): string {
    const fields = {
        ID: w.ID,
        name: w.name,
        category: w.category,
        type: w.type,
        Damage: sanitizeNumber(w.Damage),
        Accuracy: sanitizeNumber(w.Accuracy),
        Range: sanitizeNumber(w.Range),
        'Fire Rate': sanitizeNumber(w['Fire Rate']),
        Mobility: sanitizeNumber(w.Mobility),
        Control: sanitizeNumber(w.Control),
        Radius: sanitizeNumber(w.Radius),
        Duration: sanitizeNumber(w.Duration)
    };

    const setLines = Object.entries(fields)
        .filter(([_, value]) => value !== null && value !== undefined)
        .map(
            ([key, value]) =>
                `w.\`${key}\` = ${typeof value === 'string' ? `"${value}"` : value}`
        );

    return setLines.join(',\n    ');
}
