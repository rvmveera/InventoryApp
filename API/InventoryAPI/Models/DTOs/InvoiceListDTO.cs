namespace InventoryAPI.Models.DTOs
{
    public class InvoiceListDto
    {
        public InvoiceListDto()
        {
        }
        public int InvoiceId { get; set; }
        public string InvoiceNumber { get; set; }
        public string BuyerName { get; set; }
        public DateTime InvoiceDate { get; set; }
        public decimal InvoiceTotal { get; set; }
    }
}
