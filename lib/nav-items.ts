export type NavItem = {
    href: string;
    label: string;
};

export const navItems: NavItem[] = [
    { href: "/", label: "Главная" },
    { href: "/lessons", label: "Уроки" },
    { href: "/tests", label: "Тесты" },
    { href: "/my-results", label: "Мои результаты" },
    { href: "/feedback", label: "Обратная связь" },
];

export const teacherNavItems: NavItem[] = [
    { href: "/manage-lessons", label: "Мои уроки" },
    { href: "/manage-tests", label: "Мои тесты" },
    { href: "/manage-modules", label: "Модули" },
    { href: "/students-results", label: "Результаты учеников" },
];
