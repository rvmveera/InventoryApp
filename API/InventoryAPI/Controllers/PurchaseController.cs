using ClosedXML.Excel;
using InventoryAPI.Data;
using InventoryAPI.Models;
using Microsoft.AspNetCore.Mvc;

namespace InventoryAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PurchaseController : ControllerBase
    {
        private readonly AppDbContext _context;

        public PurchaseController(AppDbContext context)
        {
            _context = context;
        }

        [HttpPost("save")]
        public async Task<IActionResult> SavePurchase([FromBody] PurchaseHeader purchaseHeader)
        {
            if (purchaseHeader == null)
                return BadRequest("Invalid data");

            // Add header and details in one transaction
            _context.PurchaseHeaders.Add(purchaseHeader);
            await _context.SaveChangesAsync();


            var vendorPayment = new VendorPayments
            {
                VendorId = purchaseHeader.VendorId,       // assuming PurchaseHeader has VendorId
                BillAmount = purchaseHeader.totalBillAmount,  // or whichever field represents bill amount
                OutstandingAmount = purchaseHeader.totalBillAmount, // initially equal to bill amount
                PurchaseId = purchaseHeader.Id,           // link to the saved purchase

            };

            _context.VendorPayments.Add(vendorPayment);
            await _context.SaveChangesAsync();
            return Ok(new { purchaseHeader.Id, Message = "Purchase saved successfully" });
        }


        [HttpPost("downloadPurchaseTemplate")]
        public IActionResult DownloadPurchaseTemplate()
        {
            // Step 1: Query DB for vendor-goods mapping
            var vendorGoods = (from vm in _context.Vendors
                               join vgt in _context.VendorGoodsTypes on vm.VendorId equals vgt.vendorId
                               join gst in _context.GoodsTypeGSTs on vgt.goodsTypeId equals gst.Id
                               where vm.activeStatus == 1
                               orderby vm.VendorId, gst.GoodsType
                               select new
                               {
                                   VendorId = vm.VendorId,
                                   VendorName = vm.VendorName,
                                   GoodsTypeId = gst.Id,
                                   GoodsType = gst.GoodsType,
                                   GSTPercent = gst.GSTpercent
                               }).ToList();

            using (var workbook = new XLWorkbook())
            {
                var worksheet = workbook.Worksheets.Add("PurchaseTemplate");

                // Step 2: Headers
                worksheet.Cell(1, 1).Value = "VENDOR ID - VENDOR NAME";
                worksheet.Cell(1, 2).Value = "INVOICE NO";
                worksheet.Cell(1, 3).Value = "EWAY BILL NO";
                worksheet.Cell(1, 4).Value = "INVOICE DATE";
                worksheet.Cell(1, 5).Value = "DELIVERY NOTE";
                worksheet.Cell(1, 6).Value = "TERMS OF PAYMENT";
                worksheet.Cell(1, 7).Value = "SUPPLIER REF";
                worksheet.Cell(1, 8).Value = "OTHER REFERENCE";
                worksheet.Cell(1, 9).Value = "CONSIGNEE";
                worksheet.Cell(1, 10).Value = "BUYER ORDER NO";
                worksheet.Cell(1, 11).Value = "BUYER ORDER DATE";
                worksheet.Cell(1, 12).Value = "DESPATCH DOC NO";
                worksheet.Cell(1, 13).Value = "DELIVERY NOTE DATE";
                worksheet.Cell(1, 14).Value = "DESTINATION";
                worksheet.Cell(1, 15).Value = "BUYER NAME";
                worksheet.Cell(1, 16).Value = "BUYER ADDRESS";
                worksheet.Cell(1, 17).Value = "BUYER GST";
                worksheet.Cell(1, 18).Value = "BUYER STATE";
                worksheet.Cell(1, 19).Value = "BUYER CODE";
                worksheet.Cell(1, 20).Value = "BUYER PLACE OF SUPPLY";
                worksheet.Cell(1, 21).Value = "BUYER CONTACT NAME";
                worksheet.Cell(1, 22).Value = "BUYER EMAIL";
                worksheet.Cell(1, 23).Value = "BUYER MOBILE NO";
                worksheet.Cell(1, 24).Value = "BILL OF LADING NO";
                worksheet.Cell(1, 25).Value = "VEHICLE NO";
                worksheet.Cell(1, 26).Value = "TERMS OF DELIVERY";
                worksheet.Cell(1, 27).Value = "GOODS TYPE";
                worksheet.Cell(1, 28).Value = "DESCRIPTION";
                worksheet.Cell(1, 29).Value = "HSN SAC";
                worksheet.Cell(1, 30).Value = "QUANTITY";
                worksheet.Cell(1, 31).Value = "RATE";
                worksheet.Cell(1, 32).Value = "UOM";
                worksheet.Cell(1, 33).Value = "DISCOUNT (%)";
                worksheet.Cell(1, 34).Value = "AMOUNT";
                worksheet.Cell(1, 35).Value = "GST";
                worksheet.Cell(1, 36).Value = "TOTAL";

                worksheet.Row(1).Style.Font.Bold = true;
                worksheet.Row(1).Style.Fill.BackgroundColor = XLColor.LightGray;

                // Step 3: Hidden sheet for vendor-goods mapping
                var hiddenSheet = workbook.Worksheets.Add("VendorGoods");

                var grouped = vendorGoods.GroupBy(v => new { v.VendorId, v.VendorName }).ToList();

                // Vendor list in col A
                for (int i = 0; i < grouped.Count; i++)
                {
                    string displayName = $"{grouped[i].Key.VendorId} - {grouped[i].Key.VendorName}";
                    hiddenSheet.Cell(i + 1, 1).Value = displayName;
                }

                var vendorRange = hiddenSheet.Range(1, 1, grouped.Count, 1);
                workbook.NamedRanges.Add("VendorList", vendorRange);

                // Goods lists per vendor (two ranges)
                int row = 1;
                foreach (var group in grouped)
                {
                    string vendorKey = $"Vendor{group.Key.VendorId}";

                    int startRow = row;
                    foreach (var g in group)
                    {
                        hiddenSheet.Cell(row, 2).Value = $"{g.GoodsTypeId} - {g.GoodsType}";
                        hiddenSheet.Cell(row, 3).Value = g.GSTPercent;
                        row++;
                    }

                    var goodsOnlyRange = hiddenSheet.Range(startRow, 2, row - 1, 2);
                    workbook.NamedRanges.Add($"{vendorKey}_Goods", goodsOnlyRange);

                    var goodsLookupRange = hiddenSheet.Range(startRow, 2, row - 1, 3);
                    workbook.NamedRanges.Add($"{vendorKey}_Lookup", goodsLookupRange);
                }

                hiddenSheet.Visibility = XLWorksheetVisibility.VeryHidden;

                // Step 4: Vendor dropdown in col A
                var vendorValidationRange = worksheet.Range("A2:A100");
                var dvVendor = vendorValidationRange.CreateDataValidation();
                dvVendor.List("VendorList");

                // Step 5: Goods dropdown in col 27 (AA)
                var goodsValidationRange = worksheet.Range("AA2:AA100");
                var dvGoods = goodsValidationRange.CreateDataValidation();
                dvGoods.List("INDIRECT(\"Vendor\" & LEFT($A2,FIND(\" \",$A2)-1) & \"_Goods\")");

                // Step 6: GST auto-fill in col AI (35)
                for (int r = 2; r <= 100; r++)
                {
                    /*worksheet.Cell(r, 35).FormulaA1 =
                        $"IFERROR(VLOOKUP($AA{r}, INDIRECT(\"Vendor\" & LEFT($A{r},FIND(\" \",$A{r})-1) & \"_Lookup\"), 2, FALSE), \"\")";
                    */

                    var gstCell = worksheet.Cell(r, 35); // Column AI (35th column)

                    gstCell.FormulaA1 =
                        $"IFERROR(VLOOKUP($AA{r}, INDIRECT(\"Vendor\" & LEFT($A{r},FIND(\" \",$A{r})-1) & \"_Lookup\"), 2, FALSE), \"\")";

                    // Format to 2 decimal places
                    gstCell.Style.NumberFormat.Format = "0.00";

                    // Step 7: Amount calculation in col AH (34)
                    worksheet.Cell(r, 34).FormulaA1 =
                        $"IFERROR(($AD{r}*$AE{r})*(1-$AG{r}/100),\"\")";

                    // Step 8: Total calculation in col AJ (36)
                    worksheet.Cell(r, 36).FormulaA1 =
                        $"IFERROR($AH{r} + ($AH{r}*$AI{r}/100),\"\")";
                }

                using (var stream = new MemoryStream())
                {
                    workbook.SaveAs(stream);
                    var content = stream.ToArray();
                    return File(content,
                                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                                "PurchaseTemplate.xlsx");
                }
            }
        }

        [HttpPost("uploadPurchases")]
        public async Task<IActionResult> SavePurchasesUpload(IFormFile file)
        {
            if (file == null || file.Length == 0)
                return BadRequest("No file uploaded");

            using var transaction = await _context.Database.BeginTransactionAsync();

            try
            {
                var purchaseHeaders = new List<PurchaseHeader>();

                using (var stream = new MemoryStream())
                {
                    await file.CopyToAsync(stream);
                    using (var workbook = new XLWorkbook(stream))
                    {
                        var worksheet = workbook.Worksheet("PurchaseTemplate");
                        var rows = worksheet.RangeUsed().RowsUsed().Skip(1); // skip header row

                        // Group rows by VendorId + InvoiceNo (adjust grouping keys if needed)
                        var groupedRows = rows.GroupBy(r =>
                        {
                            var vendorCell = r.Cell(1).GetString().Trim();
                            if (string.IsNullOrWhiteSpace(vendorCell))
                            {
                                return new { VendorId = 0, InvoiceNo = string.Empty };
                            }

                            int vendorId = int.TryParse(vendorCell.Split('-')[0].Trim(), out var vId) ? vId : 0;
                            return new { VendorId = vendorId, InvoiceNo = r.Cell(2).GetString() };
                        });

                        foreach (var group in groupedRows)
                        {
                            // If vendor cell is empty, stop processing further groups
                            if (group.Key.VendorId == 0 || string.IsNullOrWhiteSpace(group.Key.InvoiceNo))
                                break;

                            var firstRow = group.First();

                            var purchaseHeader = new PurchaseHeader
                            {
                                VendorId = group.Key.VendorId,
                                InvoiceNo = group.Key.InvoiceNo,
                                EwayBillNo = firstRow.Cell(3).GetString(),
                                InvoiceDate = firstRow.Cell(4).GetDateTime(),
                                DeliveryNote = firstRow.Cell(5).GetString(),
                                TermsOfPayment = firstRow.Cell(6).GetString(),
                                SupplierRef = firstRow.Cell(7).GetString(),
                                OtherReference = firstRow.Cell(8).GetString(),
                                ConsigneeId = int.TryParse(firstRow.Cell(9).GetString(), out var cId) ? cId : 0,
                                BuyerOrderNo = firstRow.Cell(10).GetString(),
                                BuyerOrderDate = firstRow.Cell(11).GetDateTime(),
                                DespatchDocNo = firstRow.Cell(12).GetString(),
                                DeliveryNoteDate = firstRow.Cell(13).GetDateTime(),
                                Destination = firstRow.Cell(14).GetString(),
                                BuyerName = firstRow.Cell(15).GetString(),
                                BuyerAddress = firstRow.Cell(16).GetString(),
                                BuyerGST = firstRow.Cell(17).GetString(),
                                BuyerState = firstRow.Cell(18).GetString(),
                                BuyerCode = firstRow.Cell(19).GetString(),
                                BuyerPlaceofsupply = firstRow.Cell(20).GetString(),
                                BuyerContactName = firstRow.Cell(21).GetString(),
                                BuyerEmail = firstRow.Cell(22).GetString(),
                                BuyerMobileNo = firstRow.Cell(23).GetString(),
                                BillOfLadingNo = firstRow.Cell(24).GetString(),
                                VehicleNo = firstRow.Cell(25).GetString(),
                                TermsOfDelivery = firstRow.Cell(26).GetString(),
                                PurchaseDetails = new List<PurchaseDetail>()
                            };

                            decimal totalBillAmount = 0;

                            // Add all details for this header
                            foreach (var row in group)
                            {
                                var goodsCell = row.Cell(27).GetString();
                                int goodsTypeId = int.TryParse(goodsCell.Split('-')[0].Trim(), out var gId) ? gId : 0;

                                var detail = new PurchaseDetail
                                {
                                    goodsTypeId = goodsTypeId,
                                    Goods_ServiceDesc = row.Cell(28).GetString(),
                                    HsnSac = row.Cell(29).GetString(),
                                    Quantity = row.Cell(30).GetValue<int>(),
                                    Rate = row.Cell(31).GetValue<decimal>(),
                                    UomPer = row.Cell(32).GetString(),
                                    DiscountPercent = row.Cell(33).GetValue<decimal>(),
                                    Amount = row.Cell(34).GetValue<decimal>(),
                                    Gst = row.Cell(35).GetValue<decimal>(),
                                    Total = row.Cell(36).GetValue<decimal>(),
                                    PurchaseHeaderId = purchaseHeader.Id
                                };

                                purchaseHeader.PurchaseDetails.Add(detail);
                                totalBillAmount += detail.Total; // accumulate row totals
                            }

                            // Assign grand total to header
                            purchaseHeader.totalBillAmount = totalBillAmount;
                            purchaseHeaders.Add(purchaseHeader);
                        }
                    }
                }

                // Save all headers and details
                _context.PurchaseHeaders.AddRange(purchaseHeaders);
                await _context.SaveChangesAsync();

                // Save vendor payments for each header
                var vendorPayments = purchaseHeaders.Select(ph => new VendorPayments
                {
                    VendorId = ph.VendorId,
                    BillAmount = ph.totalBillAmount,
                    OutstandingAmount = ph.totalBillAmount,
                    PurchaseId = ph.Id
                }).ToList();

                _context.VendorPayments.AddRange(vendorPayments);
                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                return Ok(new { Count = purchaseHeaders.Count, Message = "Purchases uploaded successfully" });
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                return StatusCode(500, $"Error saving purchases: {ex.Message}");
            }
        }

        [HttpGet("GetConsigneeDetails")]
        public async Task<IActionResult> GetConsigneeDetails()
        {
            try
            {
                var consignee = _context.ConsigneeDetails
                    .Select(x => new
                    {
                        x.Id,
                        x.ConsigneeName,
                        x.Addr1,
                        x.Addr2,
                        x.Addr3,
                        x.GSTIN,
                        x.Email,
                        x.State,
                        x.Code,
                        x.PlaceOfSupply,
                        x.ContactName,
                        x.MobileNo
                    })
                    .FirstOrDefault();

                return Ok(consignee);
            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }

    }
}



/*
{
  "id": 0,
  "vendorId": 1,
  "consigneeId": 1,
  "buyerName": "buyer1",
  "buyerAddress": "Buyer Addr1",
  "buyerGST": "GST234",
  "buyerEmail": "test@test.com",
  "buyerState": "Tamil Nadu",
  "buyerCode": "33",
  "buyerPlaceofsupply": "Chennai",
  "buyerContactName": "Contact1",
  "buyerMobileNo": "1234567890",
  "invoiceNo": "INV001",
  "ewayBillNo": "EWAY001",
  "invoiceDate": "2026-03-08T15:27:30.412Z",
  "deliveryNote": "string",
  "termsOfPayment": "string",
  "supplierRef": "string",
  "otherReference": "string",
  "buyerOrderNo": "string",
  "buyerOrderDate": "2026-03-08T15:27:30.412Z",
  "despatchDocNo": "string",
  "deliveryNoteDate": "2026-03-08T15:27:30.412Z",
  "despatchedThrough": "string",
  "destination": "string",
  "billOfLadingNo": "string",
  "vehicleNo": "string",
  "termsOfDelivery": "string",
  "purchaseDetails": [
    {
      "id": 0,
      "purchaseHeaderId": 0,
      "goods_ServiceDesc": "Bed",
      "hsnSac": "HSN001",
      "quantity": 10,
      "rate": 100,
      "uomPer": "pc",
      "discountPercent": 0,
      "amount": 20000,
      "gst": 5,
      "total": 20000
    }
  ]
}
*/