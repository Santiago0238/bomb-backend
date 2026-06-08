// js/services/usuarioService.js
import { API } from '../config/api.js';

export const UsuarioService = {
    async listar() {
        return await API.get('/usuarios');
    },

    async buscarPorId(id) {
        return await API.get(`/usuarios/${id}`);
    },

    async guardar(usuarioData) {
        return await API.post('/usuarios', usuarioData);
    }
};