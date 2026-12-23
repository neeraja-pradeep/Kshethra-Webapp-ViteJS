import templeLogo from '@/assets/temple-logo.png'
import { TEMPLE_NAME } from '@/core/config/app'
import { cn } from '@/shared/lib/cn'
import { Button, Icon } from '@/shared/ui'
import { PAPER_SIZES, usePaperSize } from '@/shared/hooks/usePaperSize'
import type { PaperSize } from '@/shared/hooks/usePaperSize'

import type { ReceiptDocument } from '@/features/counter-pos/presentation/lib/receipt'

/**
 * Everything inside a sheet is sized in `em`, so one font size per paper scales
 * the whole receipt. The widths are the sheet's printable width, which makes
 * the on-screen preview wrap the way the paper will.
 */
const SHEET: Record<PaperSize, string> = {
  A4: 'w-[688px] text-[14px]',
  A5: 'w-[499px] text-[10.5px]',
}

const CELL = 'px-[0.8em] py-[0.85em] text-left align-middle'

/** "₹ 1780" — the temple's receipt prints amounts spaced and ungrouped. */
function formatAmount(amount: number): string {
  return `₹ ${Number.isInteger(amount) ? amount : amount.toFixed(2)}`
}

export interface ReceiptProps {
  open: boolean
  /** Null until a sale has been saved. */
  receipt: ReceiptDocument | null
  closeLabel: string
  onClose: () => void
  onPrint: () => void
}

/**
 * The pooja receipt, laid out to the temple's own invoice template: one
 * bordered page per god with the header repeated on each, then the grand total
 * and a remarks box closing the last page.
 *
 * The remarks box always prints. Left empty, it is there to be written in.
 *
 * On screen the pages stack in a scroller anchored to the **top** of the
 * overlay. Centring them instead pushed the head of a tall receipt above the
 * viewport, where no amount of scrolling reached it.
 *
 * On paper `ks-print-page` takes over from the fixed-width card: the sheet
 * chooses the width, so the same markup prints correctly on A4 and A5.
 */
export function Receipt({ open, receipt, closeLabel, onClose, onPrint }: ReceiptProps) {
  const { paper, setPaper } = usePaperSize()

  if (!open || !receipt) return null

  const lastIndex = receipt.pages.length - 1

  return (
    <div className="fixed inset-0 z-[120] overflow-y-auto overscroll-contain bg-overlay p-6 [backdrop-filter:blur(2px)] print:static print:overflow-visible print:bg-transparent print:p-0 print:[backdrop-filter:none]">
      <div className="ks-print-region mx-auto flex w-fit flex-col items-center gap-4">
        {receipt.pages.map((page, index) => (
          <div
            key={page.god}
            className={cn(
              'ks-print-page box-content bg-white p-6 font-[Arial,"Noto_Sans_Malayalam","Noto_Sans",sans-serif] leading-tight text-black shadow-xl print:box-border print:p-0',
              SHEET[paper],
            )}
          >
            <div className="flex items-start justify-between border border-b-0 border-black px-[0.9em] pb-[3.6em] pt-[1.8em]">
              <img src={templeLogo} alt={TEMPLE_NAME} className="w-[13em]" />
              <div className="flex flex-col gap-[0.6em] text-right">
                <div className="text-[1.4em] font-bold">Invoice No : {receipt.invoiceNo}</div>
                <div className="text-[0.9em]">Date &amp; Time : {receipt.dateTime}</div>
                <div className="text-[0.9em]">Counter : {receipt.counter}</div>
              </div>
            </div>

            <table className="w-full border-collapse border-2 border-black">
              <thead>
                <tr className="border-b-2 border-black">
                  <th colSpan={6} className="px-[0.8em] pb-[1.4em] pt-[2em] text-center text-[1.15em] font-normal">
                    {page.god}
                  </th>
                </tr>
                <tr className="border-b-2 border-black font-bold">
                  <th className={cn(CELL, 'whitespace-nowrap')}>Sl no</th>
                  <th className={CELL}>പേര്</th>
                  <th className={CELL}>നക്ഷത്രം</th>
                  <th className={CELL}>വഴിപാട്</th>
                  <th className={CELL}>തീയതി</th>
                  <th className={CELL}>തുക</th>
                </tr>
              </thead>
              <tbody>
                {page.rows.map((row) => (
                  <tr key={row.sl} className="ks-print-row border-b-2 border-black">
                    <td className={CELL}>{row.sl}</td>
                    <td className={CELL}>{row.name}</td>
                    <td className={CELL}>{row.nakshatra}</td>
                    <td className={CELL}>{row.pooja}</td>
                    <td className={cn(CELL, 'whitespace-nowrap')}>{row.date}</td>
                    <td className={cn(CELL, 'whitespace-nowrap')}>{formatAmount(row.amount)}</td>
                  </tr>
                ))}
                <tr className="ks-print-row font-bold">
                  <td colSpan={5} className={cn(CELL, 'text-right')}>
                    തുക
                  </td>
                  <td className={cn(CELL, 'whitespace-nowrap')}>{formatAmount(page.total)}</td>
                </tr>
              </tbody>
            </table>

            {index === lastIndex && (
              <div className="ks-print-row">
                <div className="flex justify-end gap-[1.2em] pt-[1.4em] text-[1.4em] font-bold">
                  <span>ആകെ തുക</span>
                  <span>{formatAmount(receipt.grandTotal)}</span>
                </div>
                <div className="mt-[1.6em] min-h-[6.5em] border border-black px-[0.9em] py-[0.7em]">
                  <div className="font-bold">Remarks :</div>
                  {receipt.remarks.map((remark) => (
                    <div key={remark} className="mt-[0.4em] whitespace-pre-wrap break-words">
                      {remark}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}

        <div className="flex items-center gap-2.5 pb-2 print:hidden">
          <div className="flex items-center gap-1.5 rounded-md bg-card p-1 shadow-xl">
            <span className="pl-1.5 text-2xs font-semibold uppercase tracking-wide text-ink-subtle">Paper</span>
            {PAPER_SIZES.map((size) => (
              <Button
                key={size}
                size="sm"
                theme={paper === size ? 'primary' : 'default'}
                variant={paper === size ? 'solid' : 'ghost'}
                onClick={() => setPaper(size)}
              >
                {size}
              </Button>
            ))}
          </div>
          <Button theme="default" variant="outline" onClick={onClose}>
            {closeLabel}
          </Button>
          <Button theme="primary" onClick={onPrint} iconLeft={<Icon name="printer" size={16} />}>
            Print receipt
          </Button>
        </div>
      </div>
    </div>
  )
}
