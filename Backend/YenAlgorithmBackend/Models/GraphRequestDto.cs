using System.Text.Json.Serialization;

public record GraphRequestDto
{
    
    [JsonPropertyName("nodes")]
    public required List<string> Nodes { get; init; }

    [JsonPropertyName("edges")]
    public required List<EdgeDto> Edges { get; init; }

    [JsonPropertyName("startNodeId")]
    public required string StartNodeId { get; init; }

    [JsonPropertyName("endNodeId")]
    public required string EndNodeId { get; init; }

    [JsonPropertyName("k")]
    public required int K { get; init; }

    public string? Validate()
    {
        if (K <= 0)
            return "Параметр K должен быть больше 0.";

        if (string.IsNullOrWhiteSpace(StartNodeId) || string.IsNullOrWhiteSpace(EndNodeId))
            return "StartNodeId и EndNodeId должны быть указаны.";

        if (Nodes == null || Nodes.Count == 0)
            return "Список вершин не может быть пустым.";

        if (Edges == null)
            return "Список рёбер не может быть null.";

        if (!Nodes.Contains(StartNodeId))
            return $"Стартовая вершина '{StartNodeId}' не найдена в списке узлов.";

        if (!Nodes.Contains(EndNodeId))
            return $"Конечная вершина '{EndNodeId}' не найдена в списке узлов.";

        foreach (var edge in Edges)
        {
            if (!edge.IsValid())
                return $"Ребро с source='{edge.Source}', target='{edge.Target}' имеет невалидные данные.";

            if (!Nodes.Contains(edge.Source))
                return $"Вершина '{edge.Source}' в ребре не найдена в списке узлов.";

            if (!Nodes.Contains(edge.Target))
                return $"Вершина '{edge.Target}' в ребре не найдена в списке узлов.";
        }

        return null; 
    }
}