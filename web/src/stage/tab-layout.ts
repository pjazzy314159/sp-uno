import { TAB_COLUMNS } from "./constants.ts"

export const TAB_LABEL_WIDTH_REM = 1.75
export const TAB_CARD_PAD_X_REM = 0.75
export const TAB_COLUMN_MIN_REM = 1.85

export function tabStaffGridTemplate(columns = TAB_COLUMNS): string {
  return `${TAB_LABEL_WIDTH_REM}rem repeat(${columns}, minmax(${TAB_COLUMN_MIN_REM}rem, 1fr))`
}

export function tabPlayheadLeft(offset: number, columns = TAB_COLUMNS): string {
  const inset = TAB_CARD_PAD_X_REM + TAB_LABEL_WIDTH_REM
  const remainder = TAB_CARD_PAD_X_REM * 2 + TAB_LABEL_WIDTH_REM
  return `calc(${inset}rem + (${offset} + 0.5) * ((100% - ${remainder}rem) / ${columns}))`
}
