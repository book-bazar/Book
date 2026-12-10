const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || (
  import.meta.env.DEV
    ? 'http://localhost:5004/api'
    : 'https://bookbazar-api-1.onrender.com/api'
)

export { API_BASE_URL }
export default API_BASE_URL
