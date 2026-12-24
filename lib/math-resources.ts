export type MathResource = {
    slug: string;
    title: string;
    description: string;
    grades: string;
    url: string;
};

export const formulaAtlas: MathResource = {
    slug: "atlas-formul",
    title: "Атлас формул",
    description: "Формулы, теория, схемы и примеры по математике для 9–10 классов. Найдите тему поиском или на карте.",
    grades: "9–10 классы",
    url: "https://mirrorsilence.github.io/atlas-formul/",
};

export const materialGroups = [
    { id: "analysis", title: "Алгебра и начала анализа" },
    { id: "geometry", title: "Геометрия в пространстве" },
    { id: "chance", title: "Комбинаторика и вероятность" },
] as const;

type Material = MathResource & {
    group: typeof materialGroups[number]["id"];
};

export const mathMaterials: Material[] = [
    {
        slug: "functions-atlas",
        title: "Функции и их свойства",
        description: "Исследуйте графики, монотонность, композицию и обратные функции.",
        grades: "10 класс",
        group: "analysis",
        url: "https://mirrorsilence.github.io/functions-atlas/",
    },
    {
        slug: "trigonometry",
        title: "Тригонометрия",
        description: "Изучайте тригонометрические функции, их графики и обратные функции.",
        grades: "10 класс",
        group: "analysis",
        url: "https://mirrorsilence.github.io/trigonometry/",
    },
    {
        slug: "race-limits",
        title: "Пределы и непрерывность",
        description: "Разберитесь с пределами функций и потренируйтесь их вычислять.",
        grades: "10 класс",
        group: "analysis",
        url: "https://mirrorsilence.github.io/race-limits/",
    },
    {
        slug: "calculus-10",
        title: "Производные",
        description: "Изучайте производную и её применение для исследования функций.",
        grades: "10 класс",
        group: "analysis",
        url: "https://mirrorsilence.github.io/calculus-10/",
    },
    {
        slug: "stereometry-axioms",
        title: "Аксиомы стереометрии",
        description: "Исследуйте взаимное расположение точек, прямых и плоскостей.",
        grades: "10 класс",
        group: "geometry",
        url: "https://mirrorsilence.github.io/stereometry-axioms/",
    },
    {
        slug: "vectors-3d",
        title: "Векторы в пространстве",
        description: "Работайте с координатами, длинами и действиями над векторами в 3D.",
        grades: "10 класс",
        group: "geometry",
        url: "https://mirrorsilence.github.io/vectors-3d/",
    },
    {
        slug: "perpendicular-iso",
        title: "Перпендикулярность",
        description: "Изучайте углы и расстояния между прямыми и плоскостями в интерактивном тренажёре.",
        grades: "10 класс",
        group: "geometry",
        url: "https://mirrorsilence.github.io/perpendicular-iso/",
    },
    {
        slug: "kombinatorika",
        title: "Комбинаторика",
        description: "Разбирайте перестановки, размещения и сочетания с помощью анимаций и задач.",
        grades: "10 класс",
        group: "chance",
        url: "https://mirrorsilence.github.io/kombinatorika/",
    },
    {
        slug: "probability",
        title: "Вероятность",
        description: "Исследуйте события, условную вероятность и правила вычисления на наглядных примерах.",
        grades: "10 класс",
        group: "chance",
        url: "https://mirrorsilence.github.io/probability/",
    },
];

export function getMathResource(slug: string) {
    return slug === formulaAtlas.slug ? formulaAtlas : mathMaterials.find(material => material.slug === slug);
}

export function mathResourcePath(slug: string, topic?: string) {
    return `/lessons/materials/${slug}${topic ? `#/${topic}` : ""}`;
}
