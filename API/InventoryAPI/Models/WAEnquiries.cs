using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace InventoryAPI.Models
{
    [Table("tblWAEnquiryHeader")]
    public class tblWAEnquiryHeader
    {
        public int id { get; set; }

        public string? name { get; set; }
     
        public string? phone { get; set; }
     
        public decimal? totalAmount { get; set; }
     
        public string? status { get; set; }

        public DateTime? createdDate { get; set; }
    }

    [Table("tblWAEnquiryDetails")]
    public class tblWAEnquiryDetails
    {
        public int id { get; set; }

        public int? enquiryId { get; set; }

        public int? inventoryId { get; set; }

        public int? count { get; set; }

        public int? price { get; set; }

        public DateTime? createdDate { get; set; }
    }
}
