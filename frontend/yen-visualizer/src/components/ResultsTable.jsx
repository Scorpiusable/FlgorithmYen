import React from 'react';
import { COLORS } from '../App';

function ResultsTable({ 
  paths, 
  activePathIndex, 
  onPathSelect, 
  nodes,
  startNodeId,
  endNodeId 
}) {
  // Функция для получения метки вершины по ID
  const getNodeLabel = (nodeId) => {
    const node = nodes.find(n => n.id === nodeId);
    return node?.data?.label || nodeId;
  };

  // Если путей нет, ничего не показываем
  if (!paths || paths.length === 0) {
    return null;
  }

  return (
    <div className="results-table-container">
      <h3 className="results-title">
        📊 Найденные пути ({paths.length})
      </h3>
      
      <div className="results-table-wrapper">
        <table className="results-table">
          <thead>
            <tr>
              <th className="table-header">#</th>
              <th className="table-header">Путь</th>
              <th className="table-header">Вес</th>
            </tr>
          </thead>
          <tbody>
            {paths.map((pathData, index) => {
              const isActive = index === activePathIndex;
              const pathNodes = pathData.path || [];
              const pathLabels = pathNodes.map(getNodeLabel);
              
              return (
                <tr
                  key={index}
                  className={`result-row ${isActive ? 'active' : ''}`}
                  onClick={() => onPathSelect(index)}
                  style={{ cursor: 'pointer' }}
                >
                  <td className="table-cell path-number">
                    {index + 1}
                    {isActive && <span className="active-indicator">●</span>}
                  </td>
                  <td className="table-cell path-nodes">
                    <div className="path-sequence">
                      {pathLabels.map((label, idx) => {
                        const nodeId = pathNodes[idx];
                        let nodeClass = 'path-node-label';
                        
                        // Определяем тип вершины
                        if (nodeId === startNodeId) {
                          nodeClass += ' start-node';
                        } else if (nodeId === endNodeId) {
                          nodeClass += ' end-node';
                        }
                        
                        return (
                          <React.Fragment key={idx}>
                            <span className={nodeClass} title={nodeId}>
                              {label}
                            </span>
                            {idx < pathLabels.length - 1 && (
                              <span className="path-arrow">→</span>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </td>
                  <td className="table-cell path-cost">
                    <span className="cost-badge">
                      {pathData.totalCost?.toFixed(2) || '0'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      
      <div className="results-hint">
        💡 Кликните на путь, чтобы подсветить его на графе
      </div>
    </div>
  );
}

// === ВАЖНО: Эта строка должна быть в конце файла ===
export default ResultsTable;