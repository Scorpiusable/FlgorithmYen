using System.Text.Json.Serialization;

public record PathResultDto
{
    [JsonPropertyName("path")]
    public required List<string> Path { get; init; }

    [JsonPropertyName("totalCost")]
    public required double TotalCost { get; init; }

    public override string ToString() => 
        $"Path: [{string.Join(" → ", Path)}], Cost: {TotalCost}";
}