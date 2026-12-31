namespace InventoryAPI.Models.DTOs;
using Microsoft.AspNetCore.Http;

public class UpdateProductInfoDTO
{
    public int Id { get; set; }

    public string? Comments { get; set; }

    public IFormFile? ProductImage { get; set; }

    public decimal? SellingPrice { get; set; }

    public decimal? MRP { get; set; }
}