namespace InventoryAPI.Models
{
    public class InvoiceReportRequest
    {
        public string InvoiceNumber { get; set; }
        public int? gstFlag { get; set; }

    }
}
