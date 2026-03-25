using System.Text.Json.Serialization;

public record EdgeDto
{
   
    [JsonPropertyName("source")]
    public required string Source { get; init; }

    
    [JsonPropertyName("target")]
    public required string Target { get; init; }

    [JsonPropertyName("weight")]
    public required double Weight { get; init; }

    [JsonPropertyName("isDirected")]
    public bool IsDirected { get; init; } = true;

    public bool IsValid() => Weight >= 0 && !string.IsNullOrWhiteSpace(Source) && !string.IsNullOrWhiteSpace(Target);
}