namespace InventoryAPI.Models.DTOs
{    
    public class WAEnquiryRequestDto
    {
        public string Name { get; set; }
        public string Phone { get; set; }

        public List<WAEnquiryItemDto> Items { get; set; }
            = new List<WAEnquiryItemDto>();
    }

    public class WAEnquiryItemDto
    {
        public int InventoryId { get; set; }
        public int Count { get; set; }
        public int Price { get; set; }
    }
}
