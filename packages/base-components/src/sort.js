// The sort of the data views and the spreadsheet. It has no DOM.

const collators = new Map();
function collator(locale) {
    const key = locale ?? '';
    if (!collators.has(key)) { collators.set(key, new Intl.Collator(locale || undefined, {numeric: true, sensitivity: 'base'})); }
    return collators.get(key);
}

// The order of the item indexes, sorted by a column: {key, sortValue}. The sort is stable: items
// with the same value keep their order. An empty value goes last in both directions. Numbers,
// dates, and booleans compare by value. Text uses the locale order, and a number in text sorts by
// its value ("item 2" before "item 10").
export function sortOrder(items, column, direction, locale) {
    const key = column.key;
    const value = column.sortValue ?? ((item) => item?.[key]);
    const values = items.map(item => value(item));
    const order = Array.from(items, (item, index) => index);
    const sign = direction === 'descending' ? -1 : 1;
    const compareText = collator(locale);
    const typed = (v) => (v instanceof Date ? v.getTime() : v);
    order.sort((a, b) => {
        const x = typed(values[a]);
        const y = typed(values[b]);
        const xEmpty = x === null || x === undefined || x === '' || Number.isNaN(x);
        const yEmpty = y === null || y === undefined || y === '' || Number.isNaN(y);
        if (xEmpty || yEmpty) { return xEmpty === yEmpty ? a - b : (xEmpty ? 1 : -1); }
        let result;
        if (typeof x === 'number' && typeof y === 'number') {
            result = x - y;
        } else if (typeof x === 'boolean' && typeof y === 'boolean') {
            result = Number(x) - Number(y);
        } else {
            result = compareText.compare(String(x), String(y));
        }
        return result * sign || a - b;
    });
    return order;
}
