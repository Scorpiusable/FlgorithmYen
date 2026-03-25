
/// <summary>
/// Представление ребра графа
/// </summary>
/// <param name="Target">ID целевой вершины</param>
/// <param name="Weight">Вес ребра</param>
public record Edge(string Target, double Weight);

/// <summary>
/// Граф на основе списка смежности для алгоритма Йена
/// </summary>
public class Graph
{
    // Список смежности: вершина -> список рёбер (сосед + вес)
    private readonly Dictionary<string, List<Edge>> _adjacencyList;

    // Конструктор по умолчанию
    public Graph()
    {
        _adjacencyList = new Dictionary<string, List<Edge>>();
    }

    /// <summary>
    /// Конструктор копирования (для создания временных модифицированных версий графа)
    /// </summary>
    private Graph(Dictionary<string, List<Edge>> adjacencyList)
    {
        _adjacencyList = new Dictionary<string, List<Edge>>();
        foreach (var kvp in adjacencyList)
        {
            _adjacencyList[kvp.Key] = new List<Edge>(kvp.Value);
        }
    }

    public void EnsureVertexExists(string vertex)
    {
        if (!_adjacencyList.ContainsKey(vertex))
            _adjacencyList[vertex] = new List<Edge>();
    }

    /// <summary>
    /// Добавить ребро в граф
    /// </summary>
    public void AddEdge(string source, string target, double weight, bool isDirected = true)
    {
        // Гарантируем, что исходная вершина существует
        if (!_adjacencyList.ContainsKey(source))
            _adjacencyList[source] = new List<Edge>();
        
        _adjacencyList[source].Add(new Edge(target, weight));

        // 🔥 ВАЖНО: Гарантируем, что целевая вершина тоже существует в словаре
        // Даже для ориентированных графов! Иначе ContainsVertex(target) вернёт false.
        if (!_adjacencyList.ContainsKey(target))
            _adjacencyList[target] = new List<Edge>();

        // Если граф неориентированный — добавляем обратное ребро
        if (!isDirected)
        {
            _adjacencyList[target].Add(new Edge(source, weight));
        }
    }

    /// <summary>
    /// Получить всех соседей вершины с весами рёбер
    /// </summary>
    public IReadOnlyList<Edge> GetNeighbors(string vertex)
    {
        if (!_adjacencyList.ContainsKey(vertex))
            return Array.Empty<Edge>();
        
        return _adjacencyList[vertex].AsReadOnly();
    }

    /// <summary>
    /// Удалить конкретное ребро (временно, для алгоритма Йена)
    /// Работает для ориентированных и неориентированных графов
    /// </summary>
    /// <returns>True, если хотя бы одно ребро было найдено и удалено</returns>
    public bool RemoveEdge(string source, string target)
    {
        bool removed = false;

        // Удаляем ребро source -> target
        if (_adjacencyList.ContainsKey(source))
        {
            var edges = _adjacencyList[source];
            var edgeToRemove = edges.FirstOrDefault(e => e.Target == target);
            
            if (edgeToRemove != null)
            {
                edges.Remove(edgeToRemove);
                removed = true;
            }
        }

        // Удаляем обратное ребро target -> source (для неориентированных графов)
        if (_adjacencyList.ContainsKey(target))
        {
            var edges = _adjacencyList[target];
            var edgeToRemove = edges.FirstOrDefault(e => e.Target == source);
            
            if (edgeToRemove != null)
            {
                edges.Remove(edgeToRemove);
                removed = true;
            }
        }
        
        return removed;
    }

    /// <summary>
    /// Удалить набор вершин из графа (защита от петель)
    /// Вызывающий код должен убедиться, что шпорная вершина НЕ входит в этот набор
    /// </summary>
    /// <param name="verticesToRemove">Множество вершин для удаления</param>
    public void RemoveVertices(HashSet<string> verticesToRemove)
    {
        // 1. Удаляем сами вершины
        foreach (var vertex in verticesToRemove)
        {
            _adjacencyList.Remove(vertex);
        }

        // 2. Создаем список ключей для обновления, чтобы не менять коллекцию во время итерации
        var keysToUpdate = _adjacencyList.Keys.ToList(); 
        
        foreach (var key in keysToUpdate)
        {
            // Проверяем, существует ли ключ, так как он мог быть удален выше
            if (_adjacencyList.ContainsKey(key)) 
            {
                _adjacencyList[key] = _adjacencyList[key]
                    .Where(e => !verticesToRemove.Contains(e.Target))
                    .ToList();
            }
        }
    }

    /// <summary>
    /// Создать глубокую копию графа (для временных модификаций)
    /// </summary>
    public Graph Clone()
    {
        return new Graph(_adjacencyList);
    }

    /// <summary>
    /// Проверить, существует ли вершина в графе
    /// </summary>
    public bool ContainsVertex(string vertex) => _adjacencyList.ContainsKey(vertex);

    /// <summary>
    /// Получить все вершины графа
    /// </summary>
    public IEnumerable<string> GetAllVertices() => _adjacencyList.Keys;
}