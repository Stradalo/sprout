// Sections and topics of the formula atlas that a lesson can embed. The atlas is
// a standalone script inside a sandboxed frame, so its list cannot be imported:
// keep the ids in step with public/math-content/atlas-formul/topics.js.
export const atlasSections = [
    {
        id: "trig",
        title: "Тригонометрия",
        topics: [
            { id: "radians", title: "Градусы и радианы" },
            { id: "unit", title: "Единичная окружность" },
            { id: "special-angles", title: "Табличные углы" },
            { id: "graphs", title: "Графики функций" },
            { id: "transforms", title: "Преобразования графиков" },
            { id: "identity", title: "Основные тождества" },
            { id: "shift", title: "Формулы приведения" },
            { id: "addition", title: "Сумма и разность углов" },
            { id: "twice", title: "Двойной и половинный угол" },
            { id: "tangent-products", title: "Тангенс и котангенс" },
            { id: "products", title: "Суммы и произведения" },
        ],
    },
    {
        id: "triangles",
        title: "Треугольники",
        topics: [
            { id: "similar", title: "Подобие" },
            { id: "right-triangle", title: "Прямоугольный треугольник" },
            { id: "cosines", title: "Теорема косинусов" },
            { id: "sines", title: "Теорема синусов" },
            { id: "area", title: "Площадь треугольника" },
            { id: "segments", title: "Медианы и биссектрисы" },
        ],
    },
    {
        id: "circles",
        title: "Окружности",
        topics: [
            { id: "arcs", title: "Длина дуги и сектор" },
            { id: "angles", title: "Вписанный угол" },
            { id: "power", title: "Хорды и касательные" },
            { id: "polygon", title: "Правильный многоугольник" },
            { id: "quadrilaterals", title: "Четырёхугольники" },
        ],
    },
    {
        id: "vectors",
        title: "Векторы",
        topics: [
            { id: "coords", title: "Координаты и длина" },
            { id: "operations", title: "Операции" },
            { id: "dot", title: "Скалярное произведение" },
            { id: "lines", title: "Уравнение прямой" },
            { id: "midpoint", title: "Деление отрезка" },
        ],
    },
    {
        id: "sequences",
        title: "Последовательности",
        topics: [
            { id: "arithmetic", title: "Арифметическая прогрессия" },
            { id: "geometric", title: "Геометрическая прогрессия" },
            { id: "progression-sums", title: "Суммы прогрессий" },
            { id: "infinite-geometric", title: "Бесконечно убывающая геометрическая прогрессия" },
            { id: "recursion", title: "Рекуррентное задание" },
            { id: "induction", title: "Математическая индукция" },
            { id: "interest", title: "Проценты и рост" },
        ],
    },
    {
        id: "sets",
        title: "Множества",
        topics: [
            { id: "numbers", title: "Числовые множества" },
            { id: "venn", title: "Объединение и пересечение" },
            { id: "complement", title: "Разность и дополнение" },
        ],
    },
    {
        id: "probability",
        title: "Вероятность",
        topics: [
            { id: "count", title: "Правила подсчёта" },
            { id: "combinatorics", title: "Комбинаторика без повторений" },
            { id: "binomial", title: "Бином Ньютона" },
            { id: "outcomes", title: "Равновозможные исходы" },
            { id: "conditional", title: "Условная вероятность" },
            { id: "union", title: "Сумма вероятностей" },
        ],
    },
];

// Atlas routes look like "trig/unit"; the frame reads them from its hash.
export function atlasTopicTitle(route: string) {
    const [sectionId, topicId] = route.split("/");
    return atlasSections.find(section => section.id === sectionId)?.topics.find(topic => topic.id === topicId)?.title;
}
