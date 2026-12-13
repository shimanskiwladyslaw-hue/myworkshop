import { CategoryGroup, WorkshopState } from '../types/inventory';

export const CATEGORY_TREE: CategoryGroup[] = [
  {
    name: 'Электроинструмент',
    icon: '🔌',
    subcategories: [
      'Дрели и шуруповёрты',
      'Перфораторы',
      'УШМ, пилы и лобзики',
      'Сварка и термоинструмент',
    ],
  },
  {
    name: 'Ручной и измерительный инструмент',
    icon: '🛠️',
    subcategories: [
      'Ключи и головки',
      'Отвёртки и шарнирно-губцевый',
      'Ударный, режущий и пильный',
      'Измерительный инструмент',
    ],
  },
  {
    name: 'Крепёж и метизы',
    icon: '🔩',
    subcategories: ['Болты и винты', 'Гайки и шайбы', 'Саморезы и шурупы', 'Анкеры и дюбели'],
  },
  {
    name: 'Расходники и СИЗ',
    icon: '⚙️',
    subcategories: [
      'Свёрла и буры',
      'Биты и насадки',
      'Отрезные и шлифовальные диски',
      'Ленты, скотч и изоляция',
      'СИЗ и защита',
    ],
  },
  {
    name: 'Автотовары',
    icon: '🚗',
    subcategories: ['Фильтры и расходники ТО', 'Автохимия и масла', 'Специнструмент и оснастка'],
  },
  {
    name: 'Электрика и свет',
    icon: '💡',
    subcategories: [
      'Кабель, гофра и удлинители',
      'Розетки, выключатели и клеммы',
      'Освещение и лампы',
      'Элементы питания',
    ],
  },
  {
    name: 'Сад и территория',
    icon: '🌿',
    subcategories: ['Садовая техника', 'Полив и трубы ПНД', 'Садовый и уборочный инвентарь'],
  },
  {
    name: 'Дом, кухня и быт',
    icon: '🏠',
    subcategories: ['Кухня и посуда', 'Текстиль и спальня', 'Бытовая техника', 'Аптечка и хозтовары'],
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
