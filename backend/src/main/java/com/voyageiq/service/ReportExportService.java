package com.voyageiq.service;

import com.lowagie.text.*;
import com.lowagie.text.Font;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.voyageiq.domain.entity.Booking;
import com.voyageiq.domain.repository.BookingRepository;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class ReportExportService {

    private final BookingRepository bookingRepository;
    private final AnalyticsService analyticsService;

    public ReportExportService(BookingRepository bookingRepository, AnalyticsService analyticsService) {
        this.bookingRepository = bookingRepository;
        this.analyticsService = analyticsService;
    }

    public byte[] exportAnalyticsPdf() {
        Map<String, Object> overview = analyticsService.getOverview(null, null, null);
        List<Booking> bookings = bookingRepository.findAllByOrderByCreatedAtDesc();

        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4.rotate(), 32, 32, 32, 32);
            PdfWriter.getInstance(doc, baos);
            doc.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, new Color(11, 31, 58));
            Font subFont = FontFactory.getFont(FontFactory.HELVETICA, 10, new Color(71, 85, 105));
            Font headerFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.WHITE);
            Font cellFont = FontFactory.getFont(FontFactory.HELVETICA, 8, new Color(30, 41, 59));

            doc.add(new Paragraph("VoyageIQ — Executive Tourism & Booking Analytics Report", titleFont));
            doc.add(new Paragraph("Generated: " + Instant.now() + " | Countries Covered: " + overview.get("totalCountries")
                + " | Active Destinations: " + overview.get("totalDestinations"), subFont));
            doc.add(Chunk.NEWLINE);

            PdfPTable kpiTable = new PdfPTable(4);
            kpiTable.setWidthPercentage(100);
            addKpiCell(kpiTable, "Total Bookings", String.valueOf(overview.get("totalBookings")), headerFont, cellFont);
            addKpiCell(kpiTable, "Total Revenue (USD)", "$" + overview.get("totalRevenueUsd"), headerFont, cellFont);
            addKpiCell(kpiTable, "Cancellation Rate", overview.get("cancellationRatePct") + "%", headerFont, cellFont);
            addKpiCell(kpiTable, "Forecast Next Month", "$" + overview.get("predictedNextMonthRevenueUsd"), headerFont, cellFont);
            doc.add(kpiTable);
            doc.add(Chunk.NEWLINE);

            PdfPTable table = new PdfPTable(new float[]{1.4f, 2.8f, 1.4f, 1.2f, 1.2f, 1.3f, 1.3f, 1.4f});
            table.setWidthPercentage(100);
            String[] cols = {"Ref", "Item", "Type", "Scope", "Travelers", "Amount USD", "Status", "Payment"};
            for (String col : cols) {
                PdfPCell c = new PdfPCell(new Phrase(col, headerFont));
                c.setBackgroundColor(new Color(11, 31, 58));
                c.setPadding(6);
                table.addCell(c);
            }
            for (Booking b : bookings) {
                table.addCell(new Phrase(b.getBookingRef(), cellFont));
                table.addCell(new Phrase(b.getItemTitle(), cellFont));
                table.addCell(new Phrase(b.getBookingType(), cellFont));
                table.addCell(new Phrase(b.getTravelScope(), cellFont));
                table.addCell(new Phrase(String.valueOf(b.getTravelersCount()), cellFont));
                table.addCell(new Phrase("$" + b.getTotalAmountUsd(), cellFont));
                table.addCell(new Phrase(b.getStatus(), cellFont));
                table.addCell(new Phrase(b.getPaymentStatus(), cellFont));
            }
            doc.add(table);
            doc.close();
            return baos.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to generate PDF report: " + e.getMessage(), e);
        }
    }

    public byte[] exportAnalyticsExcel() {
        List<Booking> bookings = bookingRepository.findAllByOrderByCreatedAtDesc();
        Map<String, Object> overview = analyticsService.getOverview(null, null, null);

        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            CellStyle hdr = wb.createCellStyle();
            org.apache.poi.ss.usermodel.Font hf = wb.createFont();
            hf.setBold(true);
            hdr.setFont(hf);

            Sheet summary = wb.createSheet("Executive Summary");
            String[][] kpis = {
                {"Metric", "Value"},
                {"Generated At", Instant.now().toString()},
                {"Countries Covered", String.valueOf(overview.get("totalCountries"))},
                {"Destinations", String.valueOf(overview.get("totalDestinations"))},
                {"Total Bookings", String.valueOf(overview.get("totalBookings"))},
                {"Total Revenue (USD)", String.valueOf(overview.get("totalRevenueUsd"))},
                {"Pending Payments (USD)", String.valueOf(overview.get("pendingPaymentsUsd"))},
                {"Cancellation Rate (%)", String.valueOf(overview.get("cancellationRatePct"))},
                {"Avg Hotel Occupancy (%)", String.valueOf(overview.get("avgHotelOccupancyPct"))},
                {"Next Month Revenue Forecast (USD)", String.valueOf(overview.get("predictedNextMonthRevenueUsd"))}
            };
            for (int r = 0; r < kpis.length; r++) {
                org.apache.poi.ss.usermodel.Row row = summary.createRow(r);
                row.createCell(0).setCellValue(kpis[r][0]);
                row.createCell(1).setCellValue(kpis[r][1]);
                if (r == 0) {
                    row.getCell(0).setCellStyle(hdr);
                    row.getCell(1).setCellStyle(hdr);
                }
            }
            summary.autoSizeColumn(0);
            summary.autoSizeColumn(1);

            Sheet sheet = wb.createSheet("Bookings");
            String[] cols = {"Ref", "Customer", "Destination", "Country", "Item", "Type", "Scope", "Start Date", "End Date", "Travelers", "Total USD", "Status", "Payment Status", "Mode"};
            org.apache.poi.ss.usermodel.Row hRow = sheet.createRow(0);
            for (int i = 0; i < cols.length; i++) {
                org.apache.poi.ss.usermodel.Cell cell = hRow.createCell(i);
                cell.setCellValue(cols[i]);
                cell.setCellStyle(hdr);
            }
            int rIdx = 1;
            for (Booking b : bookings) {
                org.apache.poi.ss.usermodel.Row r = sheet.createRow(rIdx++);
                r.createCell(0).setCellValue(b.getBookingRef());
                r.createCell(1).setCellValue(b.getUser().getFullName());
                r.createCell(2).setCellValue(b.getDestination().getName());
                r.createCell(3).setCellValue(b.getDestination().getCountry().getName());
                r.createCell(4).setCellValue(b.getItemTitle());
                r.createCell(5).setCellValue(b.getBookingType());
                r.createCell(6).setCellValue(b.getTravelScope());
                r.createCell(7).setCellValue(b.getStartDate().toString());
                r.createCell(8).setCellValue(b.getEndDate().toString());
                r.createCell(9).setCellValue(b.getTravelersCount());
                r.createCell(10).setCellValue(b.getTotalAmountUsd().doubleValue());
                r.createCell(11).setCellValue(b.getStatus());
                r.createCell(12).setCellValue(b.getPaymentStatus());
                r.createCell(13).setCellValue(b.getProviderMode());
            }
            for (int i = 0; i < cols.length; i++) sheet.autoSizeColumn(i);

            wb.write(baos);
            return baos.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to generate Excel report: " + e.getMessage(), e);
        }
    }

    public byte[] exportBookingVoucherPdf(Booking b) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 42, 42, 42, 42);
            PdfWriter.getInstance(doc, baos);
            doc.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20, new Color(11, 31, 58));
            Font labelFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, new Color(15, 82, 186));
            Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 11, new Color(30, 41, 59));
            Font noticeFont = FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 9, new Color(146, 64, 14));

            doc.add(new Paragraph("VOYAGEIQ DIGITAL TRAVEL VOUCHER & INVOICE", titleFont));
            doc.add(new Paragraph("Booking Reference: " + b.getBookingRef() + "   |   Voucher Code: " + b.getVoucherCode(), labelFont));
            doc.add(Chunk.NEWLINE);

            PdfPTable t = new PdfPTable(new float[]{1.4f, 2.6f});
            t.setWidthPercentage(100);
            addPair(t, "Traveler", b.getUser().getFullName() + " (" + b.getUser().getEmail() + ")", labelFont, bodyFont);
            addPair(t, "Reservation Item", b.getItemTitle(), labelFont, bodyFont);
            addPair(t, "Destination", b.getDestination().getName() + ", " + b.getDestination().getCountry().getName(), labelFont, bodyFont);
            addPair(t, "Type / Scope", b.getBookingType() + " / " + b.getTravelScope(), labelFont, bodyFont);
            addPair(t, "Travel Dates", b.getStartDate() + " to " + b.getEndDate(), labelFont, bodyFont);
            addPair(t, "Travelers", String.valueOf(b.getTravelersCount()), labelFont, bodyFont);
            addPair(t, "Subtotal", "$" + b.getUnitPriceUsd().multiply(java.math.BigDecimal.valueOf(b.getTravelersCount())), labelFont, bodyFont);
            addPair(t, "Discount", "-$" + b.getDiscountUsd(), labelFont, bodyFont);
            addPair(t, "Tax", "$" + b.getTaxUsd(), labelFont, bodyFont);
            addPair(t, "Total Charged", "$" + b.getTotalAmountUsd() + " (" + b.getCurrencyCode() + ")", labelFont, bodyFont);
            addPair(t, "Booking Status", b.getStatus() + " | Payment: " + b.getPaymentStatus(), labelFont, bodyFont);
            addPair(t, "Provider Mode", b.getProviderMode(), labelFont, bodyFont);
            doc.add(t);

            doc.add(Chunk.NEWLINE);
            doc.add(new Paragraph("Emergency Contacts (" + b.getDestination().getCountry().getName() + "): Police "
                + b.getDestination().getCountry().getEmergencyPolice() + " | Ambulance "
                + b.getDestination().getCountry().getEmergencyAmbulance() + " | Fire "
                + b.getDestination().getCountry().getEmergencyFire(), bodyFont));
            doc.add(Chunk.NEWLINE);
            if (!"LIVE_PROVIDER".equals(b.getProviderMode())) {
                doc.add(new Paragraph("Notice: Issued under VoyageIQ SANDBOX_DEMO mode. No real airline PNR, hotel GDS lock, or live card charge was executed.", noticeFont));
            }
            doc.close();
            return baos.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to generate voucher PDF: " + e.getMessage(), e);
        }
    }

    private void addKpiCell(PdfPTable table, String label, String value, Font hf, Font cf) {
        PdfPCell c = new PdfPCell();
        c.setBackgroundColor(new Color(241, 245, 249));
        c.setPadding(8);
        c.addElement(new Phrase(label, FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8, new Color(71, 85, 105))));
        c.addElement(new Phrase(value, FontFactory.getFont(FontFactory.HELVETICA_BOLD, 13, new Color(11, 31, 58))));
        table.addCell(c);
    }

    private void addPair(PdfPTable t, String k, String v, Font lf, Font bf) {
        PdfPCell c1 = new PdfPCell(new Phrase(k, lf));
        c1.setPadding(7);
        c1.setBackgroundColor(new Color(248, 250, 252));
        PdfPCell c2 = new PdfPCell(new Phrase(v != null ? v : "-", bf));
        c2.setPadding(7);
        t.addCell(c1);
        t.addCell(c2);
    }
}
