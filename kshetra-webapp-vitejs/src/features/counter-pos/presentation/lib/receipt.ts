import type { CounterReceipt, CounterReceiptItem } from '@/features/counter-pos/domain/entities/counter-receipt'
import { receiptDevotees } from '@/features/counter-pos/domain/entities/counter-receipt'
import { formatDateNumeric } from './date'

export interface ReceiptRow {
  readonly sl: number
  readonly name: string
  readonly nakshatra: string
  readonly pooja: string
  readonly date: string
  readonly amount: number
}

/** One printed page — poojas are grouped onto separate pages by god. */
export interface ReceiptPage {
  readonly god: string
  readonly rows: readonly ReceiptRow[]
  readonly total: number
  /** This page's remarks only; empty when none were typed and the box prints blank. */
  readonly remarks: readonly string[]
}

/** The whole printed receipt: a header repeated on every page, and a closing total. */
export interface ReceiptDocument {
  /** The server's own number (`RCP-1001`), printed unchanged so it can be searched for. */
  readonly invoiceNo: string
  readonly dateTime: string
  readonly counter: string
  readonly pages: readonly ReceiptPage[]
  /** Sum of the page totals, so the printed figures always add up. */
  readonly grandTotal: number
}

/** "02/07/2026/10:11:13 PM" from the receipt's server timestamp. */
function formatStamp(isoDateTime: string): string {
  const stamp = new Date(isoDateTime)
  if (Number.isNaN(stamp.getTime())) return isoDateTime
  const two = (n: number) => String(n).padStart(2, '0')
  const date = `${two(stamp.getDate())}/${two(stamp.getMonth() + 1)}/${stamp.getFullYear()}`
  const hours = stamp.getHours()
  const time = `${two(hours % 12 || 12)}:${two(stamp.getMinutes())}:${two(stamp.getSeconds())}`
  return `${date}/${time} ${hours < 12 ? 'AM' : 'PM'}`
}

/**
 * Remarks are typed per pooja but share one box under their god's table, so
 * each is labelled with its pooja unless the page only has one.
 */
function collectRemarks(items: readonly CounterReceiptItem[]): readonly string[] {
  const remarks = items
    .filter((item) => item.remarks.trim())
    .map((item) => (items.length > 1 ? `${item.name}: ${item.remarks.trim()}` : item.remarks.trim()))
  return [...new Set(remarks)]
}

/**
 * Groups a receipt's items by god and expands each into per-person, per-date
 * rows for printing.
 *
 * Page totals come from each item's server-computed `amount`, not from
 * multiplying the rows out: `amount` already excludes cancelled occurrences,
 * so on a partly-voided receipt the two would disagree and the server is right.
 */
export function buildReceiptDocument(receipt: CounterReceipt): ReceiptDocument {
  const byGod = new Map<string, CounterReceiptItem[]>()
  for (const item of receipt.items) {
    const god = item.god || 'Temple'
    const existing = byGod.get(god)
    if (existing) existing.push(item)
    else byGod.set(god, [item])
  }

  const fallbackPeople = receiptDevotees(receipt)

  const pages = [...byGod].map(([god, items]): ReceiptPage => {
    const rows: ReceiptRow[] = []
    for (const item of items) {
      const people = item.people.length > 0 ? item.people : fallbackPeople.slice(0, item.peopleCount || 1)
      for (const date of item.dates) {
        for (const person of people) {
          rows.push({
            sl: rows.length + 1,
            name: person.name,
            nakshatra: person.nakshatram || '—',
            pooja: item.name,
            date: formatDateNumeric(date),
            amount: item.base,
          })
        }
      }
    }
    return {
      god,
      rows,
      total: items.reduce((sum, item) => sum + item.amount, 0),
      remarks: collectRemarks(items),
    }
  })

  return {
    invoiceNo: receipt.receiptNo,
    dateTime: formatStamp(receipt.createdAt),
    // `staff_name` is the staff member's full name, falling back to their
    // email — both can be blank, and a receipt must not print an empty till.
    counter: receipt.staffName || 'Counter',
    pages,
    grandTotal: pages.reduce((sum, page) => sum + page.total, 0),
  }
}
