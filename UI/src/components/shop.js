export const SHOP = {
  name: 'Veera Enterprises',
  tagline: 'Furniture & Home Store',
  place: 'Malliyakarai, Attur, Salem',
  address: '02/02M, STV Kumaran Complex, Thammampatti Main Road, Malliyakarai, Attur, Salem - 636 107',
  phoneDisplay: '97510 07779',
  whatsapp: '919751007779',
  instagram: '@veera_4_u',
  instagramUrl: 'https://www.instagram.com/veera_4_u/',
  hours: 'Mon - Sun: 9:00 AM - 9:00 PM'
};
export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
export function whatsappLink(text) {
  return `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(text)}`;
}
export function enquiryText(items, name = '') {
  const lines = items.map((i, idx) =>
    `${idx + 1}. ${i.name} x ${i.qty} - ${inr(i.price * i.qty)}`);
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  return `Vanakkam Veera Enterprises! Enaku indha items venum:\n${lines.join('\n')}\nTotal: ${inr(total)}\n${name ? `Peru: ${name}\n` : ''}Vivaram solunga.`;
}
