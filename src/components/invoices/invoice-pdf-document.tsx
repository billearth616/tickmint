import { Document, Page, Text, View, StyleSheet, Svg, Path } from "@react-pdf/renderer";
import { formatMoney } from "@/lib/money";
import type { InvoiceWithClient } from "@/lib/types";

// Matches the app's brand primary (oklch(0.52 0.13 165), an emerald/mint
// teal) — react-pdf doesn't support oklch, so this is the closest hex.
const BRAND = "#059669";
const BRAND_TINT = "#ecfdf5";
const BRAND_BORDER = "#a7f3d0";
const INK = "#1f2937";
const MUTED = "#6b7280";
const BORDER = "#e5e7eb";
const ROW_ALT = "#f9fafb";

const styles = StyleSheet.create({
  page: {
    paddingTop: 48,
    paddingBottom: 64,
    paddingHorizontal: 48,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: INK,
  },

  // Header: logo mark + wordmark on the left, "INVOICE" + number on the right.
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 28,
  },
  logoRow: { flexDirection: "row", alignItems: "center" },
  wordmark: { fontSize: 16, fontFamily: "Helvetica-Bold", marginLeft: 8, color: INK },
  invoiceLabel: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: BRAND,
    letterSpacing: 2,
  },
  invoiceNumber: { fontSize: 10, color: MUTED, marginTop: 2 },

  divider: { borderBottomWidth: 1, borderBottomColor: BORDER, marginBottom: 24 },

  // Bill-to / invoice-details meta row.
  metaRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 28 },
  label: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: MUTED,
    letterSpacing: 1,
    marginBottom: 6,
  },
  clientName: { fontSize: 12, fontFamily: "Helvetica-Bold", marginBottom: 2 },
  muted: { color: MUTED, marginBottom: 2 },

  detailsBox: {
    minWidth: 180,
    backgroundColor: BRAND_TINT,
    borderRadius: 6,
    padding: 12,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  detailLabel: { color: MUTED },
  detailValue: { fontFamily: "Helvetica-Bold" },
  statusPill: {
    color: BRAND,
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
    letterSpacing: 0.5,
  },

  // Line-items table.
  tableHeader: {
    flexDirection: "row",
    backgroundColor: BRAND_TINT,
    borderTopWidth: 1,
    borderTopColor: BRAND_BORDER,
    borderBottomWidth: 1,
    borderBottomColor: BRAND_BORDER,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  tableHeaderText: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: BRAND,
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  tableRowAlt: { backgroundColor: ROW_ALT },
  colDate: { width: "14%" },
  colProject: { width: "26%", fontFamily: "Helvetica-Bold" },
  colDuration: { width: "26%", color: MUTED },
  colDesc: { width: "20%", color: MUTED },
  colTotal: { width: "14%", textAlign: "right", fontFamily: "Helvetica-Bold" },

  // Total.
  totalWrap: { flexDirection: "row", justifyContent: "flex-end", marginTop: 20 },
  totalBox: {
    minWidth: 220,
    backgroundColor: BRAND,
    borderRadius: 6,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: { color: "#ffffff", fontSize: 10, letterSpacing: 0.5 },
  totalAmount: { color: "#ffffff", fontSize: 16, fontFamily: "Helvetica-Bold" },

  // Footer (fixed — repeats on every page).
  footer: {
    position: "absolute",
    bottom: 32,
    left: 48,
    right: 48,
    textAlign: "center",
    color: MUTED,
    fontSize: 8,
  },
  pageNumber: {
    position: "absolute",
    bottom: 32,
    right: 48,
    fontSize: 8,
    color: MUTED,
  },
});

function LogoMark() {
  return (
    <Svg width={26} height={26} viewBox="0 0 32 32">
      <Path d="M0 8a8 8 0 0 1 8-8h16a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8V8Z" fill={BRAND} />
      <Path
        d="M9 16.5l4.5 4.5L23 11"
        stroke="#ffffff"
        strokeWidth={2.75}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function InvoicePdfDocument({ invoice }: { invoice: InvoiceWithClient }) {
  const money = (amount: number) => formatMoney(amount, invoice.currency);

  return (
    <Document title={`Invoice ${invoice.invoice_number}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerRow}>
          <View style={styles.logoRow}>
            <LogoMark />
            <Text style={styles.wordmark}>Tickmint</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={styles.invoiceLabel}>INVOICE</Text>
            <Text style={styles.invoiceNumber}>{invoice.invoice_number}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.metaRow}>
          <View>
            <Text style={styles.label}>BILL TO</Text>
            <Text style={styles.clientName}>{invoice.client?.name}</Text>
            {invoice.client?.company && <Text style={styles.muted}>{invoice.client.company}</Text>}
            <Text style={styles.muted}>{invoice.client?.email}</Text>
          </View>
          <View style={styles.detailsBox}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Issue date</Text>
              <Text style={styles.detailValue}>{invoice.issue_date}</Text>
            </View>
            {invoice.due_date && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Due date</Text>
                <Text style={styles.detailValue}>{invoice.due_date}</Text>
              </View>
            )}
            <View style={[styles.detailRow, { marginBottom: 0 }]}>
              <Text style={styles.detailLabel}>Status</Text>
              <Text style={styles.statusPill}>{invoice.status.toUpperCase()}</Text>
            </View>
          </View>
        </View>

        <View>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, styles.colDate]}>DATE</Text>
            <Text style={[styles.tableHeaderText, styles.colProject]}>PROJECT</Text>
            <Text style={[styles.tableHeaderText, styles.colDuration]}>DURATION &amp; RATE</Text>
            <Text style={[styles.tableHeaderText, styles.colDesc]}>NOTES</Text>
            <Text style={[styles.tableHeaderText, styles.colTotal]}>AMOUNT</Text>
          </View>
          {invoice.snapshot_json.map((line, i) => (
            <View
              style={i % 2 === 1 ? [styles.tableRow, styles.tableRowAlt] : styles.tableRow}
              key={line.time_entry_id}
              wrap={false}
            >
              <Text style={styles.colDate}>{line.date}</Text>
              <Text style={styles.colProject}>{line.project_name}</Text>
              <Text style={styles.colDuration}>
                {Math.floor(line.duration_minutes / 60)}h {line.duration_minutes % 60}m @ {money(line.rate)}/hr
              </Text>
              <Text style={styles.colDesc}>{line.description ?? ""}</Text>
              <Text style={styles.colTotal}>{money(line.line_total)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.totalWrap}>
          <View style={styles.totalBox}>
            <Text style={styles.totalLabel}>TOTAL DUE</Text>
            <Text style={styles.totalAmount}>{money(invoice.total_amount)}</Text>
          </View>
        </View>

        <Text style={styles.footer} fixed>
          Thank you for your business — generated by Tickmint
        </Text>
        <Text
          style={styles.pageNumber}
          fixed
          render={({ pageNumber, totalPages }) => (totalPages > 1 ? `Page ${pageNumber} of ${totalPages}` : "")}
        />
      </Page>
    </Document>
  );
}
