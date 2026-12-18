import axios from "axios";

const api=axios.create({
    baseURL:import.meta.env.VITE_server_url,
    withCredentials:true
})
export default api

