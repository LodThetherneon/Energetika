function escapeHtml(value) {
  return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    .replaceAll('"','&quot;').replaceAll("'",'&#39;')
}

export function renderMail({service = "certificate",serviceName = "Energetikai tanúsítvány",name,email,phone,telepules,propertyType,propertySize,message}) {
  const size = Number(propertySize)
  let price = service === 'certificate' ? '' : 'Egyeztetés alapján'
  if (service === 'certificate' && size && propertyType) {
    price = 'Egyedi ajánlat'
    if (propertyType === 'Családi ház' && size < 150) price = '30 000 Ft'
    if (propertyType === 'Társasházi lakás' && size <= 140) price = size < 80 ? '25 000 Ft' : '27 000 Ft'
  }
  const lines = [
    ['Email',email],['Telefon',phone],['Település',telepules],
    ['Ingatlan',propertyType],['Alapterület',propertySize && propertySize + ' m²'],['Várható díj',price]
  ].filter(([,v])=>v)
  const rows = lines.map(([label,value]) => {
    let content = escapeHtml(value)
    if (label === 'Email') content = '<a style="color:#076555" href="mailto:' + encodeURIComponent(email).replace('%40','@') + '">' + content + '</a>'
    if (label === 'Telefon' && /^\+?[\d ()/-]+$/.test(phone))
      content = '<a style="color:#076555" href="tel:' + phone.replace(/[^+\d]/g,'') + '">' + content + '</a>'
    return `<tr><td style="padding:13px 8px 13px 0;border-bottom:1px solid #dfe9e6;color:#536861;width:34%;vertical-align:top">${label}</td>
    <td style="padding:13px 0;border-bottom:1px solid #dfe9e6;font-weight:bold;overflow-wrap:anywhere;word-break:break-word">${content}</td></tr>`
  }).join('')
  return `<!doctype html><html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
  <body style="margin:0;background:#edf4f1;color:#142e27;font:16px/1.5 Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:22px 10px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:20px;text-align:left">
  <tr><td bgcolor="#0e5148" style="padding:24px;color:white;border-radius:20px 20px 0 0">
  <div style="font-size:13px;color:#c6eee1">${escapeHtml(serviceName)} / Kiss Péter István</div>
  <h1 style="font-size:27px;margin:6px 0 0">Új ajánlatkérés</h1></td></tr>
  <tr><td style="padding:24px;word-break:break-word">
  <h2 style="margin:0 0 10px;font-size:23px">${escapeHtml(name)}</h2>
  <table width="100%" cellspacing="0" cellpadding="0" style="font:15px/1.4 Arial,sans-serif;table-layout:fixed">${rows}</table>
  ${message ? '<div style="background:#eff6f3;padding:16px;margin-top:22px;border-radius:12px"><strong>Üzenet</strong><br>' + escapeHtml(message).replace(/\r?\n/g,'<br>') + '</div>' : ''}
  <p style="color:#536861;font-size:14px;margin:22px 0 0">A Válasz gombbal közvetlenül az érdeklődőnek írhatsz</p>
  </td></tr></table></td></tr></table></body></html>`
}
