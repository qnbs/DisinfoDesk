/**
 * Explicit stub for optional `jspdf` rasterizers (`html2canvas`, `canvg`) that
 * DisinfoDesk does not invoke (`pdfExportService.ts` uses vector jsPDF primitives only).
 */
export default function unusedOptionalDepStub(): never {
  throw new Error('Optional jsPDF HTML/SVG rasterizer is not bundled in DisinfoDesk.');
}
