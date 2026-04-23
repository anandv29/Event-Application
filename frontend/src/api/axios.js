import axios from 'axios';

const api = axios.create({
  // Pull from the .env file
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1',

  // CRITICAL FOR AUTH LATER: Allows Django cookies to cross over to React
  withCredentials: true,

  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
