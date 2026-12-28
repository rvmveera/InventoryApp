using InventoryAPI.Data;
using InventoryAPI.Models;
using InventoryAPI.Models.DTOs;
using InventoryAPI.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;


namespace InventoryAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class UsersController : ControllerBase
    {
        private readonly AppDbContext _db;
        private readonly IAadhaarCrypto _crypto;
        private readonly PasswordHasher<User> _hasher;
        private readonly IWebHostEnvironment _env;

        public UsersController(AppDbContext db, IAadhaarCrypto crypto, PasswordHasher<User> hasher, IWebHostEnvironment env)
        {
            _db = db; _crypto = crypto; _hasher = hasher; _env = env;
        }

        //public async Task<IActionResult> Register([FromBody] RegisterUserDto dto, IFormFile? resume)
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromForm] RegisterUserDto dto)
        {

            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            if (dto.Password != dto.ConfirmPassword) return BadRequest("Passwords do not match.");


            var user = new User
            {
                FirstName = dto.FirstName,
                LastName = dto.LastName,
                EmailId = dto.EmailId,
                PhoneNumber = dto.PhoneNumber,
                Username = dto.Username,
                Address1 = dto.Address1,
                Address2 = dto.Address2,
                Address3 = dto.Address3,
                UserTypeId = dto.UserTypeId,
                DateOfBirth = dto.DateOfBirth,
                Gender = dto.Gender,
                GST = dto.GST
            };

            user.PasswordHash = _hasher.HashPassword(user, dto.Password);

            if (!string.IsNullOrWhiteSpace(dto.Aadhaar))
                user.AadhaarEncrypted = _crypto.Encrypt(dto.Aadhaar);



            if (dto.Resume != null && dto.Resume.Length > 0)
            {
                using var memoryStream = new MemoryStream();
                await dto.Resume.CopyToAsync(memoryStream);
                user.Resume = memoryStream.ToArray();
            }

            _db.Users.Add(user);
            await _db.SaveChangesAsync();

            return CreatedAtAction(nameof(GetById), new { id = user.Id }, new { user.Id, user.Username, user.EmailId });
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var user = await _db.Users.FirstOrDefaultAsync(x => x.Id == id);

            if (user == null)
                return NotFound(new { message = $"User with id {id} not found." });

            // Mask Aadhaar if present
            string? maskedAadhaar = null;
            if (!string.IsNullOrEmpty(user.AadhaarEncrypted))
            {
                try
                {
                    var aadhaar = _crypto.Decrypt(user.AadhaarEncrypted);
                    maskedAadhaar = $"XXXXXXXX{aadhaar[^4..]}"; // show only last 4 digits
                }
                catch
                {
                    maskedAadhaar = "Invalid Aadhaar data";
                }
            }

            // Return safe DTO (exclude password hash)
            var response = new
            {
                user.Id,
                user.FirstName,
                user.LastName,
                user.EmailId,
                user.PhoneNumber,
                user.Username,
                user.Address1,
                user.Address2,
                user.Address3,
                user.UserTypeId,
                user.DateOfBirth,
                user.Gender,
                //user.ResumePath,
                user.GST,
                AadhaarMasked = maskedAadhaar,

            };

            return Ok(response);
        }


        [HttpPost("SaveWAEnquiry")]
        public async Task<IActionResult> SaveWAEnquiry(
    [FromBody] WAEnquiryRequestDto request)
        {
            // Validate request
            if (request == null ||
                string.IsNullOrWhiteSpace(request.Name) ||
                string.IsNullOrWhiteSpace(request.Phone) ||
                request.Items == null ||
                !request.Items.Any())
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Invalid enquiry details."
                });
            }

            if (request.Items.Any(x =>
                x.InventoryId <= 0 ||
                x.Count <= 0 ||
                x.Price < 0))
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Invalid product details."
                });
            }

            await using var transaction =
                await _db.Database.BeginTransactionAsync();

            try
            {
                DateTime createdDate = DateTime.Now;

                // Calculate total amount
                decimal totalAmount = request.Items.Sum(x =>
                     x.Price);

                // Step 1: Save enquiry header
                var header = new tblWAEnquiryHeader
                {
                    name = request.Name.Trim(),
                    phone = request.Phone.Trim(),
                    totalAmount = totalAmount,
                    status = "A",
                    createdDate = createdDate
                };

                _db.tblWAEnquiryHeader.Add(header);

                await _db.SaveChangesAsync();

                // Get generated enquiry ID
                int enquiryId = header.id;

                // Step 2: Save enquiry details
                var details = request.Items.Select(item =>
                    new tblWAEnquiryDetails
                    {
                        enquiryId = enquiryId,
                        inventoryId = item.InventoryId,
                        count = item.Count,
                        price = item.Price,
                        createdDate = createdDate
                    }
                ).ToList();

                _db.tblWAEnquiryDetails.AddRange(details);

                await _db.SaveChangesAsync();

                // Step 3: Commit transaction
                await transaction.CommitAsync();

                return Ok(new
                {
                    success = true,
                    message = "WhatsApp enquiry saved successfully.",
                    enquiryId = enquiryId,
                    totalAmount = totalAmount
                });
            }
            catch (Exception)
            {
                await transaction.RollbackAsync();

                return StatusCode(500, new
                {
                    success = false,
                    message = "Unable to save WhatsApp enquiry."
                });
            }
        }

    }
}
