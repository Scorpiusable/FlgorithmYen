import React, { useCallback, useState } from 'react';
import ReactFlow, {
  Controls,
  Background,
  Panel,
  useReactFlow,
} from 'reactflow';
import { COLORS, NODE_STYLE } from '../App';

function FlowContent({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onAddNode,
  onAddEdge,
  onSelectEdge,
  onDeleteGraph,
  onChangeSelectedEdgeWeight,
  mode, // Теперь может быть: 'vertex', 'directed', 'undirected'
  isLocked,
}) {
  const [tempSource, setTempSource] = useState(null);
  const { screenToFlowPosition } = useReactFlow();

  const onPaneClick = useCallback(
    (event, paneEvent) => {
        

        onSelectEdge(null);

        if (mode !== 'vertex') return;
      
      let clientX, clientY;
      if (paneEvent?.clientX !== undefined) {
        clientX = paneEvent.clientX;
        clientY = paneEvent.clientY;
      } else if (event?.clientX !== undefined) {
        clientX = event.clientX;
        clientY = event.clientY;
      } else {
        return;
      }
      
      const position = screenToFlowPosition({ x: clientX, y: clientY });
      if (position?.x !== undefined && position?.y !== undefined) {
        onAddNode(position);
      }
    },
    [mode, isLocked, onAddNode, screenToFlowPosition]
  );

  const onNodeClick = useCallback(
    (event, node) => {
      

      onSelectEdge(null);

      // Режимы работы с ребрами
      if (mode === 'directed' || mode === 'undirected') {
        // Если кликнули на ту же вершину, сбрасываем выбор
        if (tempSource === node.id) {
          setTempSource(null);
          return;
        }

        // Если первая вершина еще не выбрана — выбираем её
        if (tempSource === null) {
          setTempSource(node.id);
          return;
        }

        // Если выбраны две разные вершины — создаем ребро
        // Флаг isDirected берем из текущего режима
        const isDirected = (mode === 'directed');
        
        // Вызываем функцию из App, которая теперь сама проверит конфликты
        onAddEdge(tempSource, node.id, isDirected);
        
        // Сбрасываем выбор после создания
        setTempSource(null);
      }
    },
    [mode, tempSource, isLocked, onAddEdge]
  );

    const onEdgeClick = useCallback(
    (event, edge) => {
        
        onSelectEdge(edge.id);
        setTempSource(null);
    },
    [isLocked, onSelectEdge]
    );

  // Текст подсказки в зависимости от режима
  const getModeHint = () => {
    switch(mode) {
      case 'vertex': return '• Клик по пустому месту = новая вершина';
      case 'directed': return '• Клик 1: старт → Клик 2: финиш (стрелка)';
      case 'undirected': return '• Клик 1: вершина А → Клик 2: вершина Б (линия)';
      default: return '';
    }
  };

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onPaneClick={onPaneClick}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        nodesConnectable={!isLocked} // Отключаем стандартное соединение, используем свое
        elementsSelectable={!isLocked}
        fitView
      >
        <Controls showInteractive={false} />
        <Background variant="dots" gap={12} size={1} />
        
        <Panel position="top-left" className="bg-white p-3 rounded shadow border border-gray-200 text-sm max-w-xs">
          <div className="font-bold mb-2 text-gray-700">
            Режим: <span className={mode === 'vertex' ? 'text-green-600' : mode === 'directed' ? 'text-blue-600' : 'text-purple-600'}>
              {mode === 'vertex' ? '✚ Вершина' : mode === 'directed' ? '➡ Ориентир.' : '🔗 Неориентир.'}
            </span>
          </div>
          <div className="text-gray-600">{getModeHint()}</div>
          <div className="mt-3 flex gap-2">
            <button
                onClick={onChangeSelectedEdgeWeight}
                disabled={isLocked}
                className="px-3 py-1 rounded border bg-orange-500 text-white border-orange-600 disabled:opacity-50"
                title="Изменить вес выбранного ребра"
            >
                Вес
            </button>

            <button
                onClick={onDeleteGraph}
                disabled={isLocked}
                className="px-3 py-1 rounded border bg-red-500 text-white border-red-600 disabled:opacity-50"
                title="Удалить весь граф"
            >
                Удалить граф
            </button>
            </div>
          
          {mode !== 'vertex' && tempSource && (
            <div className="mt-2 p-2 bg-blue-50 text-blue-700 rounded border border-blue-200">
              ✓ Выбрана вершина: <b>{tempSource}</b>. Выберите вторую.
            </div>
          )}
        </Panel>

        {isLocked && (
          <Panel position="top-right" className="bg-yellow-100 p-2 rounded shadow text-sm text-yellow-800 border border-yellow-200">
            🔒 Редактирование заблокировано
          </Panel>
        )}
      </ReactFlow>
    </div>
  );
}

const GraphCanvas = (props) => <FlowContent {...props} />;

export default GraphCanvas;