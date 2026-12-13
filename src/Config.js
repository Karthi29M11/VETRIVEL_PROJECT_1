// export const API_URL = 'https://localhost:7123/api'
export const API_URL = import.meta.env.DEV
  ? 'https://localhost:7123/api'                      // Visual Studio (development)
  : `http://${window.location.hostname}:5000/api`     // IIS (hosted)

export const SHOP = {
  name: 'Vetrivel Silks',
  address: 'No.495, MGR Nagar, Thenkalani, Hasanamapetta, Tamil Nadu',
  gstin: '33AAECS1234A1Z5',
  phone: '9600565668',
}