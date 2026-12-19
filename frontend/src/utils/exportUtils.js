import { jsPDF } from "jspdf";
import * as XLSX from "xlsx";

export function exportToCSV(filename, rows) {
    if (!rows || rows.length === 0) return;
    const headers = Object.keys(rows[0]);
    const escapeCell = (val) => {
        const str = String(val ?? "").replace(/"/g, '""');
        return `"${str}"`;
    };
    const csvContent = [
        headers.map(escapeCell).join(","),
        ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${filename}.csv`;
    link.click();
    URL.revokeObjectURL(url);
}

export function exportToExcel(filename, sheetName, rows) {
    if (!rows || rows.length === 0) return;
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName || "Report");
    XLSX.writeFile(workbook, `${filename}.xlsx`);
}

export function exportToPDF(filename, title, rows) {
    if (!rows || rows.length === 0) return;
    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(14);
    doc.text(title || "StayWise Report", 14, 16);
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(`Generated: ${new Date().toLocaleString()} | Total Records: ${rows.length}`, 14, 23);

    const headers = Object.keys(rows[0]);
    let y = 32;
    doc.setFontSize(8);
    doc.setTextColor(20);

    const colWidth = Math.max(24, Math.floor(265 / Math.max(headers.length, 1)));
    doc.setFont(undefined, "bold");
    headers.forEach((h, idx) => {
        doc.text(String(h).slice(0, 18), 14 + idx * colWidth, y);
    });
    doc.setFont(undefined, "normal");
    y += 6;

    rows.slice(0, 45).forEach((row) => {
        if (y > 195) {
            doc.addPage();
            y = 20;
        }
        headers.forEach((h, idx) => {
            doc.text(String(row[h] ?? "-").slice(0, 22), 14 + idx * colWidth, y);
        });
        y += 6;
    });

    doc.save(`${filename}.pdf`);
}
