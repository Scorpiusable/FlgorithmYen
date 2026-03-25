import { useState, useCallback } from 'react'
import { ReactFlowProvider, applyNodeChanges, applyEdgeChanges } from 'reactflow';
import 'reactflow/dist/style.css';
import './App.css'
import GraphCanvas from './components/GraphCanvas';
import ControlPanel from './components/ControlPanel';
import { findPaths } from './services/api';
import ResultsTable from './components/ResultsTable';

export const COLORS = {
  defaultNode: '#ffffff',
  startNode: '#4ade80',
  endNode: '#f87171',
  pathNode: '#60a5fa',
  pathEdge: '#3b82f6',
  defaultEdge: '#b0b0b0',
};

export const NODE_STYLE = {
  padding: '10px',
  borderRadius: '50%',
  border: '2px solid #555',
  backgroundColor: '#fff',
  fontSize: '12px',
  fontWeight: 'bold',
  width: 40,
  height: 40,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  userSelect: 'none',
};

// --- НОВАЯ ФУНКЦИЯ ВАЛИДАЦИИ ---
// Проверяет, существует ли УЖЕ какое-либо ребро между двумя вершинами.
// По условию: между двумя вершинами может быть только одно ребро.
const isEdgeConflict = (edges, sourceId, targetId) => {
  return edges.some((e) => {
    // Совпадение по направлению (A->B) ИЛИ в обратном (B->A)
    return (e.source === sourceId && e.target === targetId) || 
           (e.source === targetId && e.target === sourceId);
  });
};

function App() {
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [nextNodeId, setNextNodeId] = useState(1);

  const [selectedEdgeId, setSelectedEdgeId] = useState(null);
  
  const [startNodeId, setStartNodeId] = useState(null);
  const [endNodeId, setEndNodeId] = useState(null);
  const [kValue, setKValue] = useState(3);
  
  const [paths, setPaths] = useState([]);
  const [activePathIndex, setActivePathIndex] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [isResultsMode, setIsResultsMode] = useState(false);
  
  // Обновляем режимы: 'vertex' | 'directed' | 'undirected'
  const [mode, setMode] = useState('vertex');

  const clearResults = useCallback(() => {
    setPaths([]);
    setActivePathIndex(-1);
    setIsResultsMode(false);
  }, []);

  const handleDeleteGraph = useCallback(() => {
    setNodes([]);
    setEdges([]);
    setStartNodeId(null);
    setEndNodeId(null);
    setPaths([]);
    setActivePathIndex(-1);
    setLoading(false);
    setIsResultsMode(false);
    setSelectedEdgeId(null);
    setNextNodeId(1);
  }, []);

  const onNodesChange = useCallback((changes) => {
    const removedNodeIds = changes
      .filter((change) => change.type === 'remove')
      .map((change) => change.id);

    setNodes((nds) => applyNodeChanges(changes, nds));

    if (removedNodeIds.length > 0) {
      // Если удалили стартовую/конечную вершину — очищаем ссылки
      if (removedNodeIds.includes(startNodeId)) {
        setStartNodeId(null);
      }

      if (removedNodeIds.includes(endNodeId)) {
        setEndNodeId(null);
      }

      // Если удаление вершины может менять граф, лучше сбрасывать результаты
      clearResults();

      // Если удаление вершины делает выбранное ребро невалидным,
      // selectedEdgeId потом дочистим в onEdgesChange, когда ReactFlow удалит ребра
    }
  }, [startNodeId, endNodeId, clearResults]);

  const handleCalculate = useCallback(async () => {
  // Валидация (на всякий случай, хотя ControlPanel уже проверяет)
  if (!startNodeId || !endNodeId || kValue <= 0) {
    alert('Пожалуйста, заполните все поля корректно');
    return;
  }

  // Блокируем интерфейс
  setLoading(true);
  setIsResultsMode(false); // Сбрасываем старые результаты

  try {
    // Отправляем запрос на бэкенд
    const result = await findPaths(nodes, edges, startNodeId, endNodeId, kValue);

    // Проверяем, что есть paths в ответе
    if (result && Array.isArray(result.paths)) {
      // Сохраняем пути
      setPaths(result.paths);
      
      // Если пути найдены, автоматически выбираем первый (самый короткий)
      if (result.paths.length > 0) {
        setActivePathIndex(0);
        setIsResultsMode(true);
      } else {
        // Если путей нет
        alert('Пути не найдены. Проверьте граф и параметры.');
        setIsResultsMode(false);
      }
    } else {
      throw new Error('Неверный формат ответа от сервера');
    }
  } catch (error) {
    console.error('Calculation error:', error);
    
    // Показываем понятную ошибку
    if (error.response) {
      // Сервер ответил с ошибкой
      alert(`Ошибка сервера: ${error.response.status} - ${error.response.data?.message || 'Неизвестная ошибка'}`);
    } else if (error.request) {
      // Запрос ушел, но ответа нет
      alert('Нет ответа от сервера. Убедитесь, что бэкенд запущен.');
    } else {
      // Другая ошибка
      alert(`Произошла ошибка: ${error.message}`);
    }
    
    // Сбрасываем режим результатов
    setIsResultsMode(false);
    } finally {
      // В любом случае снимаем блокировку
      setLoading(false);
    }
  }, [nodes, edges, startNodeId, endNodeId, kValue]);

  const onEdgesChange = useCallback((changes) => {
    const removedEdgeIds = changes
      .filter((change) => change.type === 'remove')
      .map((change) => change.id);

    setEdges((eds) => applyEdgeChanges(changes, eds));

    if (removedEdgeIds.length > 0) {
      if (selectedEdgeId && removedEdgeIds.includes(selectedEdgeId)) {
        setSelectedEdgeId(null);
      }

      // Любое удаление ребра меняет граф => результаты путей надо сбросить
      clearResults();
    }
  }, [selectedEdgeId, clearResults]);

const handleAddNode = useCallback((position) => {
  // УБРАЛИ проверку isResultsMode!
  // Вместо этого просто очищаем результаты
  
  const id = `node-${nextNodeId}`;
  const label = `V${nextNodeId}`;
  
  const newNode = {
    id,
    position,
    data: { label },
    style: { ...NODE_STYLE, backgroundColor: COLORS.defaultNode },
  };
  
  setNodes((nds) => [...nds, newNode]);
  setNextNodeId((prev) => prev + 1);
  clearResults(); // ← Автоматически сбрасываем результаты
}, [nextNodeId, clearResults]); // ← Убрали isResultsMode из зависимостей

  // Обновленная функция добавления ребра
  const handleAddEdge = useCallback((source, target, isDirected) => {
  

  if (source === target) {
    alert('Нельзя создать петлю (ребро в саму себя)!');
    return;
  }

  if (isEdgeConflict(edges, source, target)) {
    alert('Ребро между этими вершинами уже существует! (Между двумя вершинами допускается только одно соединение)');
    return;
  }
  
  const id = `e${source}-${target}-${Date.now()}`;
  
  const newEdge = {
    id,
    source,
    target,
    label: '1',
    data: { 
      weight: 1, 
      isDirected
    },
    // === ИЗМЕНЕНИЯ ЗДЕСЬ ===
    // Убираем анимацию для всех ребер (animated: false)
    animated: false,
    style: { 
      stroke: COLORS.defaultEdge, 
      strokeWidth: 2,
      // Убираем пунктир — теперь все ребра сплошные
      strokeDasharray: 'none'
    },
    // Стрелка только для ориентированных
    markerEnd: isDirected ? { type: 'arrowclosed', color: '#b0b0b0', width: 20, height: 20 } : undefined,
  };
  
  setEdges((eds) => [...eds, newEdge]);
  clearResults();
}, [edges, clearResults]);
 
  const handleEdgeWeightChange = useCallback((edgeId, newWeight) => {
    
    setEdges((eds) =>
      eds.map((edge) =>
        edge.id === edgeId
          ? {
              ...edge,
              label: newWeight.toString(),
              data: { ...edge.data, weight: newWeight },
            }
          : edge
      )
    );
    clearResults();
  }, [clearResults]);

  const handleChangeSelectedEdgeWeight = useCallback(() => {
    

    if (!selectedEdgeId) {
      alert('Сначала выберите ребро');
      return;
    }

    const edge = edges.find((e) => e.id === selectedEdgeId);
    if (!edge) {
      alert('Выбранное ребро не найдено');
      return;
    }

    const currentWeight = edge.data?.weight ?? 1;
    const newWeight = window.prompt(
      `Введите вес для ребра (${edge.source} ↔ ${edge.target}):`,
      currentWeight
    );

    if (newWeight === null) return;

    const weight = parseFloat(newWeight);
    if (isNaN(weight) || weight <= 0) {
      alert('Вес должен быть положительным числом!');
      return;
    }

    handleEdgeWeightChange(selectedEdgeId, weight);
  }, [selectedEdgeId, edges, handleEdgeWeightChange]);

  const getStyledElements = useCallback(() => {
    const hasActivePath = activePathIndex !== -1 && !!paths[activePathIndex];
    const currentPathNodeIds = hasActivePath
      ? new Set(paths[activePathIndex].path)
      : new Set();

    const styledNodes = nodes.map(node => {
      if (node.id === startNodeId) {
        return { ...node, style: { ...node.style, backgroundColor: COLORS.startNode, border: '2px solid #166534' } };
      }
      if (node.id === endNodeId) {
        return { ...node, style: { ...node.style, backgroundColor: COLORS.endNode, border: '2px solid #991b1b' } };
      }
      if (hasActivePath && currentPathNodeIds.has(node.id)) {
        return { ...node, style: { ...node.style, backgroundColor: COLORS.pathNode, border: '2px solid #1e40af' } };
      }
      return { ...node, style: { ...node.style, backgroundColor: COLORS.defaultNode, border: '1px solid #ccc' } };
    });

    const styledEdges = edges.map(edge => {
      const isSelected = edge.id === selectedEdgeId;
      const isEdgeInPath = hasActivePath && paths[activePathIndex]?.path?.some((nodeId, index, arr) => {
        if (index === arr.length - 1) return false;
        const nextNodeId = arr[index + 1];
        const isDirected = edge.data?.isDirected ?? true;

        if (isDirected) {
          return edge.source === nodeId && edge.target === nextNodeId;
        } else {
          return (edge.source === nodeId && edge.target === nextNodeId) ||
                (edge.source === nextNodeId && edge.target === nodeId);
        }
      });

      // === ИЗМЕНЕНИЯ ЗДЕСЬ ===
      if (isEdgeInPath) {
        // Если ребро в пути — синий цвет (приоритет над выделением)
        return { 
          ...edge, 
          style: { 
            ...edge.style, 
            stroke: COLORS.pathEdge, 
            strokeWidth: isSelected ? 5 : 4 
          },
          animated: false // Убираем анимацию даже для путей
        };
      }

      // Обычное ребро: если выбрано — черный цвет, иначе — стандартный
      return {
        ...edge,
        style: {
          ...edge.style,
          // === ЧЕРНЫЙ ЦВЕТ ПРИ ВЫДЕЛЕНИИ ===
          stroke: isSelected ? '#000000' : COLORS.defaultEdge,
          strokeWidth: isSelected ? 4 : 2,
        },
        animated: false
      };
    });

    return { nodes: styledNodes, edges: styledEdges };
  }, [nodes, edges, paths, activePathIndex, startNodeId, endNodeId, selectedEdgeId]);

  const { nodes: displayNodes, edges: displayEdges } = getStyledElements();

  return (
    <ReactFlowProvider>
      <div className="app-container">
        <header className="app-header">
          <h1>Yen's Algorithm Visualizer</h1>
          <div className="status-indicator">
            {loading && <span className="loading">Calculating...</span>}
            {!loading && isResultsMode && <span className="results-ready">Results ready</span>}
          </div>
          
          {/* Обновленный переключатель режимов: 3 кнопки */}
          <div className="mode-switcher flex gap-2">
            <button
              className={`px-3 py-1 rounded border transition ${mode === 'vertex' ? 'bg-green-500 text-white border-green-600' : 'bg-gray-100 hover:bg-gray-200 border-gray-300'}`}
              onClick={() => setMode('vertex')}
              disabled={loading}
              title="Режим добавления вершин"
            >
              ✚ Вершина
            </button>
            <button
              className={`px-3 py-1 rounded border transition ${mode === 'undirected' ? 'bg-purple-500 text-white border-purple-600' : 'bg-gray-100 hover:bg-gray-200 border-gray-300'}`}
              onClick={() => setMode('undirected')}
              disabled={loading}
              title="Режим неориентированных ребер"
            >
              🔗 Дуга (↔)
            </button>
            <button
              className={`px-3 py-1 rounded border transition ${mode === 'directed' ? 'bg-blue-500 text-white border-blue-600' : 'bg-gray-100 hover:bg-gray-200 border-gray-300'}`}
              onClick={() => setMode('directed')}
              disabled={loading}
              title="Режим ориентированных ребер"
            >
              ➡ Ребро (→)
            </button>
          </div>
        </header>

        <main className="app-main">
          <GraphCanvas
            nodes={displayNodes}
            edges={displayEdges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onAddNode={handleAddNode}
            onAddEdge={handleAddEdge}
            onEdgeWeightChange={handleEdgeWeightChange}
            onSelectEdge={setSelectedEdgeId}
            onDeleteGraph={handleDeleteGraph}
            onChangeSelectedEdgeWeight={handleChangeSelectedEdgeWeight}
            mode={mode}
            isLocked={loading}
          />
        </main>

        <aside className="app-sidebar">
          <ControlPanel
            nodes={nodes}
            startNodeId={startNodeId}
            endNodeId={endNodeId}
            kValue={kValue}
            onStartNodeChange={setStartNodeId}
            onEndNodeChange={setEndNodeId}
            onKValueChange={setKValue}
            onCalculate={handleCalculate} 
            loading={loading}
            isResultsMode={isResultsMode}
          />
          
          <ResultsTable
              paths={paths}
              activePathIndex={activePathIndex}
              onPathSelect={setActivePathIndex}
              nodes={nodes}
              startNodeId={startNodeId}
              endNodeId={endNodeId}
          />
        </aside>
      </div>
    </ReactFlowProvider>
  )
}

export default App