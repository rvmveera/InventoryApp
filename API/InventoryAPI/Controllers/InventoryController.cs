using ClosedXML.Excel;
using InventoryAPI.Models;
using InventoryAPI.Models.DTOs;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

[Route("api/[controller]")]
[ApiController]
public class InventoryController : ControllerBase
{
    private readonly MyDbContext _context;

    public InventoryController(MyDbContext context)
    {
        _context = context;
    }

    // READ - Get all inventory items
    [HttpGet]
    public async Task<ActionResult<IEnumerable<InventoryMaster>>> GetAll()
    {
        return await _context.tblInventoryMaster.ToListAsync();
    }


    // UPDATE - Modify item
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, InventoryMaster updatedItem)
    {
        if (id != updatedItem.id) return BadRequest();

        _context.Entry(updatedItem).State = EntityState.Modified;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    // DELETE - Remove item
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        var item = await _context.tblInventoryMaster.FindAsync(id);
        if (item == null) return NotFound();

        _context.tblInventoryMaster.Remove(item);
        await _context.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("GetAvailableStock")]
    public async Task<ActionResult<IEnumerable<InventoryDto>>> GetActiveInventory()
    {
        var query = from im in _context.tblInventoryMaster
                    join gt in _context.tblGoodsTypeGST
                        on im.goodsTypeId equals gt.Id

                    join ip in _context.tblInventoryPrice
                        on im.id equals ip.inventoryId

                    where im.Status == "A"
                    select new InventoryDto
                    {
                        GoodsTypeId = im.goodsTypeId,
                        GoodsType = gt.GoodsType,
                        InventoryId = im.id,
                        Goods_ServiceDesc = im.goods_serviceDesc,
                        AvailableQty = im.availableQty ?? 0,
                        GSTPercent = gt.GSTpercent,
                        hsnSac = im.hsnSac ?? "",
                        MRP = Convert.ToDecimal(ip.MRP),
                        sellingPrice = Convert.ToDecimal(ip.sellingPrice),
                        productImage = im.productImage
                    };

        var result = await query.ToListAsync();
        return Ok(result);
    }

    [HttpPost("export")]
    public IActionResult ExportActiveInventories()
    {

        var query = from tim in _context.tblInventoryMaster
                    join tg in _context.tblGoodsTypeGST
                        on tim.goodsTypeId equals tg.Id
                    join tip in _context.tblInventoryPrice
                        on tim.id equals tip.inventoryId into priceGroup
                    from tip in priceGroup.DefaultIfEmpty() // LEFT JOIN
                    where tim.Status == "A"
                    orderby tim.id
                    select new AvailableInventoryDto
                    {
                        Id = tim.id,
                        GoodsType = tg.GoodsType,
                        GoodsServiceDesc = tim.goods_serviceDesc,
                        price = tip != null ? tip.MRP : 0
                    };


        var data = query.ToList();

        using (var workbook = new XLWorkbook())
        {
            var worksheet = workbook.Worksheets.Add("Inventories");

            // Headers
            worksheet.Cell(1, 1).Value = "ID";
            worksheet.Cell(1, 2).Value = "GoodsType";
            worksheet.Cell(1, 3).Value = "GoodsServiceDesc";
            worksheet.Cell(1, 4).Value = "Price";

            int row = 2;
            foreach (var item in data)
            {
                worksheet.Cell(row, 1).Value = item.Id;
                worksheet.Cell(row, 2).Value = item.GoodsType;
                worksheet.Cell(row, 3).Value = item.GoodsServiceDesc;
                worksheet.Cell(row, 4).Value = item.price; // editable Price column
                row++;
            }

            // Lock all cells except Price column  // Explicitly lock first 3 columns
            worksheet.RangeUsed().Columns(1, 3).Style.Protection.SetLocked(true);
            worksheet.Column(4).Cells().Style.Protection.SetLocked(false);


            using (var stream = new MemoryStream())
            {
                workbook.SaveAs(stream);
                var content = stream.ToArray();
                return File(content,
                            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                            "ActiveInventories.xlsx");
            }
        }
    }

    [HttpPost("uploadPrice")]
    public async Task<IActionResult> UploadExcel(IFormFile file)
    {
        if (file == null || file.Length == 0)
            return BadRequest("No file uploaded.");

        using var stream = new MemoryStream();
        await file.CopyToAsync(stream);

        using var workbook = new XLWorkbook(stream);
        var worksheet = workbook.Worksheet(1); // First sheet
        var rows = worksheet.RangeUsed().RowsUsed();

        foreach (var row in rows.Skip(1)) // Skip header
        {
            var inventoryId = row.Cell(1).GetValue<int>();
            var price = row.Cell(4).GetValue<decimal>();

            var existing = await _context.tblInventoryPrice
                .FirstOrDefaultAsync(x => x.inventoryId == inventoryId);

            if (existing != null)
            {
                existing.MRP = price; // Update
            }
            else
            {
                _context.tblInventoryPrice.Add(new tblInventoryPrice
                {
                    inventoryId = inventoryId,
                    MRP = price
                });
            }
        }

        await _context.SaveChangesAsync();
        return Ok("Data inserted/updated successfully.");
    }


    [HttpGet("GetProductInfo/{productId:int}")]
    public async Task<IActionResult> GetProductInfo(int productId)
    {
        try
        {
            var product = await (
    from m in _context.tblInventoryMaster
    join p in _context.tblInventoryPrice
        on m.id equals p.inventoryId 
    where m.id == productId
    select new
    {
        id = m.id,
        productName = m.goods_serviceDesc,
        comments = m.comments,
        productImage = m.productImage,
        mrp = p.MRP,
        sellingPrice = p.sellingPrice
    }
).FirstOrDefaultAsync();

            if (product == null)
            {
                return NotFound(new
                {
                    message = "Product not found"
                });
            }

            return Ok(product);
        }
        catch (Exception)
        {
            return StatusCode(500, new
            {
                message = "Error fetching product information"
            });
        }
    }

    [HttpPost("UpdateProductInfo")]
    public async Task<IActionResult> UpdateProductInfo(
    [FromForm] UpdateProductInfoDTO dto)
    {
        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        try
        {
            // 1. Get inventory master record
            var inventory = await _context.tblInventoryMaster
                .FirstOrDefaultAsync(x => x.id == dto.Id);

            if (inventory == null)
            {
                return NotFound(new
                {
                    message = "Inventory product not found"
                });
            }

            // 2. Get inventory price record
            var inventoryPrice = await _context.tblInventoryPrice
                .FirstOrDefaultAsync(x => x.inventoryId == dto.Id);

            if (inventoryPrice == null)
            {
                return NotFound(new
                {
                    message = "Inventory price record not found"
                });
            }

            // 3. Update inventory comments
            inventory.comments = dto.Comments;

            // 4. Update product image if uploaded
            if (dto.ProductImage != null)
            {
                var allowedTypes = new[]
                {
                "image/jpeg",
                "image/png"
            };

                if (!allowedTypes.Contains(dto.ProductImage.ContentType))
                {
                    return BadRequest(new
                    {
                        message = "Only JPG and PNG images are allowed"
                    });
                }

                if (dto.ProductImage.Length == 0 ||
                    dto.ProductImage.Length > 5 * 1024 * 1024)
                {
                    return BadRequest(new
                    {
                        message = "Image size must be between 1 byte and 5 MB"
                    });
                }

                using var memoryStream = new MemoryStream();

                await dto.ProductImage.CopyToAsync(memoryStream);

                inventory.productImage = memoryStream.ToArray();
            }

            // 5. Update inventory price
            if (dto.SellingPrice.HasValue)
            {
                inventoryPrice.sellingPrice = dto.SellingPrice.Value;
            }

            // 6. Save changes to both tables
            await _context.SaveChangesAsync();

            // 7. Commit transaction
            await transaction.CommitAsync();

            return Ok(new
            {
                message = "Product information updated successfully",
                productId = dto.Id
            });
        }
        catch (Exception ex)
        {
            // 8. Rollback transaction if anything fails
            await transaction.RollbackAsync();

            return StatusCode(500, new
            {
                message = "Error updating product information"
            });
        }
    }
}
