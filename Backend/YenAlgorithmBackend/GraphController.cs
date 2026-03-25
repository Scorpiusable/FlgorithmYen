using Microsoft.AspNetCore.Mvc;
using System.Net.Mime;

/// <summary>
/// Контроллер для работы с графами и поиска кратчайших путей
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Produces(MediaTypeNames.Application.Json)]
public class GraphController : ControllerBase
{
    private readonly YenAlgorithmService _yenService;
    private readonly ILogger<GraphController> _logger;

    public GraphController(YenAlgorithmService yenService, ILogger<GraphController> logger)
    {
        _yenService = yenService;
        _logger = logger;
    }

    /// <summary>
    /// Находит K кратчайших путей без петель между заданными вершинами графа
    /// </summary>
    /// <param name="request">Параметры графа: вершины, рёбра, старт, финиш, количество путей K</param>
    /// <returns>Список найденных путей с их стоимостью</returns>
    [HttpPost("find-paths")]
    [ProducesResponseType(typeof(YenResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public IActionResult FindShortestPaths([FromBody] GraphRequestDto request)
    {
        // Базовая валидация (быстрая проверка, если фронт ошибся)
        var validationError = request.Validate();
        if (validationError != null)
        {
            return BadRequest(new { error = validationError });
        }

        // Выполнение алгоритма Йена
        var resultPaths = _yenService.FindKShortestPaths(request);

        // Возврат результата
        return Ok(new YenResponseDto { Paths = resultPaths });
    }

    
}