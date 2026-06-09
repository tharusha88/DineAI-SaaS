export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string;
  imageUrl: string;
  popular: boolean;
}

export const DUMMY_MENU: MenuItem[] = [
  {
    id: 'm1',
    name: 'Truffle Butter Burger',
    price: 18.99,
    category: 'Mains',
    description: 'Aged beef patty, black truffle butter, caramelized onions, and gruyère cheese on a toasted brioche bun.',
    imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
    popular: true,
  },
  {
    id: 'm2',
    name: 'Spicy Rigatoni Alla Vodka',
    price: 21.50,
    category: 'Mains',
    description: 'House-made rigatoni tossed in a creamy vodka sauce infused with calabrian chiles and topped with fresh basil.',
    imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
    popular: false,
  },
  {
    id: 's1',
    name: 'Crispy Brussels Sprouts',
    price: 11.00,
    category: 'Starters',
    description: 'Tossed in a sweet chili glaze, finished with toasted sesame seeds and fresh lime zest.',
    imageUrl: 'https://images.unsplash.com/photo-1608039783021-d11e80eddf46?auto=format&fit=crop&w=600&q=80',
    popular: true,
  },
  {
    id: 's2',
    name: 'Tuna Tartare Tacos',
    price: 16.00,
    category: 'Starters',
    description: 'Ahi tuna, avocado crema, soy-ginger glaze in crispy wonton shells (3 pieces).',
    imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
    popular: false,
  },
  {
    id: 'b1',
    name: 'Rosemary Paloma',
    price: 14.00,
    category: 'Beverages',
    description: 'Reposado tequila, fresh grapefruit juice, lime, rosemary simple syrup, and sparkling water.',
    imageUrl: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80',
    popular: false,
  },
  {
    id: 'b2',
    name: 'Cold Brew Espresso Tonic',
    price: 6.50,
    category: 'Beverages',
    description: 'Double shot of single-origin espresso, premium tonic water, and a twist of orange peel.',
    imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80',
    popular: false,
  },
  {
    id: 'd1',
    name: 'Warm Lava Cake',
    price: 12.00,
    category: 'Desserts',
    description: 'Decadent chocolate cake with a molten center, served with Madagascan vanilla bean gelato.',
    imageUrl: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80',
    popular: true,
  }
];
