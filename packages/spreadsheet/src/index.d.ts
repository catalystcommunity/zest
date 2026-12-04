// Type declarations for @catalystcommunity/spreadsheet. The source is JavaScript; keep this
// file in step with src/*.js. __tests__/types.spec.js checks that each export has a declaration.
import { BaseComponent, type Removal, type SortDirection } from '@catalystcommunity/base-components';
import type { Action } from '@catalystcommunity/actions';
import type { ValidationResult, Validator } from '@catalystcommunity/validators';

// Addresses. Rows and columns start at 0.

export interface CellPosition { row: number; col: number; }
export interface CellAddress extends CellPosition { rowAbs: boolean; colAbs: boolean; }
export interface CellRange { top: number; left: number; bottom: number; right: number; }
/** A range, or text such as `'B2:C4'` or `'B2'`. */
export type RangeLike = CellRange | string;

export declare const SHEET_MAX_ROWS: number;
export declare const SHEET_MAX_COLUMNS: number;
/** 0 gives 'A', 26 gives 'AA'. */
export declare function sheetColumnName(col: number): string;
export declare function sheetColumnIndex(name: string): number;
export declare function formatCellAddress(row: number, col: number, options?: {rowAbs?: boolean; colAbs?: boolean}): string;
/** 'B3' or '$B$3'. Null if the text is not an address in the sheet. */
export declare function parseCellAddress(text: string): CellAddress | null;
export declare function parseCellRange(text: string): CellRange | null;
/** `bottom` and `right` default to `top` and `left`. */
export declare function normalizeCellRange(range: {top: number; left: number; bottom?: number; right?: number}): CellRange;
export declare function formatCellRange(range: CellRange): string;

// Values

export type SheetErrorCode = '#DIV/0!' | '#REF!' | '#NAME?' | '#VALUE!' | '#CYCLE!' | '#NUM!' | '#N/A' | '#ERROR!';

/** An error value. It goes through each calculation that uses it. */
export declare class SheetError {
    constructor(code: SheetErrorCode | string, message?: string);
    code: SheetErrorCode | string;
    message: string;
    toString(): string;
}

/** A date: the number of days from 1970-01-01. It acts as a number in a calculation. */
export declare class SheetDate {
    constructor(days: number);
    days: number;
    valueOf(): number;
}

export type SheetValue = number | string | boolean | SheetDate | SheetError | null | undefined;
export type SheetType = 'auto' | 'text' | 'number' | 'currency' | 'percent' | 'date' | 'boolean';
export declare const SHEET_TYPES: SheetType[];

// Formulas

export interface FormulaToken {
    type: 'space' | 'string' | 'error' | 'ref' | 'number' | 'name' | 'op' | 'bad';
    text: string;
    /** The index in the text. */
    at: number;
}

export type FormulaRefNode = {t: 'ref'} & CellAddress;
export type FormulaNode =
    | {t: 'num'; v: number}
    | {t: 'str'; v: string}
    | {t: 'bool'; v: boolean}
    | {t: 'blank'}
    | {t: 'err'; code: string; message?: string}
    | {t: 'name'; name: string}
    | FormulaRefNode
    | {t: 'range'; from: FormulaRefNode; to: FormulaRefNode}
    | {t: 'neg'; a: FormulaNode}
    | {t: 'pct'; a: FormulaNode}
    | {t: 'call'; name: string; args: FormulaNode[]}
    | {t: 'bin'; op: string; a: FormulaNode; b: FormulaNode};

/** A reference or a range in a function call. */
export interface FormulaRangeArgument { range: CellRange; values: SheetValue[]; }
export type FormulaArgument = SheetValue | FormulaRangeArgument;
/** Gets an array of arguments. Returns a value or a `SheetError`. */
export type SheetFunction = (args: FormulaArgument[]) => SheetValue;
/** The functions of the formulas. Add a function with an upper-case name. */
export declare const SHEET_FUNCTIONS: Record<string, SheetFunction>;

export interface FormulaContext {
    value(row: number, col: number): SheetValue;
    /** The values of a range, row by row. */
    values(range: CellRange): SheetValue[];
}

export declare function tokenizeFormula(text: string): FormulaToken[];
/** Reads a formula with no "=". A formula that does not parse gives `{t: 'err', code: '#ERROR!'}`. */
export declare function parseFormula(text: string): FormulaNode;
export declare function evaluateFormula(tree: FormulaNode, context: FormulaContext): SheetValue | FormulaRangeArgument;
/** Each cell and range that a tree reads. */
export declare function formulaReferences(tree: FormulaNode, found?: {cells: CellPosition[]; ranges: CellRange[]}): {cells: CellPosition[]; ranges: CellRange[]};
/** A copy to a place that is `dRows` down and `dCols` right. An absolute part ($) stays. */
export declare function shiftFormula(text: string, dRows: number, dCols: number): string;
/** Rows or columns were added (count > 0) or removed (count < 0) at `index`. A reference to a removed cell becomes #REF!. */
export declare function adjustFormulaReferences(text: string, axis: 'row' | 'col', index: number, count: number): string;

export interface CellInputResult {
    value?: SheetValue;
    /** The type that the input showed, or null for an empty input or a formula. */
    type: SheetType | null;
    formula?: FormulaNode;
    /** The currency symbol of the input, for example '$'. */
    symbol?: string;
}

/** Reads what a user typed. An apostrophe at the start keeps the text. */
export declare function readCellInput(input: string | null | undefined, type?: SheetType): CellInputResult;
export declare function parseDelimitedText(text: string, delimiter: string): string[][];
export declare function toDelimitedText(rows: readonly (readonly unknown[])[], delimiter: string): string;

// Model

export interface CellStyle {
    bold?: boolean;
    italic?: boolean;
    align?: 'start' | 'center' | 'end';
}

/** A validator from @catalystcommunity/validators, or a function that reads an input. */
export type SheetValidate = Validator | ((input: string) => ValidationResult<unknown>);

export interface SheetColumn {
    /** In data entry, the field of the record that the column shows. */
    key?: string;
    title?: string;
    align?: CellStyle['align'];
    type?: SheetType;
    decimals?: number;
    /** The default is `USD`. */
    currency?: string;
    grouping?: boolean;
    dateStyle?: 'medium' | 'short' | 'long' | 'iso' | 'full';
    /** CSS pixels. */
    width?: number;
    /** Checks each input. Without `type`, the kind of the validator gives the type. */
    validate?: SheetValidate;
    /** An empty input is a problem. */
    required?: boolean;
    /** 'checkbox' shows the cells of a boolean column as check boxes. Space or a click changes them. */
    display?: 'text' | 'checkbox';
    /** An invalid edit stays in the editor with its message, until the person corrects it or presses Escape. */
    strict?: boolean;
    /** A list of values. The cells show the labels, and the editor lists the options. A `oneOf` validator also gives them. */
    options?: readonly (string | number | {value: unknown; label?: string})[];
    /** The person cannot change the cells, unless a cell or its row says otherwise. */
    locked?: boolean;
    /** In data entry, the person can sort the rows by this column. Off by default. */
    sortable?: boolean;
    /** In data entry, gives the value to sort by. The default is `record[key]`. */
    sortValue?(record: any): unknown;
    /** In data entry, a calculated column: the formula for the first row. Each row gets a copy. */
    formula?: string;
}

export interface SheetRow {
    /** The person cannot change the cells of the row, unless a cell says otherwise. */
    locked?: boolean;
}

/** A mark on a cell, from a validation. It is not data and not an undo step. */
export interface SheetMark {
    invalid?: boolean;
    message?: string;
}

export interface SheetCellInfo {
    address: string;
    row: number;
    col: number;
    input: string;
    formula: boolean;
    type: SheetType;
    value: SheetValue;
    display: string;
    style: CellStyle | null;
    error: SheetError | null;
    mark: SheetMark | null;
}

/** A change for `setCells`: an address, or a row and a column. */
export type SheetCellChange = ({address: string} | CellPosition) & {
    input?: string | number | null;
    style?: CellStyle | null;
    type?: SheetType | null;
};

export interface SheetChange {
    address: string;
    row: number;
    col: number;
    oldInput: string;
    newInput: string;
}

export interface SheetModelChangeDetail {
    changes: SheetChange[];
    /** The keys (`row * SHEET_MAX_COLUMNS + col`) of each cell to show again, also recalculated cells. */
    keys: Set<number>;
    cells: Set<number>;
    history: {canUndo: boolean; canRedo: boolean};
    /** The columns that `setColumn` changed. */
    columns?: number[];
    /** Rows or columns that were added or removed, or rows that `remapRows` moved. */
    structure?: {axis: 'row' | 'col'; index?: number; count: number; remap?: Int32Array; resize?: boolean};
    loaded?: boolean;
    /** The rows that `setRow` changed. */
    rows?: number[];
    /** Marks changed. */
    marks?: boolean;
}

/** A guard for a change by the user. `withGuard` sets it. */
export interface SheetGuard {
    /** 'probe': nothing changes, and `hits` gets the locked cells. 'skip': the locked cells do not change. */
    mode: 'probe' | 'skip';
    locked(row: number, col: number): boolean;
    /** The keys (`row * SHEET_MAX_COLUMNS + col`) of the locked cells that the change touched. */
    hits: number[];
}

export interface SheetData {
    rows?: number | (readonly unknown[])[];
    columns?: number | SheetColumn[];
    columnCount?: number;
    /** `{A1: 'text'}` or `{A1: {input, style, type}}`. */
    cells?: Record<string, string | number | {input?: string | number; style?: CellStyle | null; type?: SheetType | null}> | null;
    /** Rows of inputs, in place of `rows` as an array. */
    data?: (readonly unknown[])[] | null;
}

export interface SheetJSON {
    rows: number;
    columns: number | SheetColumn[];
    columnCount: number;
    cells: Record<string, {input: string; style?: CellStyle; type?: SheetType}>;
}

/** A copy of a range: the inputs for a paste in a sheet, and text with tabs for other programs. */
export interface SheetClip {
    range: {top: number; left: number; bottom?: number; right?: number};
    rows: {input: string; style: CellStyle | null; type: SheetType | null; display?: string}[][];
    text?: string;
}

export interface SheetSummary {
    count: number;
    numbers: number;
    sum: number;
    average: number | null;
}

export interface SheetModelEventMap {
    change: CustomEvent<SheetModelChangeDetail>;
}

/** The cells, the formulas, and the undo steps, with no DOM. Two sheets can show one model. */
export declare class SheetModel extends EventTarget {
    /** `columns` is a count or a list of column formats. */
    constructor(options?: {rows?: number; columns?: number | SheetColumn[]; locale?: string});
    locale: string | undefined;
    /** The count of cells that the last change recalculated. */
    lastRecalculated?: number;
    readonly rowCount: number;
    readonly columnCount: number;
    readonly canUndo: boolean;
    readonly canRedo: boolean;
    readonly cellCount: number;

    column(col: number): SheetColumn;
    /** Changes the format, the title, or the width of a column. */
    setColumn(col: number, changes: SheetColumn): void;
    /** Replaces the settings of all columns. The count of columns becomes the length of the list. */
    setColumns(list: readonly SheetColumn[]): void;
    /** The type of a column: its type, or the type of its validator. */
    columnType(col: number): SheetType | undefined;
    row(row: number): SheetRow;
    /** Changes the settings of a row. It is not an undo step. */
    setRow(row: number, changes: {[K in keyof SheetRow]?: SheetRow[K] | null}): void;
    /** The cell, then its row, then its column. */
    isLocked(row: number, col: number): boolean;
    /** true, false, or null to clear the setting of each cell. It is not an undo step. */
    setLocked(range: RangeLike, locked: boolean | null): void;
    getMark(row: number, col: number): SheetMark | null;
    setMark(row: number, col: number, mark: SheetMark | null): void;
    setMarks(list: readonly {row: number; col: number; mark: SheetMark | null}[]): void;
    /** Runs `fn` with a guard for each cell that it changes. */
    withGuard<T>(guard: SheetGuard, fn: () => T): T;
    /** The cells that the next undo or redo changes, or null for a change of rows or columns. */
    historyCells(side?: 'undo' | 'redo'): CellPosition[] | null;
    /** Calls `fn` for each cell with an input. */
    forEachCell(fn: (row: number, col: number, input: string) => void): void;
    /** Changes the count of rows, with no undo step. */
    setRowCount(count: number): void;
    /**
     * Moves rows, with no undo step. `mapping[oldRow]` is the new row, or -1 to remove it. The
     * references, the locks, the marks, and the undo steps follow the rows.
     */
    remapRows(mapping: ArrayLike<number>, rowCount?: number): void;
    getCell(address: string): SheetCellInfo;
    getCell(row: number, col: number): SheetCellInfo;
    getValue(address: string): SheetValue;
    getValue(row: number, col: number): SheetValue;
    getInput(address: string): string;
    getInput(row: number, col: number): string;
    /** The type of the cell, then of the column, then what the input showed. */
    typeAt(row: number, col: number): SheetType;
    /** The text that a cell shows. */
    format(value: SheetValue, type: SheetType, cell?: object | null, col?: number): string;
    /** Puts many changes into one undo step and one change event. */
    batch<T>(fn: () => T): T;
    setCell(address: string, input: string | number | null | undefined): void;
    /** With `history: false`, the change is not an undo step, for example data from a server. */
    setCells(changes: readonly SheetCellChange[], options?: {history?: boolean}): void;
    /** Merges a style into each cell. A value of null or false removes that part. */
    setStyle(range: RangeLike, style: {[K in keyof CellStyle]?: CellStyle[K] | null}): void;
    setType(range: RangeLike, type: SheetType | null): void;
    clear(range: RangeLike): void;
    /** Returns false when there is no step. */
    undo(): boolean;
    redo(): boolean;
    insertRows(index: number, count?: number): void;
    deleteRows(index: number, count?: number): void;
    insertColumns(index: number, count?: number): void;
    deleteColumns(index: number, count?: number): void;
    copy(range: RangeLike): Required<SheetClip>;
    /** Relative references move with the cells. A copy of one cell fills all of a larger target. Returns the changed range. */
    /** `mapInput` can change each pasted input that is not a formula. */
    paste(target: RangeLike, clip: SheetClip, options?: {mapInput?: (input: string, row: number, col: number) => string}): CellRange;
    /** Pastes text with tabs between cells and lines between rows. */
    pasteText(target: RangeLike, text: string, options?: {mapInput?: (input: string, row: number, col: number) => string}): CellRange;
    /** Copies the top row to the other rows, or the first column to the other columns. */
    fill(range: CellRange, direction?: 'down' | 'right'): void;
    /** The last row and column with content, or -1. */
    readonly usedRange: CellRange;
    isEmpty(row: number, col: number): boolean;
    /** Where Ctrl and an arrow key go. */
    dataEdge(row: number, col: number, dRow: number, dCol: number): CellPosition;
    summary(range: CellRange): SheetSummary;
    /** `values: false` gives the inputs, so that formulas stay formulas. */
    toCSV(options?: {range?: CellRange | null; values?: boolean}): string;
    /** Reads CSV at a cell, as one undo step. */
    fromCSV(text: string, at?: string, options?: {delimiter?: string; mapInput?: (input: string, row: number, col: number) => string}): void;
    toJSON(): SheetJSON;
    /** Replaces all of the data. A load is not an undo step. */
    load(data?: SheetData): void;

    addEventListener<K extends keyof SheetModelEventMap>(type: K, listener: (this: SheetModel, event: SheetModelEventMap[K]) => void, options?: boolean | AddEventListenerOptions): void;
    addEventListener(type: string, listener: EventListenerOrEventListenerObject | null, options?: boolean | AddEventListenerOptions): void;
    removeEventListener<K extends keyof SheetModelEventMap>(type: K, listener: (this: SheetModel, event: SheetModelEventMap[K]) => void, options?: boolean | EventListenerOptions): void;
    removeEventListener(type: string, listener: EventListenerOrEventListenerObject | null, options?: boolean | EventListenerOptions): void;
}

// Elements

/**
 * A cell. The sheet uses it, and it can also stand alone. An editable cell that stands alone
 * sends `change` (a `CustomEvent` with `{input}`) when Enter saves an edit.
 */
export declare class SheetCell extends BaseComponent {
    input: string;
    /** Attribute `type`. */
    cellType: SheetType;
    editable: boolean;
    readonly editing: boolean;
    readonly editor: HTMLTextAreaElement | null;
    /** The sheet calls this. It changes the DOM only when the text or the classes change. */
    show(cell: SheetCellInfo, locked?: boolean): void;
    /** Puts an editor in the cell. */
    startEdit(text: string, options?: {caret?: 'end' | 'start' | 'select'; label?: string}): HTMLTextAreaElement;
    /** Removes the editor and gives its text, or null. */
    endEdit(): string | null;
}

/** Why a `watch` callback runs. With `edit`, `text` is the text of the editor. */
export type SheetWatchReason = 'select' | 'change' | 'edit';

/** Shows and changes the active cell of a sheet. */
export declare class FormulaBar extends BaseComponent {
    /** The id of the sheet. */
    for: string;
    /** The sheet. The default is the element with the id `for`. */
    get sheet(): SpreadSheet | null;
    set sheet(element: SpreadSheet | null);
    update(reason?: SheetWatchReason, text?: string | null): void;
}

export type SpreadSheetActionId = 'undo' | 'redo' | 'cut' | 'copy' | 'paste' | 'clear' | 'fillDown' | 'fillRight'
    | 'bold' | 'italic' | 'today' | 'selectAll' | 'insertRow' | 'deleteRow' | 'insertColumn' | 'deleteColumn'
    | 'submitRow' | 'discardRow' | 'sortAscending' | 'sortDescending' | 'clearSort';

/** Cancelable: `preventDefault()` stops the sort. `key` and `direction` are null for the order of `records`. */
export interface SpreadSheetSortDetail { key: string | null; direction: SortDirection | null; }

export interface SheetCellLocation extends CellPosition {
    address: string;
    sheet: SpreadSheet;
}

/** Set the labels that the application needs. Message functions receive row numbers that start at 1. */
export interface SheetLabels {
    hints?: Record<string, string>;
    rowStates?: Partial<Record<SheetRowState | 'conflict', string>>;
    corner?: string;
    keyboardHelp?: string;
    rowSending?: (row: number) => string;
    rowSent?: (row: number) => string;
    rowFailed?: (row: number, error: string) => string;
    sendFailed?: string;
    rowInvalid?: (row: number, count: number, problem: string) => string;
    rowConflict?: (row: number, fields: string[]) => string;
    conflictFields?: (fields: string[]) => string;
    conflictBlocked?: (row: number) => string;
    lockedNotice?: (address: string, count: number) => string;
    lockedSkipped?: (count: number) => string;
    fixedStructure?: string;
    blank?: string;
    cellSelected?: (cell: {address: string; content: string; formula: string | null; locked: boolean; invalid: string | null; hint: string | null}) => string;
    rangeSelected?: (range: string, count: number, address: string, content: string) => string;
    columnWidth?: (column: string, width: number) => string;
    cutStopped?: string;
    leaveSheet?: string;
    readOnly?: string;
    calendarTitle?: string;
    calendar?: (address: string) => string;
    dateFor?: (address: string) => string;
    calendarOpened?: (address: string) => string;
    editCell?: (address: string) => string;
    editing?: (address: string) => string;
    reference?: (text: string) => string;
    editMode?: string;
    enterMode?: string;
    invalidEdit?: (message: string) => string;
    canceledEdit?: (address: string) => string;
    cut?: (range: string) => string;
    copied?: (range: string) => string;
    pasted?: (range: string) => string;
    pastedRows?: (range: string, sent: number, held: number) => string;
    argument?: (name: string, argument: string) => string;
    cellAddress?: string;
    inputOf?: (address: string) => string;
    options?: (title: string) => string;
    functions?: string;
    column?: (name: string) => string;
    sortTitle?: string;
    /** `direction` is null when the sort stops. */
    sorted?: (column: string, direction: SortDirection | null) => string;
    formulaError?: (code: string) => string;
    invalidValue?: string;
}

export interface SpreadSheetLockedDetail {
    /** For example 'edit', 'paste', 'clear', 'cut', 'undo', 'deleteRow'. */
    operation: string;
    cells: (CellPosition & {address: string})[];
    message: string;
}

export interface SheetCellContext {
    row: number;
    col: number;
    address: string;
    input: string;
    /** 'user' for a change by the person, 'code' for a load or data from outside. */
    source: 'user' | 'code';
    sheet: SpreadSheet;
    column: SheetColumn;
}
export interface SheetValidContext extends SheetCellContext { value: unknown; }
export interface SheetInvalidContext extends SheetCellContext {
    message: string;
    reason: string;
    /** Adds the default mark: a red border, `aria-invalid`, and the message as the title. */
    mark(message?: string): void;
}

export type SheetRowState = 'clean' | 'changed' | 'empty' | 'draft' | 'pending' | 'sent' | 'error';
export type SheetSubmitReason = 'change' | 'leave' | 'enter' | 'manual' | 'paste' | 'check';
export type SheetSubmitOn = 'leave-row' | 'enter' | 'change' | 'manual';

export interface SheetRowContext {
    row: number;
    reason: SheetSubmitReason;
    /** 'new' for an entry row, 'update' for a record row. */
    kind: 'new' | 'update';
    /** The value of the `record-key` field of the record. */
    id: unknown;
    /** The record that the row showed before the person changed it. */
    original: Record<string, unknown> | null;
    /** A newer record from outside, which waits until the row is sent or discarded. */
    incoming: Record<string, unknown> | null;
    /** The conflict of the row, also when the sheet does not show conflicts. */
    conflict: SheetRowConflict | null;
    /** The record went away from `records` while the person changed the row. */
    gone: boolean;
    record: Record<string, unknown> | null;
    sheet: SpreadSheet;
}
export interface SheetSubmitContext extends SheetRowContext {
    errors: Record<string, string>;
    valid: boolean;
}

/** A row that the person changed, and that also changed elsewhere. `fields` are the keys that the new version changed. */
export interface SheetRowConflict {
    original: Record<string, unknown> | null;
    incoming: Record<string, unknown>;
    fields: string[];
}

export interface SpreadSheetRowStateDetail {
    row: number;
    state: SheetRowState;
    value?: unknown;
    error?: string;
}

export interface SpreadSheetChangeDetail { changes: SheetChange[]; }
export interface SpreadSheetSelectDetail {
    range: CellRange;
    /** The range as text, for example 'B2:C4'. */
    address: string;
    /** The address of the active cell. */
    active: string;
}

/** A grid of cells with formulas. It shows a `SheetModel`. */
export declare class SpreadSheet extends BaseComponent {
    /** The size of a new model. */
    rows: number;
    columns: number;
    /** Attribute `readonly`. */
    readOnly: boolean;
    /** Attribute `formula-bar`. */
    formulaBar: boolean;
    locale: string;
    /** The accessible name of the grid. */
    label: string;
    /** Tab and Enter go past locked cells. Attribute `skip-locked`. */
    skipLocked: boolean;
    /** 'refuse' (the default): a change that touches a locked cell does nothing. 'skip': the other cells change. Attribute `locked-cells`. */
    lockedCells: 'refuse' | 'skip';
    /** A notice tells the person about a refused change. The default is true. Attribute `locked-notice`. */
    lockedNotice: boolean;
    /** Data entry: the count of empty rows after the records. Attribute `entry-rows`. */
    entryRows: number;
    /** The field that identifies a record. The default is 'id'. Attribute `record-key`. */
    recordKey: string;
    /** When a changed row goes to `onSubmitRow`. The default is 'leave-row'. Attribute `submit-on`. */
    submitOn: SheetSubmitOn;
    /** With `submitOn` 'change', the problems of a row show when the person leaves it. Attribute `quiet-rows`. */
    quietRows: boolean;
    /** Data entry: a paste of many rows sends each complete row at once. Attribute `paste-submits`. */
    pasteSubmits: boolean;
    /** Data entry: a text value of a record stays a text (with an apostrophe in the input), also when it reads as a number or a date. Attribute `keep-text`. */
    keepText: boolean;
    /** Data entry: a changed row that also changed elsewhere shows it, and does not go until the person decides. Attribute `show-conflicts`. */
    showConflicts: boolean;
    /** Data entry: 'internal', the sheet sorts the rows. 'external': the sheet sends `spreadsheet-sort` and shows the sort, and the application sorts and sets `records`. */
    sort: 'internal' | 'external' | string;
    /** Data entry: the key of the column that sorts the rows, or null. */
    sortKey: string | null;
    sortDirection: SortDirection | null;
    /** Messages of the validators for this sheet, by reason, for example a translation. They win over `setValidatorMessages`; the messages of a validator win over them. */
    messages: Partial<Record<string, string | ((...args: any[]) => string)>> | null;

    /** Return the options for this cell. Use null for the column options or [] for an empty list. */
    optionsRule: ((cell: SheetCellLocation) => SheetColumn['options'] | null) | null;
    labels: SheetLabels;
    /** Return a hint name for the cell or null to clear the hint. */
    cellHint: ((cell: SheetCellLocation) => string | null | undefined) | null;
    /** A rule that locks more cells, after `readonly` and before the model. Return true to lock the cell; another value lets the model decide, so the rule cannot unlock a cell. */
    lockRule: ((cell: SheetCellLocation) => boolean | undefined | null) | null;
    /** In place of the notice for a refused change. */
    onLocked: ((detail: SpreadSheetLockedDetail) => void) | null;
    /** In place of the default mark on an invalid cell. `context.mark()` adds it. */
    onInvalid: ((context: SheetInvalidContext) => void) | null;
    /** After the mark (or `onInvalid`) for an invalid cell. */
    afterInvalid: ((context: SheetInvalidContext) => void) | null;
    /** After a cell becomes valid. The mark goes away first. */
    onValid: ((context: SheetValidContext) => void) | null;
    /** Sends a row. A promise keeps the row locked until it settles. A rejection makes the row 'error'. */
    onSubmitRow: ((record: Record<string, unknown>, context: SheetSubmitContext) => unknown) | null;
    /** In place of `submitOn`. A row with a problem never goes. */
    submitWhen: ((context: SheetSubmitContext) => boolean) | null;
    /** An id for a new row before its send, for example `() => crypto.randomUUID()`. The record from outside then finds the row. */
    newRecordId: ((record: Record<string, unknown>, context: SheetSubmitContext) => unknown) | null;
    /** The checks of more than one cell: a message for each field, a message for the row, or null. */
    validateRow: ((record: Record<string, unknown>, context: SheetRowContext) => Record<string, string | null | undefined> | string | null | undefined) | null;

    /** The commands of the sheet. A menu or a toolbar can use the same actions. */
    actions: Record<SpreadSheetActionId, Action>;
    /** Set it to show a different model. */
    model: SheetModel;

    getCell(address: string): SheetCellInfo;
    getCell(row: number, col: number): SheetCellInfo;
    getValue(address: string): SheetValue;
    getValue(row: number, col: number): SheetValue;
    /** Code changes locked cells too. With `respectLocks`, the change follows the locks as a change by the person does. Gives false when the locks refused it. */
    setCell(address: string, input: string | number | null | undefined, options?: {respectLocks?: boolean}): boolean;
    /** The input of a cell in the form of the locale of the sheet, as the editor and the formula bar show it: '1234,5' in German. */
    inputText(address: string): string;
    inputText(row: number, col: number): string;
    /** `locale`, else the `lang` of the page, else the language of the browser. */
    readonly effectiveLocale: string | null;
    /** Code changes locked cells too. With `respectLocks`, the change follows the locks as a change by the person does. Gives false when the locks refused it. */
    setCells(changes: readonly SheetCellChange[], options?: {respectLocks?: boolean}): boolean;
    load(data?: SheetData): void;
    toJSON(): SheetJSON;
    toCSV(options?: {range?: CellRange | null; values?: boolean}): string;
    /** `locale`, or `decimal`, `group`, and `order`, are the signs of the file. `detectCsvFormat` finds them. */
    fromCSV(text: string, at?: string, options?: {delimiter?: string; locale?: string; decimal?: ',' | '.'; group?: string; order?: ('year' | 'month' | 'day')[]}): void;
    insertRows(index: number, count?: number): void;
    deleteRows(index: number, count?: number): void;
    insertColumns(index: number, count?: number): void;
    deleteColumns(index: number, count?: number): void;
    undo(): boolean;
    redo(): boolean;

    /** Set it with a range, or with text such as 'B2:C4'. */
    get selection(): CellRange;
    set selection(value: RangeLike);
    readonly activeAddress: string;
    readonly editing: boolean;
    /** Calls back after each change of the selection, the data, or the editor text. */
    watch(callback: (reason: SheetWatchReason, text: string | null) => void): Removal;
    /** A change as if the user made it. It sends events. */
    writeByUser(address: string, input: string): void;
    selectByUser(range: CellRange): void;
    focus(options?: FocusOptions): void;
    widthOf(col: number): number;
    /** CSS pixels. */
    setColumnWidth(col: number, width: number): void;

    /** True when the person cannot change the cell. */
    isLocked(row: number, col: number): boolean;
    /** Shows each cell again, for example after the data used by a lock, hint, or option rule changed. */
    refresh(): void;
    /** The options of a column: [{value, label}], or null. */
    optionsOf(col: number, row?: number): {value: unknown; label: string}[] | null;

    /** Replaces the column settings. Record drafts follow their field keys, including fields hidden in the new view. */
    setColumns(list: readonly SheetColumn[]): void;
    /** Data entry: the data of the application, one object for each row. Set it again each time that the data changes. */
    get records(): readonly Record<string, unknown>[] | null;
    set records(list: readonly Record<string, unknown>[] | null);
    /** The value of the record-key field. An entry row or a missing key gives null. */
    rowKey(row: number): unknown;
    /** The source record before local edits. An entry row gives null. */
    rowOriginal(row: number): Record<string, unknown> | null;
    rowState(row: number): SheetRowState | null;
    rowError(row: number): string | null;
    /** The conflict of a changed row whose record also changed elsewhere, or null. */
    rowConflict(row: number): SheetRowConflict | null;
    /** Keeps the changes of the person on top of the new version, so that the row can go. `discardRow` takes the new version. */
    keepRowChanges(row?: number): boolean;
    /** The values of a row, from the validators. */
    rowRecord(row: number): {record: Record<string, unknown>; errors: Record<string, string>; valid: boolean; empty: boolean} | null;
    /** Sends a row now, if it has changes and no problem. */
    submitRow(row?: number): boolean;
    /** Sends each row with changes and no problem. Returns the count. */
    submitAll(): number;
    /** Puts a row back as its record, or empties an entry row. */
    discardRow(row?: number): boolean;
    /** Data entry: sorts by a column with `sortable: true`. `null` gives the order of `records`. With an event, sends `spreadsheet-sort` first; the result is false when it was stopped. Throws with no records or no sortable column with the key. */
    sortBy(key: string | null, direction?: SortDirection | null, event?: Event | null): boolean;
    /** Ascending, then descending, then the order of `records`. False for a column that does not sort. */
    toggleSort(key: string, event?: Event | null): boolean;
}

export declare class ShadowSpreadSheet extends SpreadSheet {
    shadow: ShadowRoot;
}

/** Defines the default tags that have no tag yet. */
export declare function defineSpreadsheet(): void;

declare global {
    interface HTMLElementTagNameMap {
        'spread-sheet': SpreadSheet;
        'shadow-spread-sheet': ShadowSpreadSheet;
        'sheet-cell': SheetCell;
        'formula-bar': FormulaBar;
    }
    interface HTMLElementEventMap {
        'spreadsheet-change': CustomEvent<SpreadSheetChangeDetail>;
        'spreadsheet-select': CustomEvent<SpreadSheetSelectDetail>;
        'spreadsheet-locked': CustomEvent<SpreadSheetLockedDetail>;
        'spreadsheet-edit-refused': CustomEvent<{row: number; col: number; address: string; text: string; message: string}>;
        'spreadsheet-row-submit': CustomEvent<SheetSubmitContext>;
        'spreadsheet-row-state': CustomEvent<SpreadSheetRowStateDetail>;
        'spreadsheet-row-conflict': CustomEvent<SheetRowConflict & {row: number}>;
        'spreadsheet-sort': CustomEvent<SpreadSheetSortDetail>;
    }
}

/** The signs of a CSV file, from its data. `decimal` is null and `confident` false when the numbers can be read both ways, for example only "1,234". */
export interface CsvFormat {
    delimiter: ',' | ';' | '\t';
    decimal: ',' | '.' | null;
    group: ',' | '.' | null;
    order: ('year' | 'month' | 'day')[] | null;
    confident: boolean;
    /** Some cells that can be read both ways. */
    ambiguous: string[];
}
export declare function detectCsvFormat(text: string, options?: {sample?: number}): CsvFormat;
/** The cells of an HTML table from the clipboard. `raw` is true for an exact value from Excel or Google Sheets. null when the HTML has no table. */
export declare function readClipboardTable(html: string): {input: string; raw: boolean}[][] | null;
/** A text in the form of a locale to the canonical input of the model: '1.234,5' in 'de-DE' to '1234.5'. */
export declare function canonicalCellInput(text: string, locale: string | null | undefined): string;
/** A canonical input in the form of a locale. `type` is the shown type of the cell, such as 'number' or 'date'. */
export declare function localCellInput(input: string, locale: string | null | undefined, type?: string | null): string;
