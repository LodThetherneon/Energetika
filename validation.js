// Used by the static form and the Netlify function.
function requestErrors(fields) {
  const errors = {}
  const get = key => (fields.get(key) || '').trim()
  if (!['certificate','grant','both'].includes(fields.get('service')))
    errors.service = 'Válasszon szolgáltatást'
  if (!get('name')) errors.name = 'Írja be a nevét'
  if (!/^[^\s@,;<>"\\]+@[^\s@,;<>"\\]+\.[^\s@,;<>"\\]+$/.test(get('email')))
    errors.email = 'Adjon meg érvényes email címet'
  const phone = get('phone')
  if (!/^\+?[\d ()/.-]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, '')))
    errors.phone = 'Adjon meg hívható telefonszámot'
  if (!get('telepules')) errors.telepules = 'Adja meg a települést'
  if (!['Társasházi lakás','Családi ház','Egyéb'].includes(fields.get('propertyType')))
    errors.propertyType = 'Válassza ki az ingatlan típusát'
  if (!/^(?:[1-9]\d{0,2}|1000)$/.test(fields.get('propertySize') || ''))
    errors.propertySize = 'Adjon meg 1 és 1000 közötti egész számot'
  const message = (fields.get('message') || '').replace(/\r\n/g, '\n')
  if (message.trim().length < 10) errors.message = 'Írjon legalább 10 karaktert'
  if (message.length > 2000) errors.message = 'Legfeljebb 2000 karaktert írhat'
  if (fields.get('privacy') !== 'accepted')
    errors.privacy = 'A küldéshez fogadja el az adatkezelési tájékoztatót'
  return errors
}
if (typeof module !== 'undefined') module.exports = requestErrors
