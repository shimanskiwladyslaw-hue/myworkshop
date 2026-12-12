import { CategoryGroup, WorkshopState } from '../types/inventory';

export const CATEGORY_TREE: CategoryGroup[] = [
  {
    name: 'Электроинструмент',
    icon: '🔌',
    subcategories: ['Дрели и шуруповёрты', 'Перфораторы', 'Измерительный инструмент', 'УШМ и пилы'],
  },
  {
    name: 'Крепёж и метизы',
    icon: '🔩',
    subcategories: ['Болты DIN 933', 'Гайки и шайбы', 'Саморезы по дереву', 'Анкеры и дюбели'],
  },
  {
    name: 'Расходники и оснастка',
    icon: '⚙️',
    subcategories: ['Свёрла по металлу', 'Биты и головки', 'Отрезные диски', 'Изолента и скотч'],
  },
  {
    name: 'Автотовары',
    icon: '🚗',
    subcategories: ['Масляные фильтры', 'Автохимия и масла', 'Специнструмент авто'],
  },
  {
    name: 'Сад и территория',
    icon: '🌿',
    subcategories: ['Триммеры и газон', 'Полив и трубы ПНД', 'Садовый инвентарь'],
  },
  {
    name: 'Электрика и дом',
    icon: '💡',
    subcategories: ['Кабель и гофра', 'Розетки и клеммы', 'Освещение'],
  },
];

export const INITIAL_STATE: WorkshopState = {
  currentUser: 'Пользователь',
  locations: [
    { id: 'loc-gar', name: 'Гараж', type: 'space', parentId: null, qrCode: 'LOC-GAR', description: 'Мастерская и авто-зона' },
    { id: 'loc-dom', name: 'Дом', type: 'space', parentId: null, qrCode: 'LOC-DOM', description: 'Кладовая и бытовые запасы' },
    { id: 'loc-ter', name: 'Территория', type: 'space', parentId: null, qrCode: 'LOC-TER', description: 'Хозблок, навес и сад' },
  ],
  items: [],
  operations: [],
  shoppingList: [],
};
