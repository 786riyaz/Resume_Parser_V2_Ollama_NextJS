// FR-14/FR-15: Export Candidates.xlsx with bold blue header, auto width,
// borders, filters, frozen header row, and alternating row colors.

import ExcelJS from "exceljs";
import type { Candidate } from "./types";

const COLUMNS: { header: string; key: keyof Candidate; width: number }[] = [
  { header: "Name", key: "name", width: 24 },
  { header: "Phone", key: "mobile", width: 16 },
  { header: "Email", key: "email", width: 28 },
  { header: "10th", key: "tenth", width: 12 },
  { header: "12th", key: "twelfth", width: 12 },
  { header: "Diploma", key: "diploma", width: 18 },
  { header: "Graduation", key: "graduation", width: 22 },
  { header: "Post Graduation", key: "postGraduation", width: 20 },
  { header: "B.Tech Score", key: "btech", width: 14 },
  { header: "CGPA", key: "cgpa", width: 10 },
  { header: "Percentage", key: "percentage", width: 12 },
  { header: "JEE Rank", key: "jeeRank", width: 12 },
  { header: "JEE Percentile", key: "jeePercentile", width: 14 },
  { header: "College", key: "college", width: 28 },
  { header: "Branch", key: "branch", width: 20 },
  { header: "Graduation Year", key: "graduationYear", width: 16 },
  { header: "Comment", key: "comment", width: 45 },
  { header: "Source File", key: "fileName", width: 24 },
];

const HEADER_BLUE = "FF1F4E8C";
const ROW_ALT = "FFF1F5FB";
const BORDER: Partial<ExcelJS.Border> = { style: "thin", color: { argb: "FFB9C2D0" } };

export async function buildCandidatesWorkbook(candidates: Candidate[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Resume Parser";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Candidates", {
    views: [{ state: "frozen", ySplit: 1 }], // freeze header row
  });

  sheet.columns = COLUMNS.map((c) => ({ header: c.header, key: c.key as string, width: c.width }));

  const headerRow = sheet.getRow(1);
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_BLUE } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = { top: BORDER, left: BORDER, bottom: BORDER, right: BORDER };
  });
  headerRow.height = 22;

  candidates.forEach((c, idx) => {
    const row = sheet.addRow({
      name: c.name ?? "",
      mobile: c.mobile ?? "",
      email: c.email ?? "",
      tenth: c.tenth ?? "",
      twelfth: c.twelfth ?? "",
      diploma: c.diploma ?? "",
      graduation: c.graduation ?? "",
      postGraduation: c.postGraduation ?? "",
      btech: c.btech ?? "",
      cgpa: c.cgpa ?? "",
      percentage: c.percentage ?? "",
      jeeRank: c.jeeRank ?? "",
      jeePercentile: c.jeePercentile ?? "",
      college: c.college ?? "",
      branch: c.branch ?? "",
      graduationYear: c.graduationYear ?? "",
      comment: c.comment ?? "",
      fileName: c.fileName,
    });

    const isAlt = idx % 2 === 1;
    row.eachCell((cell) => {
      cell.border = { top: BORDER, left: BORDER, bottom: BORDER, right: BORDER };
      cell.alignment = { vertical: "middle", wrapText: false };
      if (isAlt) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: ROW_ALT } };
      }
    });
  });

  // Auto filter across the header range (FR-15: Filters)
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: COLUMNS.length },
  };

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
