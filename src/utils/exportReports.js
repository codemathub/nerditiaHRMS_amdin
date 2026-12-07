import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

/**
 * Export tabular data as a formatted .xlsx Excel workbook.
 */
export function exportToExcel({ fileName, sheetName = 'Report', headers, rows }) {
  const aoa = [headers, ...rows]
  const ws = XLSX.utils.aoa_to_sheet(aoa)

  // Auto-size columns based on content width
  ws['!cols'] = headers.map((h, colIdx) => {
    let maxLen = String(h ?? '').length
    for (const row of rows) {
      const len = String(row?.[colIdx] ?? '').length
      if (len > maxLen) maxLen = len
    }
    return { wch: Math.min(40, Math.max(10, maxLen + 3)) }
  })

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, String(sheetName).slice(0, 31))
  XLSX.writeFile(wb, `${fileName}.xlsx`)
}

/**
 * Export tabular data as a styled .pdf document.
 */
export function exportToPdf({
  fileName,
  title,
  subtitle = '',
  headers,
  rows,
  orientation = 'landscape',
}) {
  const doc = new jsPDF({ orientation, unit: 'pt', format: 'a4' })
  doc.setFontSize(15)
  doc.setTextColor(15, 23, 42)
  doc.text(String(title || 'Report'), 32, 34)

  const metaLine = [subtitle, `Generated: ${new Date().toLocaleString([], { hour12: false })}`]
    .filter(Boolean)
    .join('  |  ')
  doc.setFontSize(9.5)
  doc.setTextColor(100, 116, 139)
  doc.text(metaLine, 32, 50)

  autoTable(doc, {
    startY: 64,
    head: [headers],
    body: rows.map((r) => r.map((cell) => (cell === null || cell === undefined ? '-' : String(cell)))),
    styles: {
      fontSize: 8,
      cellPadding: 4,
      overflow: 'linebreak',
      textColor: [15, 23, 42],
    },
    headStyles: {
      fillColor: [79, 70, 229],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 32, right: 32, bottom: 28 },
  })

  doc.save(`${fileName}.pdf`)
}
