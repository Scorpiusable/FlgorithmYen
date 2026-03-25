using System.Text.Json;

/// <summary>
/// Сервис для поиска K кратчайших путей без петель алгоритмом Йена
/// </summary>
public class YenAlgorithmService
{
    /// <summary>
    /// Находит K кратчайших путей без петель между стартовой и конечной вершинами
    /// </summary>
    public List<PathResultDto> FindKShortestPaths(GraphRequestDto request)
    {
        // 1. Построение графа из DTO
        var graph = BuildGraph(request);
        
        var start = request.StartNodeId;
        var end = request.EndNodeId;
        var k = request.K;

        // Списки A (найденные пути) и B (кандидаты)
        var listA = new List<PathResultDto>();
        var listB = new List<CandidatePath>();

        // 2. Первый путь — обычный Дейкстра
        var firstPath = Dijkstra(graph, start, end);
        if (firstPath == null)
            return new List<PathResultDto>(); // Пути не существует

        listA.Add(firstPath);

        // 3. Основной цикл: ищем пути со 2-го по K-й
        while (listA.Count < k)
        {
            // Берём последний добавленный путь как базовый
            var prevPath = listA[^1].Path;

            // Перебираем каждую вершину базового пути как шпорную (кроме последней)
            for (int spurIndex = 0; spurIndex < prevPath.Count - 1; spurIndex++)
            {
                var spurNode = prevPath[spurIndex];
                var rootPath = prevPath.GetRange(0, spurIndex + 1);

                // 3.1. Создаём копию графа для временных модификаций
                var tempGraph = graph.Clone();

                // 3.2. Удаляем рёбра, которые ведут к повторению путей из списка A
                foreach (var pathDto in listA)
                {
                    var path = pathDto.Path;
                    // Если корневой путь совпадает
                    if (HasSameRoot(path, rootPath))
                    {
                        // Удаляем ребро, выходящее из шпорной вершины в этом пути
                        if (spurIndex + 1 < path.Count)
                        {
                            var nextInPath = path[spurIndex + 1];
                            tempGraph.RemoveEdge(spurNode, nextInPath);
                        }
                    }
                }

                // 3.3. Удаляем вершины корневого пути (кроме шпорной) — защита от петель
                var verticesToRemove = new HashSet<string>(rootPath) { spurNode };
                verticesToRemove.Remove(spurNode); // Оставляем шпорную
                if (verticesToRemove.Count > 0)
                {
                    tempGraph.RemoveVertices(verticesToRemove);
                }

                // 3.4. Ищем шпорный путь от шпорной вершины до конца
                var spurPathResult = Dijkstra(tempGraph, spurNode, end);

                if (spurPathResult != null)
                {
                    // 3.5. Склеиваем корень и шпору в полный путь
                    var totalPath = new List<string>(rootPath);
                    // Добавляем шпору, пропуская первую вершину (она же шпорная, уже есть в корне)
                    totalPath.AddRange(spurPathResult.Path.Skip(1));

                    var totalCost = CalculatePathCost(graph, totalPath);

                    // 3.6. Проверяем на дубликаты в A и B
                    var candidate = new CandidatePath(totalPath, totalCost);
                    
                    bool isDuplicate = listA.Any(p => PathsEqual(p.Path, totalPath)) ||
                                       listB.Any(c => PathsEqual(c.Path, totalPath));

                    if (!isDuplicate)
                    {
                        listB.Add(candidate);
                    }
                }
                // Граф tempGraph — локальная копия, сборщик мусора очистит её автоматически
            }

            // 4. Если кандидатов нет — выходим, путей меньше чем K
            if (listB.Count == 0)
                break;

            // 5. Выбираем кандидата с минимальной стоимостью
            listB.Sort((a, b) => a.TotalCost.CompareTo(b.TotalCost));
            var best = listB[0];
            listB.RemoveAt(0);

            // Перемещаем в список A
            listA.Add(new PathResultDto
            {
                Path = best.Path,
                TotalCost = best.TotalCost
            });
        }

        return listA;
    }

    /// <summary>
    /// Алгоритм Дейкстры с поддержкой запрещённых рёбер/вершин (внутри графа)
    /// Возвращает кратчайший путь и его стоимость, или null если путь не найден
    /// </summary>
    private PathResultDto? Dijkstra(Graph graph, string start, string end)
    {
        if (!graph.ContainsVertex(start) || !graph.ContainsVertex(end))
            return null;

        if (start == end)
            return new PathResultDto { Path = new List<string> { start }, TotalCost = 0 };

        // Очередь с приоритетом: (вершина, накопленная стоимость)
        var pq = new PriorityQueue<string, double>();
        
        // Расстояния до вершин
        var distances = new Dictionary<string, double> { { start, 0 } };
        
        // Для восстановления пути: вершина -> предыдущая вершина
        var previous = new Dictionary<string, string?>();

        pq.Enqueue(start, 0);
        previous[start] = null;

        while (pq.Count > 0)
        {
            var current = pq.Dequeue();

            if (current == end)
                return ReconstructPath(previous, start, end, distances[end]);

            foreach (var edge in graph.GetNeighbors(current))
            {
                var neighbor = edge.Target;
                var newDist = distances[current] + edge.Weight;

                // Если нашли лучший путь до соседа
                if (!distances.ContainsKey(neighbor) || newDist < distances[neighbor])
                {
                    distances[neighbor] = newDist;
                    previous[neighbor] = current;
                    pq.Enqueue(neighbor, newDist);
                }
            }
        }

        // Путь до end не найден
        return null;
    }

    /// <summary>
    /// Восстанавливает путь из словаря previous
    /// </summary>
    private PathResultDto ReconstructPath(
        Dictionary<string, string?> previous, 
        string start, 
        string end, 
        double totalCost)
    {
        var path = new List<string>();
        var current = end;

        while (current != null)
        {
            path.Add(current);
            current = previous[current];
        }

        path.Reverse();
        return new PathResultDto { Path = path, TotalCost = totalCost };
    }

    /// <summary>
    /// Построение графа из запроса DTO
    /// </summary>
    private Graph BuildGraph(GraphRequestDto request)
    {
        var graph = new Graph();
        
        // Добавляем все вершины (включая изолированные)
        foreach (var node in request.Nodes)
        {
            graph.EnsureVertexExists(node); // ✅ Теперь работает!
        }

        foreach (var edgeDto in request.Edges)
        {
            graph.AddEdge(edgeDto.Source, edgeDto.Target, edgeDto.Weight, edgeDto.IsDirected);
        }

        return graph;
    }

    /// <summary>
    /// Вычисляет общую стоимость пути по исходному графу
    /// </summary>
    private double CalculatePathCost(Graph graph, List<string> path)
    {
        if (path.Count < 2) return 0;

        double total = 0;
        for (int i = 0; i < path.Count - 1; i++)
        {
            var found = false;
            foreach (var edge in graph.GetNeighbors(path[i]))
            {
                if (edge.Target == path[i + 1])
                {
                    total += edge.Weight;
                    found = true;
                    break;
                }
            }
            if (!found)
                throw new InvalidOperationException($"Ребро {path[i]} -> {path[i + 1]} не найдено в графе");
        }
        return total;
    }

    /// <summary>
    /// Проверяет, имеет ли путь тот же корневой префикс
    /// </summary>
    private bool HasSameRoot(List<string> path, List<string> root)
    {
        if (path.Count < root.Count) return false;
        
        for (int i = 0; i < root.Count; i++)
        {
            if (path[i] != root[i]) return false;
        }
        return true;
    }

    /// <summary>
    /// Проверяет равенство двух путей (последовательность вершин)
    /// </summary>
    private bool PathsEqual(List<string> a, List<string> b)
    {
        if (a.Count != b.Count) return false;
        for (int i = 0; i < a.Count; i++)
        {
            if (a[i] != b[i]) return false;
        }
        return true;
    }

    /// <summary>
    /// Внутренняя модель кандидата для списка B
    /// </summary>
    private record CandidatePath(List<string> Path, double TotalCost);
}