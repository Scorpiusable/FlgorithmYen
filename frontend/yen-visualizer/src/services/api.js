import axios from 'axios';

// Базовый URL API (настрой под свой бэкенд)
const API_BASE_URL = 'http://localhost:5127/api'; // Или другой порт

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Отправить граф для расчета алгоритма Йена
 * @param {Array} nodes - Массив вершин React Flow
 * @param {Array} edges - Массив ребер React Flow
 * @param {string} startNodeId - ID стартовой вершины
 * @param {string} endNodeId - ID конечной вершины
 * @param {number} k - Количество путей
 * @returns {Promise} - Ответ от сервера
 */
export const findPaths = async (nodes, edges, startNodeId, endNodeId, k) => {
  try {
    // Преобразуем данные из формата React Flow в формат API
    const payload = {
      nodes: nodes.map((node) => node.id),
      edges: edges.map((edge) => ({
        source: edge.source,
        target: edge.target,
        weight: edge.data?.weight ?? 1,
        isDirected: edge.data?.isDirected ?? true,
      })),
      startNodeId,
      endNodeId,
      k,
    };

    const response = await api.post('/Graph/find-paths', payload);
    return response.data;
  } catch (error) {
    console.error('Error calculating paths:', error);
    throw error;
  }
};

export default api;