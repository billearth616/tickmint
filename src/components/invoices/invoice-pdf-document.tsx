import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { formatMoney } from "@/lib/money";
import type { InvoiceWithClient } from "@/lib/types";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 11, fontFamily: "Helvetica" },
  title: { fontSize: 20, marginBottom: 4 },
  muted: { color: "#666666" },
  row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20 },
  section: { marginBottom: 16 },
  tableHeader: {
    flexDirection: "row",
    borderBottom: "1px solid #333333",
    paddingBottom: 4,
    marginBottom: 4,
    fontWeight: 700,
  },
  tableRow: {
    flexDirection: "row",
    borderBottom: "1px solid #eeeeee",
    paddingVertical: 4,
  },
  colDate: { width: "15%" },
  colProject: { width: "30%" },
  colDuration: { width: "15%" },
  colDesc: { width: "25%" },
  colTotal: { width: "15%", textAlign: "right" },
  totalRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 16,
    paddingTop: 8,
    borderTop: "1px solid #333333",
  },
});

export function InvoicePdfDocument({ invoice }: { invoice: InvoiceWithClient }) {
  const money = (amount: number) => formatMoney(amount, invoice.currency);
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.row}>
          <View>
            <Text style={styles.title}>Invoice {invoice.invoice_number}</Text>
            <Text style={styles.muted}>Issued: {invoice.issue_date}</Text>
            {invoice.due_date && <Text style={styles.muted}>Due: {invoice.due_date}</Text>}
          </View>
          <View>
            <Text>{invoice.client?.name}</Text>
            {invoice.client?.company && <Text style={styles.muted}>{invoice.client.company}</Text>}
            <Text style={styles.muted}>{invoice.client?.email}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.tableHeader}>
            <Text style={styles.colDate}>Date</Text>
            <Text style={styles.colProject}>Project</Text>
            <Text style={styles.colDuration}>Duration</Text>
            <Text style={styles.colDesc}>Description</Text>
            <Text style={styles.colTotal}>Amount</Text>
          </View>
          {invoice.snapshot_json.map((line) => (
            <View style={styles.tableRow} key={line.time_entry_id}>
              <Text style={styles.colDate}>{line.date}</Text>
              <Text style={styles.colProject}>{line.project_name}</Text>
              <Text style={styles.colDuration}>
                {Math.floor(line.duration_minutes / 60)}h {line.duration_minutes % 60}m @{" "}
                {money(line.rate)}/hr
              </Text>
              <Text style={styles.colDesc}>{line.description ?? ""}</Text>
              <Text style={styles.colTotal}>{money(line.line_total)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.totalRow}>
          <Text>Total Due: {money(invoice.total_amount)}</Text>
        </View>
      </Page>
    </Document>
  );
}
