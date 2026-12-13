using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace InventoryAPI.Models
{    
    public class ConsigneeDetails
    {
        public int Id { get; set; }
        public string ConsigneeName { get; set; }
        public string Addr1 { get; set; }
        public string Addr2 { get; set; }
        public string Addr3 { get; set; }
        public string GSTIN { get; set; }
        public string Email { get; set; }
        public string State { get; set; }
        public string Code { get; set; }
        public string PlaceOfSupply { get; set; }
        public string ContactName { get; set; }
        public string MobileNo { get; set; }
    }
}
