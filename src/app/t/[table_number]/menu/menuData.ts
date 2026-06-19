export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string;
  imageUrl: string;
  popular: boolean;
  kcal?: string;
  time?: string;
  location?: string;
  chef?: string;
  chefEmail?: string;
  chefAvatar?: string;
  rating?: number | null;
  reviewsCount?: number | null;
}

export const DUMMY_MENU: MenuItem[] = [
  {
    id: 's1',
    name: 'Truffle Mushroom Arancini',
    price: 14.00,
    category: 'Starters',
    description: 'Crispy risotto balls stuffed with wild mushrooms and truffle-infused mozzarella, served with garlic aioli.',
    imageUrl: 'https://images.unsplash.com/photo-1541532713592-79a0317b6b77?auto=format&fit=crop&w=600&q=80',
    popular: true,
    kcal: '380 Kcal',
    time: '12 min',
    location: 'Appetizer Station',
    chef: 'Taylor Lois',
    chefEmail: 'taylorlois@gmail.com',
    chefAvatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor'
  },
  {
    id: 's2',
    name: 'Salmon Avocado Tartare',
    price: 18.00,
    category: 'Starters',
    description: 'Raw sashimi-grade Atlantic salmon, avocado, capers, citrus vinaigrette, served with crispy wonton chips.',
    imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
    popular: false,
    kcal: '290 Kcal',
    time: '10 min',
    location: 'Cold Bar',
    chef: 'Taylor Lois',
    chefEmail: 'taylorlois@gmail.com',
    chefAvatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor'
  },
  {
    id: 'm1',
    name: 'Wagyu Beef Ribeye',
    price: 65.00,
    category: 'Mains',
    description: 'Pan-seared A5 Wagyu ribeye steak with red wine reduction, roasted asparagus, and potato purée.',
    imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
    popular: true,
    kcal: '850 Kcal',
    time: '25 min',
    location: 'Grill Station',
    chef: 'Taylor Lois',
    chefEmail: 'taylorlois@gmail.com',
    chefAvatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor'
  },
  {
    id: 'm2',
    name: 'Lobster Fettuccine',
    price: 38.00,
    category: 'Mains',
    description: 'Fresh house-made fettuccine pasta with half lobster tail, cherry tomatoes, and rich butter sauce.',
    imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
    popular: false,
    kcal: '680 Kcal',
    time: '18 min',
    location: 'Pasta Station',
    chef: 'Taylor Lois',
    chefEmail: 'taylorlois@gmail.com',
    chefAvatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor'
  },
  {
    id: 'b1',
    name: 'Hibiscus Ginger Mocktail',
    price: 9.00,
    category: 'Beverages',
    description: 'Infused hibiscus flowers, fresh lime juice, organic ginger beer, and mint sprig.',
    imageUrl: 'https://images.unsplash.com/photo-1497534446932-c925b458314e?auto=format&fit=crop&w=600&q=80',
    popular: false,
    kcal: '110 Kcal',
    time: '5 min',
    location: 'Cocktail Bar',
    chef: 'Taylor Lois',
    chefEmail: 'taylorlois@gmail.com',
    chefAvatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor'
  },
  {
    id: 'b2',
    name: 'Smoked Rose Old Fashioned',
    price: 16.00,
    category: 'Beverages',
    description: 'Premium bourbon, angostura bitters, house rose syrup, smoked with cedar wood.',
    imageUrl: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=600&q=80',
    popular: false,
    kcal: '160 Kcal',
    time: '6 min',
    location: 'Cocktail Bar',
    chef: 'Taylor Lois',
    chefEmail: 'taylorlois@gmail.com',
    chefAvatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor'
  },
  {
    id: 'd1',
    name: 'Matcha Lava Cake',
    price: 15.00,
    category: 'Desserts',
    description: 'Warm white chocolate and premium Uji matcha lava cake with black sesame gelato.',
    imageUrl: 'https://images.unsplash.com/photo-1536680465769-2365207b035e?auto=format&fit=crop&w=600&q=80',
    popular: true,
    kcal: '420 Kcal',
    time: '15 min',
    location: 'Dessert Bar',
    chef: 'Taylor Lois',
    chefEmail: 'taylorlois@gmail.com',
    chefAvatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor'
  }
];
