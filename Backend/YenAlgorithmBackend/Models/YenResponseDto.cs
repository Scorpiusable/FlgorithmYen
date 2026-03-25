using System.Text.Json.Serialization;

public record YenResponseDto
{

    [JsonPropertyName("paths")]
    public required List<PathResultDto> Paths { get; init; }
    public static YenResponseDto Empty => new() { Paths = new List<PathResultDto>() };
    public static YenResponseDto FromPath(List<string> path, double cost) => 
        new() { Paths = new List<PathResultDto> { new() { Path = path, TotalCost = cost } } };
}