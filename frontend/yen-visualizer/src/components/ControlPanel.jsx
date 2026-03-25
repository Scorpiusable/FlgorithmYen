import React from 'react';

function ControlPanel({
  nodes,
  startNodeId,
  endNodeId,
  kValue,
  onStartNodeChange,
  onEndNodeChange,
  onKValueChange,
  onCalculate,
  loading,
  isResultsMode,
}) {
  // Получаем список вершин для выпадающих списков
  const nodeOptions = nodes.map((node) => ({
    value: node.id,
    label: node.data?.label || node.id,
  }));

  // Валидация: можно ли запустить алгоритм
  const canCalculate = 
    nodes.length > 0 &&
    startNodeId !== null &&
    endNodeId !== null &&
    startNodeId !== endNodeId &&
    kValue > 0 &&
    !loading;

  const handleKChange = (e) => {
    const value = parseInt(e.target.value, 10);
    // Разрешаем только числа > 0
    if (isNaN(value) || value <= 0) {
      onKValueChange(1); // Минимальное значение 1
    } else {
      onKValueChange(value);
    }
  };

  return (
    <div className="control-panel">
      <h3 className="control-panel-title"> Настройки алгоритма Йена</h3>
      
      <div className="control-row">
        <div className="control-group">
          <label htmlFor="startNode" className="control-label">
            🟢 Начальная вершина:
          </label>
          <select
            id="startNode"
            value={startNodeId || ''}
            onChange={(e) => onStartNodeChange(e.target.value || null)}
            className="control-select"
            disabled={loading}
          >
            <option value="">Выберите вершину</option>
            {nodeOptions.map((option) => (
              <option 
                key={option.value} 
                value={option.value}
                disabled={option.value === endNodeId} // Нельзя выбрать ту же, что и конец
              >
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <label htmlFor="endNode" className="control-label">
            🔴 Конечная вершина:
          </label>
          <select
            id="endNode"
            value={endNodeId || ''}
            onChange={(e) => onEndNodeChange(e.target.value || null)}
            className="control-select"
            disabled={loading}
          >
            <option value="">Выберите вершину</option>
            {nodeOptions.map((option) => (
              <option 
                key={option.value} 
                value={option.value}
                disabled={option.value === startNodeId} // Нельзя выбрать ту же, что и начало
              >
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <label htmlFor="kValue" className="control-label">
            🔢 Количество путей (K):
          </label>
          <input
            id="kValue"
            type="number"
            min="1"
            value={kValue}
            onChange={handleKChange}
            className="control-input"
            disabled={loading}
          />
        </div>
      </div>

      <div className="control-actions">
        <button
          onClick={onCalculate}
          disabled={!canCalculate}
          className={`calculate-button ${!canCalculate ? 'disabled' : ''}`}
        >
          {loading ? '⏳ Расчет...' : '🚀 Найти пути'}
        </button>
      </div>

      {!canCalculate && !loading && (
        <div className="validation-message">
          {!nodes.length && '⚠️ Добавьте вершины в граф'}
          {nodes.length && !startNodeId && '⚠️ Выберите начальную вершину'}
          {nodes.length && !endNodeId && '⚠️ Выберите конечную вершину'}
          {startNodeId && endNodeId && startNodeId === endNodeId && '⚠️ Начальная и конечная вершины должны быть разными'}
          {kValue <= 0 && '⚠️ K должно быть больше 0'}
        </div>
      )}
    </div>
  );
}

export default ControlPanel;